/**
 * Puertos (interfaces) que el núcleo necesita del mundo exterior.
 * Cada adaptador de infraestructura implementa uno; los casos de uso solo conocen estas interfaces (DIP).
 */
import type { Catalogo } from '@terra/schemas';
import type { Inmueble } from '../domain/inmueble.js';

export interface RepositorioInmuebles {
  /** Siguiente id correlativo (TER-<id>). Debe ser atómico. */
  siguienteId(): Promise<string>;
  buscar(id: string): Promise<Inmueble | null>;
  listar(): Promise<Inmueble[]>;
  guardar(inmueble: Inmueble): Promise<void>;
}

export interface RepositorioCarrusel {
  leer(): Promise<string[]>;
  guardar(ids: readonly string[]): Promise<void>;
}

/** Documento desnormalizado que lee el sitio público (1 lectura por visita al listado). */
export interface AlmacenCatalogo {
  leer(): Promise<Catalogo | null>;
  publicar(catalogo: Catalogo): Promise<void>;
}

export interface ArchivoAGuardar {
  clave: string;
  contenido: Buffer;
  tipoContenido: string;
}

export interface AlmacenArchivos {
  /** Guarda en el espacio público (con marca de agua) y devuelve la URL pública. */
  guardarPublico(archivo: ArchivoAGuardar): Promise<string>;
  /** Guarda el original sin marca de agua, nunca accesible desde internet. */
  guardarPrivado(archivo: ArchivoAGuardar): Promise<void>;
  eliminar(claves: readonly string[]): Promise<void>;
}

export interface ImagenProcesada {
  contenido: Buffer;
  tipoContenido: string;
  extension: string;
  ancho: number;
  alto: number;
}

export interface ProcesadorFotos {
  /**
   * Valida que el archivo sea una imagen permitida, la orienta, le quita metadatos (GPS incluido)
   * y genera la versión con marca de agua, la miniatura y el original saneado.
   */
  procesar(contenido: Buffer): Promise<{ principal: ImagenProcesada; miniatura: ImagenProcesada; original: ImagenProcesada }>;
}

export interface Reloj {
  ahora(): Date;
}

export interface GeneradorIds {
  uuid(): string;
}

export interface UsuarioAutenticado {
  uid: string;
  email?: string;
}

export interface VerificadorIdentidad {
  /** Devuelve el administrador dueño del token o lanza NoAutorizado. */
  verificarAdmin(token: string): Promise<UsuarioAutenticado>;
}
