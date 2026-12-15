import type { z } from 'zod';
import { DatosInvalidos } from '../domain/errores.js';

/**
 * Valida la entrada en el borde de la aplicación. Cualquier adaptador (HTTP, script, cola)
 * pasa por aquí, así que los casos de uso nunca trabajan con datos sin validar.
 */
export function validar<S extends z.ZodType>(schema: S, datos: unknown): z.infer<S> {
  const r = schema.safeParse(datos);
  if (r.success) return r.data;
  throw new DatosInvalidos(
    'Revisa los datos enviados',
    r.error.issues.map((i) => ({ campo: i.path.join('.') || '(raíz)', mensaje: i.message })),
  );
}
