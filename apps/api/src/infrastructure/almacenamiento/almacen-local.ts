import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import type { AlmacenArchivos, ArchivoAGuardar } from '../../application/puertos.js';

/**
 * Almacenamiento en disco para desarrollo. Simula los dos buckets de producción:
 *   <raiz>/publico  -> lo sirve la API en /media (fotos con marca de agua)
 *   <raiz>/privado  -> originales, nunca expuestos
 */
export class AlmacenLocal implements AlmacenArchivos {
  private readonly publico: string;
  private readonly privado: string;

  constructor(
    raiz: string,
    private readonly urlBase: string,
  ) {
    this.publico = resolve(raiz, 'publico');
    this.privado = resolve(raiz, 'privado');
  }

  get carpetaPublica() {
    return this.publico;
  }

  async guardarPublico(a: ArchivoAGuardar): Promise<string> {
    await this.escribir(this.publico, a);
    return `${this.urlBase}/${a.clave}`;
  }

  async guardarPrivado(a: ArchivoAGuardar): Promise<void> {
    await this.escribir(this.privado, a);
  }

  async eliminar(claves: readonly string[]): Promise<void> {
    await Promise.all(
      claves.flatMap((c) => [this.publico, this.privado].map((raiz) => rm(this.rutaSegura(raiz, c), { force: true }))),
    );
  }

  private async escribir(raiz: string, a: ArchivoAGuardar) {
    const ruta = this.rutaSegura(raiz, a.clave);
    await mkdir(dirname(ruta), { recursive: true });
    await writeFile(ruta, a.contenido);
  }

  /** Evita path traversal: la ruta final siempre debe quedar dentro de la raíz. */
  private rutaSegura(raiz: string, clave: string): string {
    const ruta = resolve(join(raiz, clave));
    if (!ruta.startsWith(raiz + sep)) throw new Error('Clave de archivo no válida');
    return ruta;
  }
}
