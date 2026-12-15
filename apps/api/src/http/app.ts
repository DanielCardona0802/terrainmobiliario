import Fastify, { type FastifyInstance } from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import type { Config } from '../config.js';
import type { Adaptadores, CasosDeUso } from '../contenedor.js';
import { manejarError } from './errores.js';
import { rutasPublicas } from './rutas/publicas.js';
import { rutasAdmin } from './rutas/admin.js';
import { rutasAuthDev } from './rutas/auth-dev.js';

interface Dependencias {
  config: Pick<Config, 'NODE_ENV' | 'LOG_LEVEL' | 'CORS_ORIGINS'>;
  casos: CasosDeUso;
  adaptadores: Pick<Adaptadores, 'verificador' | 'verificadorDev' | 'carpetaMedia'>;
}

export async function construirApp({ config, casos, adaptadores }: Dependencias): Promise<FastifyInstance> {
  const produccion = config.NODE_ENV === 'production';
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      // Nunca registrar tokens ni cookies.
      redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      ...(!produccion && config.NODE_ENV !== 'test' ? { transport: { target: 'pino-pretty' } } : {}),
    },
    bodyLimit: 512 * 1024,
    trustProxy: produccion, // detrás del balanceador de Cloud Run: IP real para el rate limit
    onProtoPoisoning: 'error',
    onConstructorPoisoning: 'error',
  });

  app.setErrorHandler(manejarError);
  app.setNotFoundHandler((_req, reply) => reply.status(404).send({ error: 'NO_ENCONTRADO', mensaje: 'Ruta no encontrada' }));

  await app.register(helmet, {
    // La API solo entrega JSON e imágenes: política estricta.
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    hsts: produccion ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
  });

  const origenes = config.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
  if (origenes.length) {
    await app.register(cors, { origin: origenes, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], maxAge: 600 });
  }

  await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' });
  await app.register(multipart);

  if (adaptadores.carpetaMedia) {
    await app.register(fastifyStatic, {
      root: adaptadores.carpetaMedia,
      prefix: '/media/',
      index: false,
      dotfiles: 'deny',
      list: false,
      immutable: true,
      maxAge: '365d',
    });
  }

  app.get('/api/salud', { config: { rateLimit: false } }, async () => ({ ok: true }));
  await app.register(rutasPublicas, { prefix: '/api', casos });
  await app.register(rutasAdmin, { prefix: '/api/admin', casos, verificador: adaptadores.verificador });
  if (adaptadores.verificadorDev) {
    await app.register(rutasAuthDev, { prefix: '/api/auth', verificador: adaptadores.verificadorDev });
  }

  return app;
}
