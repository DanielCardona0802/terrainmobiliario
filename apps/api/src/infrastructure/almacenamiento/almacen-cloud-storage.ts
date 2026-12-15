import type { Storage } from 'firebase-admin/storage';
import type { AlmacenArchivos, ArchivoAGuardar } from '../../application/puertos.js';

/**
 * Producción: dos buckets de Cloud Storage.
 *  - público: fotos con marca de agua, servidas por CDN con caché larga (los nombres son UUID, nunca cambian).
 *  - privado: originales sin marca. Sin acceso público; solo la cuenta de servicio de la API.
 */
export class AlmacenCloudStorage implements AlmacenArchivos {
  constructor(
    private readonly storage: Storage,
    private readonly bucketPublico: string,
    private readonly bucketPrivado: string,
    private readonly urlBase: string,
  ) {}

  async guardarPublico(a: ArchivoAGuardar): Promise<string> {
    await this.storage
      .bucket(this.bucketPublico)
      .file(a.clave)
      .save(a.contenido, {
        resumable: false,
        contentType: a.tipoContenido,
        metadata: { cacheControl: 'public, max-age=31536000, immutable' },
      });
    return `${this.urlBase}/${a.clave}`;
  }

  async guardarPrivado(a: ArchivoAGuardar): Promise<void> {
    await this.storage
      .bucket(this.bucketPrivado)
      .file(a.clave)
      .save(a.contenido, { resumable: false, contentType: a.tipoContenido, metadata: { cacheControl: 'private, no-store' } });
  }

  async eliminar(claves: readonly string[]): Promise<void> {
    await Promise.all(
      claves.map((clave) => {
        const bucket = clave.startsWith('originales/') ? this.bucketPrivado : this.bucketPublico;
        return this.storage.bucket(bucket).file(clave).delete({ ignoreNotFound: true });
      }),
    );
  }
}
