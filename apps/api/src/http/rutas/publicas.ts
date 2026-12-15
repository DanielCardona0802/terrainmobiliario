import type { FastifyInstance } from 'fastify';
import type { CasosDeUso } from '../../contenedor.js';

export async function rutasPublicas(app: FastifyInstance, opts: { casos: CasosDeUso }) {
  const { casos } = opts;

  app.addHook('onSend', async (_req, reply) => {
    // El CDN guarda 60 s (ahorra lecturas de Firestore); el navegador siempre pregunta,
    // así un cambio del admin se ve de inmediato en su propio navegador.
    if (reply.statusCode === 200) reply.header('Cache-Control', 'public, max-age=0, s-maxage=60');
  });

  app.get('/catalogo', async () => casos.obtenerCatalogo.ejecutar());

  app.get<{ Params: { id: string } }>('/inmuebles/:id', async (req) => casos.obtenerInmueble.ejecutar(req.params.id));
}
