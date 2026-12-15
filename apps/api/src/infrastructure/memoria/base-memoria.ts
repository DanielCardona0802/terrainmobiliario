import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Catalogo } from '@terra/schemas';
import { Inmueble, type InmuebleDatos } from '../../domain/inmueble.js';
import type { AlmacenCatalogo, RepositorioCarrusel, RepositorioInmuebles } from '../../application/puertos.js';

interface Estado {
  ultimoId: number;
  inmuebles: Record<string, InmuebleDatos>;
  carrusel: string[];
  catalogo: Catalogo | null;
}

/**
 * Base de datos en memoria para desarrollo y pruebas. Si recibe una ruta, guarda todo en un JSON
 * para que los datos sobrevivan reinicios. No se usa en producción (allí va Firestore).
 */
export class BaseDatosMemoria {
  private estado: Estado = { ultimoId: 100, inmuebles: {}, carrusel: [], catalogo: null };
  private cola: Promise<void> = Promise.resolve();

  private constructor(private readonly ruta?: string) {}

  static async abrir(ruta?: string): Promise<BaseDatosMemoria> {
    const db = new BaseDatosMemoria(ruta);
    if (ruta) {
      try {
        db.estado = JSON.parse(await readFile(ruta, 'utf8')) as Estado;
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
    }
    return db;
  }

  leer<T>(fn: (e: Estado) => T): T {
    return structuredClone(fn(this.estado));
  }

  /** Escrituras en serie y guardado atómico (archivo temporal + rename). */
  async escribir(fn: (e: Estado) => void): Promise<void> {
    fn(this.estado);
    if (!this.ruta) return;
    const ruta = this.ruta;
    const contenido = JSON.stringify(this.estado, null, 2);
    this.cola = this.cola.then(async () => {
      await mkdir(dirname(ruta), { recursive: true });
      await writeFile(`${ruta}.tmp`, contenido, { mode: 0o600 });
      await rename(`${ruta}.tmp`, ruta);
    });
    await this.cola;
  }
}

export class RepositorioInmueblesMemoria implements RepositorioInmuebles {
  constructor(private readonly db: BaseDatosMemoria) {}

  async siguienteId(): Promise<string> {
    let id = 0;
    await this.db.escribir((e) => {
      e.ultimoId += 1;
      id = e.ultimoId;
    });
    return String(id);
  }

  async buscar(id: string): Promise<Inmueble | null> {
    const datos = this.db.leer((e) => e.inmuebles[id] ?? null);
    return datos ? Inmueble.desde(datos) : null;
  }

  async listar(): Promise<Inmueble[]> {
    return this.db.leer((e) => Object.values(e.inmuebles)).map((d) => Inmueble.desde(d));
  }

  async guardar(inmueble: Inmueble): Promise<void> {
    const datos = inmueble.aDatos();
    await this.db.escribir((e) => {
      e.inmuebles[datos.id] = datos;
    });
  }
}

export class RepositorioCarruselMemoria implements RepositorioCarrusel {
  constructor(private readonly db: BaseDatosMemoria) {}

  async leer(): Promise<string[]> {
    return this.db.leer((e) => e.carrusel);
  }

  async guardar(ids: readonly string[]): Promise<void> {
    await this.db.escribir((e) => {
      e.carrusel = [...ids];
    });
  }
}

export class AlmacenCatalogoMemoria implements AlmacenCatalogo {
  constructor(private readonly db: BaseDatosMemoria) {}

  async leer(): Promise<Catalogo | null> {
    return this.db.leer((e) => e.catalogo);
  }

  async publicar(catalogo: Catalogo): Promise<void> {
    await this.db.escribir((e) => {
      e.catalogo = structuredClone(catalogo);
    });
  }
}
