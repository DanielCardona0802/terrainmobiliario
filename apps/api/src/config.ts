import { z } from 'zod';

/**
 * Configuración desde variables de entorno, validada al arrancar: si falta algo, la API no inicia.
 * Los secretos nunca van en el código; en producción vienen de Secret Manager vía Cloud Run.
 */
const Esquema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    HOST: z.string().default('127.0.0.1'),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

    /** memoria = JSON local (desarrollo) · firestore = producción */
    PERSISTENCIA: z.enum(['memoria', 'firestore']).default('memoria'),
    RUTA_DATOS: z.string().default('.data'),

    /** dev = usuario local de prueba · firebase = Firebase Authentication */
    AUTH_MODE: z.enum(['dev', 'firebase']).default('dev'),
    DEV_ADMIN_EMAIL: z.string().email().optional(),
    DEV_ADMIN_PASSWORD: z.string().min(10).optional(),
    DEV_AUTH_SECRET: z.string().min(32).optional(),

    /** local = disco (desarrollo) · gcs = Cloud Storage */
    ALMACENAMIENTO: z.enum(['local', 'gcs']).default('local'),
    MEDIA_URL_BASE: z.string().default('/media'),
    GCS_BUCKET_PUBLICO: z.string().optional(),
    GCS_BUCKET_PRIVADO: z.string().optional(),

    FIREBASE_PROJECT_ID: z.string().optional(),
    /** Orígenes permitidos para CORS separados por coma. Vacío = sin CORS (mismo origen vía proxy/rewrites). */
    CORS_ORIGINS: z.string().default(''),
  })
  .superRefine((c, ctx) => {
    const falta = (campo: string, motivo: string) => ctx.addIssue({ code: 'custom', path: [campo], message: motivo });
    if (c.NODE_ENV === 'production') {
      if (c.AUTH_MODE === 'dev') falta('AUTH_MODE', 'El modo de autenticación dev está prohibido en producción');
      if (c.PERSISTENCIA !== 'firestore') falta('PERSISTENCIA', 'Producción usa Firestore');
      if (c.ALMACENAMIENTO !== 'gcs') falta('ALMACENAMIENTO', 'Producción usa Cloud Storage');
    }
    if (c.AUTH_MODE === 'dev') {
      if (!c.DEV_ADMIN_EMAIL) falta('DEV_ADMIN_EMAIL', 'Requerido en AUTH_MODE=dev');
      if (!c.DEV_ADMIN_PASSWORD) falta('DEV_ADMIN_PASSWORD', 'Requerido en AUTH_MODE=dev (mínimo 10 caracteres)');
      if (!c.DEV_AUTH_SECRET) falta('DEV_AUTH_SECRET', 'Requerido en AUTH_MODE=dev (mínimo 32 caracteres)');
    }
    if (c.ALMACENAMIENTO === 'gcs') {
      if (!c.GCS_BUCKET_PUBLICO) falta('GCS_BUCKET_PUBLICO', 'Requerido con ALMACENAMIENTO=gcs');
      if (!c.GCS_BUCKET_PRIVADO) falta('GCS_BUCKET_PRIVADO', 'Requerido con ALMACENAMIENTO=gcs');
    }
  });

export type Config = z.infer<typeof Esquema>;

export function cargarConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const r = Esquema.safeParse(env);
  if (!r.success) {
    const detalle = r.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Configuración inválida:\n${detalle}`);
  }
  return r.data;
}
