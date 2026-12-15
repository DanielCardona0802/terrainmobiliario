import type { Catalogo, ErrorApi, InmuebleAdmin, InmuebleInput, InmueblePublico, ResumenInmueble, Estado } from '@terra/schemas';

export class ErrorDeApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
    mensaje: string,
    readonly detalles: { campo: string; mensaje: string }[] = [],
  ) {
    super(mensaje);
  }
}

type ObtenerToken = () => Promise<string | null>;
let obtenerToken: ObtenerToken = async () => null;
let alExpirarSesion: () => void = () => {};

/** El módulo de autenticación registra aquí cómo obtener el token y qué hacer si vence. */
export function configurarSesion(token: ObtenerToken, expirar: () => void) {
  obtenerToken = token;
  alExpirarSesion = expirar;
}

interface Opciones {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  cuerpo?: unknown;
  archivo?: File;
  admin?: boolean;
  signal?: AbortSignal;
}

async function pedir<T>(ruta: string, { metodo = 'GET', cuerpo, archivo, admin = false, signal }: Opciones = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  let body: BodyInit | undefined;
  if (archivo) {
    const form = new FormData();
    form.append('foto', archivo);
    body = form;
  } else if (cuerpo !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(cuerpo);
  }
  if (admin) {
    const token = await obtenerToken();
    if (!token) {
      alExpirarSesion();
      throw new ErrorDeApi(401, 'NO_AUTORIZADO', 'Inicia sesión para continuar');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`/api${ruta}`, { method: metodo, headers, body, signal, credentials: 'same-origin' });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ErrorDeApi(0, 'SIN_CONEXION', 'No hay conexión. Revisa tu internet e intenta de nuevo');
  }

  if (res.status === 204) return undefined as T;
  const datos = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) {
    const err = (datos ?? {}) as Partial<ErrorApi>;
    if (res.status === 401 && admin) alExpirarSesion();
    throw new ErrorDeApi(res.status, err.error ?? 'ERROR', err.mensaje ?? 'Ocurrió un error', err.detalles ?? []);
  }
  return datos as T;
}

export const api = {
  catalogo: (signal?: AbortSignal) => pedir<Catalogo>('/catalogo', { signal }),
  inmueble: (id: string, signal?: AbortSignal) => pedir<InmueblePublico>(`/inmuebles/${encodeURIComponent(id)}`, { signal }),

  devLogin: (email: string, password: string) =>
    pedir<{ token: string }>('/auth/dev-login', { metodo: 'POST', cuerpo: { email, password } }),

  admin: {
    listar: () => pedir<InmuebleAdmin[]>('/admin/inmuebles', { admin: true }),
    obtener: (id: string) => pedir<InmuebleAdmin>(`/admin/inmuebles/${encodeURIComponent(id)}`, { admin: true }),
    crear: (datos: InmuebleInput) => pedir<InmuebleAdmin>('/admin/inmuebles', { metodo: 'POST', cuerpo: datos, admin: true }),
    actualizar: (id: string, datos: InmuebleInput) =>
      pedir<InmuebleAdmin>(`/admin/inmuebles/${encodeURIComponent(id)}`, { metodo: 'PUT', cuerpo: datos, admin: true }),
    cambiarEstado: (id: string, estado: Estado, nota?: string) =>
      pedir<InmuebleAdmin>(`/admin/inmuebles/${encodeURIComponent(id)}/estado`, { metodo: 'PATCH', cuerpo: { estado, nota }, admin: true }),
    subirFoto: (id: string, archivo: File) =>
      pedir<InmuebleAdmin>(`/admin/inmuebles/${encodeURIComponent(id)}/fotos`, { metodo: 'POST', archivo, admin: true }),
    eliminarFoto: (id: string, fotoId: string) =>
      pedir<InmuebleAdmin>(`/admin/inmuebles/${encodeURIComponent(id)}/fotos/${encodeURIComponent(fotoId)}`, { metodo: 'DELETE', admin: true }),
    ordenarFotos: (id: string, ids: string[]) =>
      pedir<InmuebleAdmin>(`/admin/inmuebles/${encodeURIComponent(id)}/fotos/orden`, { metodo: 'PUT', cuerpo: { ids }, admin: true }),
    carrusel: () => pedir<{ ids: string[] }>('/admin/carrusel', { admin: true }),
    definirCarrusel: (ids: string[]) => pedir<ResumenInmueble[]>('/admin/carrusel', { metodo: 'PUT', cuerpo: { ids }, admin: true }),
  },
};
