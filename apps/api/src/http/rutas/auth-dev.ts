import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { validar } from '../../application/validar.js';
import type { VerificadorDev } from '../../infrastructure/auth/verificador-dev.js';

const LoginSchema = z.object({ email: z.string().trim().max(200), password: z.string().max(200) });

/** SOLO DESARROLLO. En producción esta ruta no se registra (la configuración prohíbe AUTH_MODE=dev). */
export async function rutasAuthDev(app: FastifyInstance, { verificador }: { verificador: VerificadorDev }) {
  app.post(
    '/dev-login',
    { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const { email, password } = validar(LoginSchema, req.body);
      reply.header('Cache-Control', 'no-store');
      return { token: verificador.iniciarSesion(email, password) };
    },
  );
}
