import { OrdenFotosSchema, type InmuebleAdmin } from '@terra/schemas';
import type { PublicadorCatalogo } from '../publicador-catalogo.js';
import type {
  AlmacenArchivos,
  GeneradorIds,
  ProcesadorFotos,
  Reloj,
  RepositorioCarrusel,
  RepositorioInmuebles,
} from '../puertos.js';
import { validar } from '../validar.js';
import { cargar } from './admin-inmuebles.js';

interface Dependencias {
  inmuebles: RepositorioInmuebles;
  carrusel: RepositorioCarrusel;
  archivos: AlmacenArchivos;
  procesador: ProcesadorFotos;
  publicador: PublicadorCatalogo;
  reloj: Reloj;
  ids: GeneradorIds;
}

async function respuesta(d: Dependencias, inmueble: Awaited<ReturnType<typeof cargar>>): Promise<InmuebleAdmin> {
  return inmueble.aAdmin((await d.carrusel.leer()).includes(inmueble.id));
}

/** Sube una foto: se procesa con marca de agua antes de guardarse. Nunca se publica una foto sin marca. */
export class SubirFoto {
  constructor(private readonly d: Dependencias) {}

  async ejecutar(id: unknown, contenido: Buffer): Promise<InmuebleAdmin> {
    const inmueble = await cargar(this.d.inmuebles, id);
    const { principal, miniatura, original } = await this.d.procesador.procesar(contenido);

    const fotoId = this.d.ids.uuid();
    const base = `inmuebles/${inmueble.id}/${fotoId}`;
    const claves = {
      principal: `${base}.${principal.extension}`,
      miniatura: `${base}-thumb.${miniatura.extension}`,
      original: `originales/${base}.${original.extension}`,
    };

    const [url, thumbUrl] = await Promise.all([
      this.d.archivos.guardarPublico({ clave: claves.principal, contenido: principal.contenido, tipoContenido: principal.tipoContenido }),
      this.d.archivos.guardarPublico({ clave: claves.miniatura, contenido: miniatura.contenido, tipoContenido: miniatura.tipoContenido }),
      this.d.archivos.guardarPrivado({ clave: claves.original, contenido: original.contenido, tipoContenido: original.tipoContenido }),
    ]);

    try {
      inmueble.agregarFoto(
        { id: fotoId, url, thumbUrl, ancho: principal.ancho, alto: principal.alto, claves: Object.values(claves) },
        this.d.reloj.ahora(),
      );
      await this.d.inmuebles.guardar(inmueble);
    } catch (e) {
      // Si la regla falla (p. ej. máximo de fotos) no dejamos archivos huérfanos.
      await this.d.archivos.eliminar(Object.values(claves));
      throw e;
    }
    await this.d.publicador.republicar();
    return respuesta(this.d, inmueble);
  }
}

export class EliminarFoto {
  constructor(private readonly d: Dependencias) {}

  async ejecutar(id: unknown, fotoId: string): Promise<InmuebleAdmin> {
    const inmueble = await cargar(this.d.inmuebles, id);
    const foto = inmueble.quitarFoto(fotoId, this.d.reloj.ahora());
    await this.d.inmuebles.guardar(inmueble);
    await this.d.archivos.eliminar(foto.claves);
    await this.d.publicador.republicar();
    return respuesta(this.d, inmueble);
  }
}

export class OrdenarFotos {
  constructor(private readonly d: Dependencias) {}

  async ejecutar(id: unknown, datos: unknown): Promise<InmuebleAdmin> {
    const inmueble = await cargar(this.d.inmuebles, id);
    const { ids } = validar(OrdenFotosSchema, datos);
    inmueble.ordenarFotos(ids, this.d.reloj.ahora());
    await this.d.inmuebles.guardar(inmueble);
    await this.d.publicador.republicar();
    return respuesta(this.d, inmueble);
  }
}

export type DependenciasFotos = Dependencias;
