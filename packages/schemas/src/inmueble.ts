import { z } from 'zod';
import { FORMATOS, TIPOS_INMUEBLE, formatoDeTipo, tieneModalidad, validarFicha, type FormatoId } from './formatos.js';

export const ESTADOS = ['disponible', 'oferta', 'vendido'] as const;
export type Estado = (typeof ESTADOS)[number];
export const ESTADO_LABEL: Record<Estado, string> = { disponible: 'Disponible', oferta: 'Oferta', vendido: 'Vendido' };

export const PAGOS = ['hipotecario', 'efectivo', 'permuta'] as const;
export type MedioPago = (typeof PAGOS)[number];
export const PAGO_LABEL: Record<MedioPago, string> = {
  hipotecario: 'Crédito hipotecario',
  efectivo: 'Efectivo',
  permuta: 'Permuta',
};

export const MODALIDADES = ['venta', 'posicionamiento'] as const;
export type Modalidad = (typeof MODALIDADES)[number];
export const MODALIDAD_LABEL: Record<Modalidad, string> = { venta: 'Venta', posicionamiento: 'Posicionamiento' };

export const MAX_FOTOS = 30;
export const MAX_CARRUSEL = 6;
export const MAX_FOTO_BYTES = 15 * 1024 * 1024;
export const FOTO_MIME_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Id interno del inmueble: número correlativo. El código visible es TER-<id>. */
export const InmuebleIdSchema = z.string().regex(/^\d{1,9}$/, 'Id no válido');
export const codigoDe = (id: string) => `TER-${id}`;

// Texto plano: recorta espacios y rechaza caracteres de control (salvo saltos de línea).
// eslint-disable-next-line no-control-regex -- es justo lo que queremos detectar
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const texto = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `Mínimo ${min} caracteres`)
    .max(max, `Máximo ${max} caracteres`)
    .refine((v) => !CONTROL.test(v), 'Contiene caracteres no permitidos');

const ValorFichaSchema = z.union([z.string().trim().max(300), z.number().finite().nonnegative().max(1e13), z.boolean()]);
export const FichaSchema = z.record(z.string().regex(/^[a-zA-Z0-9]{1,40}$/), ValorFichaSchema).refine(
  (f) => Object.keys(f).length <= 80,
  'Demasiados campos',
);

export const RestriccionesSchema = z.object({
  tiene: z.boolean(),
  texto: z.string().trim().max(1000).default(''),
});

export const DatosInternosSchema = z.object({
  propietario: z.string().trim().max(120).default(''),
  direccion: z.string().trim().max(200).default(''),
  unidad: z.string().trim().max(60).default(''),
  fechaCaptacion: z.iso.date().optional(),
  documentacion: FichaSchema.default({}),
});
export type DatosInternos = z.infer<typeof DatosInternosSchema>;

/** Lo que el administrador envía al crear o editar un inmueble. */
export const InmuebleInputSchema = z
  .object({
    titulo: texto(5, 120),
    tipo: z.enum(TIPOS_INMUEBLE),
    ciudad: texto(2, 60),
    barrio: texto(2, 120),
    precio: z.number({ error: 'Ingresa el precio' }).int('Sin decimales').positive('Debe ser mayor que cero').max(1e13),
    descripcion: texto(20, 3000),
    pagos: z
      .array(z.enum(PAGOS))
      .min(1, 'Elige al menos un medio de pago')
      .refine((a) => new Set(a).size === a.length, 'Medios de pago repetidos'),
    pagoNota: z.string().trim().max(300).default(''),
    modalidad: z.enum(MODALIDADES).optional(),
    restricciones: RestriccionesSchema.optional(),
    ficha: FichaSchema.default({}),
    interno: DatosInternosSchema.default({ propietario: '', direccion: '', unidad: '', documentacion: {} }),
  })
  .superRefine((v, ctx) => {
    const formato: FormatoId = formatoDeTipo(v.tipo);
    const def = FORMATOS[formato];
    if (tieneModalidad(v.tipo)) {
      if (!v.modalidad) ctx.addIssue({ code: 'custom', path: ['modalidad'], message: 'Elige venta o posicionamiento' });
      if (!v.restricciones) {
        ctx.addIssue({ code: 'custom', path: ['restricciones'], message: 'Indica si tiene restricciones' });
      } else if (v.restricciones.tiene && v.restricciones.texto.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['restricciones', 'texto'], message: 'Describe las restricciones' });
      }
    }
    for (const e of validarFicha(def.secciones, v.ficha)) {
      ctx.addIssue({ code: 'custom', path: ['ficha', e.campo], message: e.mensaje });
    }
    for (const e of validarFicha([def.documentacion], v.interno.documentacion)) {
      ctx.addIssue({ code: 'custom', path: ['interno', 'documentacion', e.campo], message: e.mensaje });
    }
  });
export type InmuebleInput = z.infer<typeof InmuebleInputSchema>;
export type InmuebleInputForm = z.input<typeof InmuebleInputSchema>;

export const CambioEstadoSchema = z.object({
  estado: z.enum(ESTADOS),
  nota: z.string().trim().max(200).optional(),
});

export const CarruselSchema = z.object({
  ids: z
    .array(InmuebleIdSchema)
    .max(MAX_CARRUSEL, `Máximo ${MAX_CARRUSEL} inmuebles en el carrusel`)
    .refine((a) => new Set(a).size === a.length, 'Inmuebles repetidos'),
});

export const OrdenFotosSchema = z.object({ ids: z.array(z.string().uuid()).max(MAX_FOTOS) });

/* ------------------------------ Respuestas ------------------------------ */

export interface Foto {
  id: string;
  url: string;
  thumbUrl: string;
  ancho: number;
  alto: number;
}

export interface CambioDeEstado {
  estado: Estado;
  fecha: string;
  nota?: string;
}

/** Tarjeta del listado (va dentro del documento catálogo). */
export interface ResumenInmueble {
  id: string;
  codigo: string;
  titulo: string;
  tipo: string;
  formato: FormatoId;
  ciudad: string;
  barrio: string;
  precio: number;
  estado: Estado;
  modalidad?: Modalidad;
  portada?: Pick<Foto, 'url' | 'thumbUrl'>;
  numFotos: number;
  area?: number;
  alcobas?: number;
  banos?: number;
  publicadoEn: string;
  vendidoEn?: string;
}

/** Ficha pública: nunca lleva datos internos (propietario, dirección, documentación). */
export interface InmueblePublico extends Omit<ResumenInmueble, 'portada' | 'numFotos'> {
  descripcion: string;
  pagos: MedioPago[];
  pagoNota: string;
  restricciones?: z.infer<typeof RestriccionesSchema>;
  ficha: Record<string, string | number | boolean>;
  fotos: Foto[];
}

export interface InmuebleAdmin extends InmueblePublico {
  interno: DatosInternos;
  historial: CambioDeEstado[];
  enCarrusel: boolean;
  actualizadoEn: string;
}

export interface Catalogo {
  disponibles: ResumenInmueble[];
  vendidos: ResumenInmueble[];
  carrusel: ResumenInmueble[];
  actualizadoEn: string;
}

export interface ErrorApi {
  error: string;
  mensaje: string;
  detalles?: { campo: string; mensaje: string }[];
}
