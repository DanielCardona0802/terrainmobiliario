import type { Adaptadores } from '../src/contenedor.js';
import type { AlmacenArchivos, ArchivoAGuardar, ProcesadorFotos } from '../src/application/puertos.js';
import {
  AlmacenCatalogoMemoria,
  BaseDatosMemoria,
  RepositorioCarruselMemoria,
  RepositorioInmueblesMemoria,
} from '../src/infrastructure/memoria/base-memoria.js';
import { VerificadorDev } from '../src/infrastructure/auth/verificador-dev.js';

export class AlmacenFalso implements AlmacenArchivos {
  publicos = new Map<string, ArchivoAGuardar>();
  privados = new Map<string, ArchivoAGuardar>();
  async guardarPublico(a: ArchivoAGuardar) {
    this.publicos.set(a.clave, a);
    return `/media/${a.clave}`;
  }
  async guardarPrivado(a: ArchivoAGuardar) {
    this.privados.set(a.clave, a);
  }
  async eliminar(claves: readonly string[]) {
    claves.forEach((c) => {
      this.publicos.delete(c);
      this.privados.delete(c);
    });
  }
}

export const procesadorFalso: ProcesadorFotos = {
  async procesar(contenido) {
    const img = { contenido, tipoContenido: 'image/webp', extension: 'webp', ancho: 100, alto: 80 };
    return { principal: img, miniatura: img, original: { ...img, extension: 'jpg', tipoContenido: 'image/jpeg' } };
  },
};

export const CREDENCIALES = { email: 'admin@terra.test', password: 'clave-de-prueba-123' };

export async function adaptadoresDePrueba(over: Partial<Adaptadores> = {}) {
  const db = await BaseDatosMemoria.abrir();
  const verificadorDev = new VerificadorDev('x'.repeat(32), CREDENCIALES.email, CREDENCIALES.password);
  const archivos = new AlmacenFalso();
  const adaptadores: Adaptadores & { archivos: AlmacenFalso } = {
    inmuebles: new RepositorioInmueblesMemoria(db),
    carrusel: new RepositorioCarruselMemoria(db),
    catalogo: new AlmacenCatalogoMemoria(db),
    archivos,
    procesador: procesadorFalso,
    verificador: verificadorDev,
    verificadorDev,
    ...over,
  } as Adaptadores & { archivos: AlmacenFalso };
  return adaptadores;
}

export const inmuebleValido = (extra: object = {}) => ({
  titulo: 'Apartamento con vista en El Poblado',
  tipo: 'Apartamento',
  ciudad: 'Medellín',
  barrio: 'Los Balsos',
  precio: 890_000_000,
  descripcion: 'Piso 14 con vista abierta al valle de Aburrá y balcón corrido.',
  pagos: ['hipotecario', 'efectivo'],
  ficha: { area: 132, alcobas: 3, balcon: true },
  interno: { propietario: 'Ana María Vélez', direccion: 'Cra. 25 # 9 Sur-120', documentacion: {} },
  ...extra,
});
