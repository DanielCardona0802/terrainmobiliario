import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import type { ErrorApi } from '@terra/schemas';
import { DatosInvalidos, ErrorDominio, NoAutorizado, NoEncontrado, ReglaDeNegocio } from '../domain/errores.js';

const ESTADO_POR_ERROR: [abstract new (...a: never[]) => ErrorDominio, number][] = [
  [DatosInvalidos, 400],
  [NoAutorizado, 401],
  [NoEncontrado, 404],
  [ReglaDeNegocio, 409],
];

/**
 * Traduce errores a respuestas HTTP. Nunca devuelve trazas ni mensajes internos:
 * los errores inesperados se registran en el log y el cliente solo recibe un mensaje genérico.
 */
export function manejarError(error: FastifyError | Error, req: FastifyRequest, reply: FastifyReply) {
  if (error instanceof ErrorDominio) {
    const cuerpo: ErrorApi = {
      error: error.codigo,
      mensaje: error.message,
      ...(error instanceof DatosInvalidos && error.detalles.length ? { detalles: error.detalles } : {}),
    };
    const status = ESTADO_POR_ERROR.find(([clase]) => error instanceof clase)?.[1] ?? 400;
    return reply.status(status).send(cuerpo);
  }

  const fe = error as FastifyError;
  const status = fe.statusCode ?? 500;
  if (status === 413 || fe.code === 'FST_REQ_FILE_TOO_LARGE') {
    return reply.status(413).send({ error: 'ARCHIVO_MUY_GRANDE', mensaje: 'El archivo supera el tamaño permitido' } satisfies ErrorApi);
  }
  if (status === 429) {
    return reply.status(429).send({ error: 'DEMASIADAS_SOLICITUDES', mensaje: 'Demasiadas solicitudes. Intenta en un momento' } satisfies ErrorApi);
  }
  if (status >= 400 && status < 500) {
    return reply.status(status).send({ error: 'SOLICITUD_INVALIDA', mensaje: 'Solicitud no válida' } satisfies ErrorApi);
  }

  req.log.error({ err: error }, 'Error no controlado');
  return reply.status(500).send({ error: 'ERROR_INTERNO', mensaje: 'Ocurrió un error. Intenta de nuevo' } satisfies ErrorApi);
}
