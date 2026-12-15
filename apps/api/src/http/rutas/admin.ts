import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { MAX_FOTO_BYTES } from '@terra/schemas';
import { DatosInvalidos } from '../../domain/errores.js';
import type { VerificadorIdentidad } from '../../application/puertos.js';
import type { CasosDeUso } from '../../contenedor.js';
import { requiereAdmin } from '../autenticacion.js';

interface Opciones {
  casos: CasosDeUso;
  verificador: VerificadorIdentidad;
}
type ConId = { Params: { id: string } };
const FotoIdSchema = z.string().uuid();

export async function rutasAdmin(app: FastifyInstance, { casos, verificador }: Opciones) {
  app.addHook('onRequest', requiereAdmin(verificador));
  app.addHook('onSend', async (_req, reply) => {
    reply.header('Cache-Control', 'no-store');
  });

  app.get('/yo', async (req) => ({ uid: req.usuario!.uid, email: req.usuario!.email }));

  app.get('/inmuebles', async () => casos.listarAdmin.ejecutar());
  app.get<ConId>('/inmuebles/:id', async (req) => casos.obtenerAdmin.ejecutar(req.params.id));

  app.post('/inmuebles', async (req, reply) => {
    const creado = await casos.crear.ejecutar(req.body);
    return reply.status(201).send(creado);
  });

  app.put<ConId>('/inmuebles/:id', async (req) => casos.actualizar.ejecutar(req.params.id, req.body));
  app.patch<ConId>('/inmuebles/:id/estado', async (req) => casos.cambiarEstado.ejecutar(req.params.id, req.body));

  app.post<ConId>(
    '/inmuebles/:id/fotos',
    { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const archivo = await req.file({ limits: { fileSize: MAX_FOTO_BYTES, files: 1, fields: 0, parts: 1 } });
      if (!archivo) throw new DatosInvalidos('Adjunta una foto');
      const contenido = await archivo.toBuffer(); // lanza 413 si supera el límite
      const actualizado = await casos.subirFoto.ejecutar(req.params.id, contenido);
      return reply.status(201).send(actualizado);
    },
  );

  app.delete<{ Params: { id: string; fotoId: string } }>('/inmuebles/:id/fotos/:fotoId', async (req) => {
    const fotoId = FotoIdSchema.safeParse(req.params.fotoId);
    if (!fotoId.success) throw new DatosInvalidos('Foto no válida');
    return casos.eliminarFoto.ejecutar(req.params.id, fotoId.data);
  });

  app.put<ConId>('/inmuebles/:id/fotos/orden', async (req) => casos.ordenarFotos.ejecutar(req.params.id, req.body));

  app.get('/carrusel', async () => casos.obtenerCarrusel.ejecutar());
  app.put('/carrusel', async (req) => casos.definirCarrusel.ejecutar(req.body));
}
