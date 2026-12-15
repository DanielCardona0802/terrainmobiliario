import { resolve } from 'node:path';
import type { Firestore } from 'firebase-admin/firestore';
import type { Storage } from 'firebase-admin/storage';
import type { Auth } from 'firebase-admin/auth';
import { fileURLToPath } from 'node:url';
import { PublicadorCatalogo } from './application/publicador-catalogo.js';
import type {
  AlmacenArchivos,
  AlmacenCatalogo,
  ProcesadorFotos,
  RepositorioCarrusel,
  RepositorioInmuebles,
  VerificadorIdentidad,
} from './application/puertos.js';
import { ObtenerCatalogo, ObtenerInmueblePublico } from './application/casos-de-uso/publicos.js';
import {
  ActualizarInmueble,
  CambiarEstadoInmueble,
  CrearInmueble,
  ListarInmueblesAdmin,
  ObtenerInmuebleAdmin,
} from './application/casos-de-uso/admin-inmuebles.js';
import { EliminarFoto, OrdenarFotos, SubirFoto } from './application/casos-de-uso/admin-fotos.js';
import { DefinirCarrusel, ObtenerCarrusel } from './application/casos-de-uso/admin-carrusel.js';
import type { Config } from './config.js';
import {
  AlmacenCatalogoMemoria,
  BaseDatosMemoria,
  RepositorioCarruselMemoria,
  RepositorioInmueblesMemoria,
} from './infrastructure/memoria/base-memoria.js';
import { AlmacenLocal } from './infrastructure/almacenamiento/almacen-local.js';
import { ProcesadorFotosSharp } from './infrastructure/fotos/procesador-sharp.js';
import { VerificadorDev } from './infrastructure/auth/verificador-dev.js';
import { generadorIdsCrypto, relojSistema } from './infrastructure/sistema.js';

export interface Adaptadores {
  inmuebles: RepositorioInmuebles;
  carrusel: RepositorioCarrusel;
  catalogo: AlmacenCatalogo;
  archivos: AlmacenArchivos;
  procesador: ProcesadorFotos;
  verificador: VerificadorIdentidad;
  /** Solo en AUTH_MODE=dev. */
  verificadorDev?: VerificadorDev;
  /** Solo con almacenamiento local: carpeta que la API sirve en /media. */
  carpetaMedia?: string;
}

/** Arma los casos de uso a partir de los adaptadores (inyección de dependencias manual, sin magia). */
export function crearCasosDeUso(a: Adaptadores, reloj = relojSistema, ids = generadorIdsCrypto) {
  const publicador = new PublicadorCatalogo(a.inmuebles, a.carrusel, a.catalogo, reloj);
  const depsFotos = { inmuebles: a.inmuebles, carrusel: a.carrusel, archivos: a.archivos, procesador: a.procesador, publicador, reloj, ids };
  return {
    obtenerCatalogo: new ObtenerCatalogo(a.catalogo, publicador),
    obtenerInmueble: new ObtenerInmueblePublico(a.inmuebles),
    listarAdmin: new ListarInmueblesAdmin(a.inmuebles, a.carrusel),
    obtenerAdmin: new ObtenerInmuebleAdmin(a.inmuebles, a.carrusel),
    crear: new CrearInmueble(a.inmuebles, publicador, reloj),
    actualizar: new ActualizarInmueble(a.inmuebles, a.carrusel, publicador, reloj),
    cambiarEstado: new CambiarEstadoInmueble(a.inmuebles, a.carrusel, publicador, reloj),
    subirFoto: new SubirFoto(depsFotos),
    eliminarFoto: new EliminarFoto(depsFotos),
    ordenarFotos: new OrdenarFotos(depsFotos),
    obtenerCarrusel: new ObtenerCarrusel(a.carrusel),
    definirCarrusel: new DefinirCarrusel(a.inmuebles, a.carrusel, publicador),
  };
}
export type CasosDeUso = ReturnType<typeof crearCasosDeUso>;

const RUTA_MARCA = fileURLToPath(new URL('../assets/marca-agua.svg', import.meta.url));

/** Raíz de composición: elige los adaptadores según la configuración. */
export async function crearAdaptadores(config: Config): Promise<Adaptadores> {
  const procesador = await ProcesadorFotosSharp.crear(process.env.RUTA_MARCA_AGUA ?? RUTA_MARCA);

  let inmuebles: RepositorioInmuebles;
  let carrusel: RepositorioCarrusel;
  let catalogo: AlmacenCatalogo;
  if (config.PERSISTENCIA === 'firestore') {
    const { firestore } = await firebase(config);
    const f = await import('./infrastructure/firestore/repositorios-firestore.js');
    inmuebles = new f.RepositorioInmueblesFirestore(firestore);
    carrusel = new f.RepositorioCarruselFirestore(firestore);
    catalogo = new f.AlmacenCatalogoFirestore(firestore);
  } else {
    const db = await BaseDatosMemoria.abrir(resolve(config.RUTA_DATOS, 'db.json'));
    inmuebles = new RepositorioInmueblesMemoria(db);
    carrusel = new RepositorioCarruselMemoria(db);
    catalogo = new AlmacenCatalogoMemoria(db);
  }

  let archivos: AlmacenArchivos;
  let carpetaMedia: string | undefined;
  if (config.ALMACENAMIENTO === 'gcs') {
    const { storage } = await firebase(config);
    const { AlmacenCloudStorage } = await import('./infrastructure/almacenamiento/almacen-cloud-storage.js');
    archivos = new AlmacenCloudStorage(storage, config.GCS_BUCKET_PUBLICO!, config.GCS_BUCKET_PRIVADO!, config.MEDIA_URL_BASE);
  } else {
    const local = new AlmacenLocal(resolve(config.RUTA_DATOS, 'media'), config.MEDIA_URL_BASE);
    archivos = local;
    carpetaMedia = local.carpetaPublica;
  }

  let verificador: VerificadorIdentidad;
  let verificadorDev: VerificadorDev | undefined;
  if (config.AUTH_MODE === 'firebase') {
    const { auth } = await firebase(config);
    const { VerificadorFirebase } = await import('./infrastructure/auth/verificador-firebase.js');
    verificador = new VerificadorFirebase(auth);
  } else {
    verificadorDev = new VerificadorDev(config.DEV_AUTH_SECRET!, config.DEV_ADMIN_EMAIL!, config.DEV_ADMIN_PASSWORD!);
    verificador = verificadorDev;
  }

  return { inmuebles, carrusel, catalogo, archivos, procesador, verificador, verificadorDev, carpetaMedia };
}

/** Inicializa firebase-admin una sola vez. En Cloud Run usa la cuenta de servicio del servicio (sin llaves en archivos). */
let app: Promise<{ firestore: Firestore; storage: Storage; auth: Auth }> | undefined;
function firebase(config: Config) {
  app ??= (async () => {
    const { initializeApp, applicationDefault } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    const { getStorage } = await import('firebase-admin/storage');
    const { getAuth } = await import('firebase-admin/auth');
    const fb = initializeApp({ credential: applicationDefault(), ...(config.FIREBASE_PROJECT_ID ? { projectId: config.FIREBASE_PROJECT_ID } : {}) });
    const firestore = getFirestore(fb);
    firestore.settings({ ignoreUndefinedProperties: true });
    return { firestore, storage: getStorage(fb), auth: getAuth(fb) };
  })();
  return app;
}
