import type { FastifyReply, FastifyRequest } from 'fastify';
import { NoAutorizado } from '../domain/errores.js';
import type { UsuarioAutenticado, VerificadorIdentidad } from '../application/puertos.js';

declare module 'fastify' {
  interface FastifyRequest {
    usuario?: UsuarioAutenticado;
  }
}

/** Hook que protege las rutas del admin. Usa el token Bearer (no cookies), así que no hay riesgo de CSRF. */
export function requiereAdmin(verificador: VerificadorIdentidad) {
  return async (req: FastifyRequest, _reply: FastifyReply) => {
    const cabecera = req.headers.authorization ?? '';
    const [esquema, token] = cabecera.split(' ');
    if (esquema !== 'Bearer' || !token || token.length > 4096) throw new NoAutorizado('Inicia sesión para continuar');
    req.usuario = await verificador.verificarAdmin(token);
  };
}
