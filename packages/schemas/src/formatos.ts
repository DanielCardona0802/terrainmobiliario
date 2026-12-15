/**
 * Formatos de ficha técnica por familia de inmueble (fuente: TERRA FORMATOS.pdf).
 * Es la única definición: la usan el formulario del admin, la ficha pública y la validación de la API.
 */

export type CampoTipo = 'num' | 'text' | 'sel' | 'money';

export interface Campo {
  readonly key: string;
  readonly label: string;
  readonly tipo: CampoTipo;
  readonly unidad?: string;
  readonly opciones?: readonly string[];
}

export interface Casilla {
  readonly key: string;
  readonly label: string;
}

export interface Seccion {
  readonly titulo: string;
  readonly campos: readonly Campo[];
  readonly casillas: readonly Casilla[];
}

export interface Formato {
  readonly label: string;
  readonly tipos: readonly string[];
  /** Comercial e industrial se publican en venta o en posicionamiento, con o sin restricciones. */
  readonly modalidad: boolean;
  /** Secciones visibles en el sitio público. */
  readonly secciones: readonly Seccion[];
  /** Documentación: solo la ve el administrador. */
  readonly documentacion: Seccion;
}

const n = (key: string, label: string, unidad?: string): Campo => ({ key, label, tipo: 'num', ...(unidad ? { unidad } : {}) });
const t = (key: string, label: string): Campo => ({ key, label, tipo: 'text' });
const m = (key: string, label: string): Campo => ({ key, label, tipo: 'money' });
const s = (key: string, label: string, opciones: readonly string[]): Campo => ({ key, label, tipo: 'sel', opciones });
const c = (key: string, label: string): Casilla => ({ key, label });

const DOCUMENTACION_BASE: Seccion = {
  titulo: 'Documentación',
  campos: [
    t('escrituras', 'Escrituras'),
    t('ctl', 'Certificado de tradición (CTL)'),
    t('usoSuelo', 'Uso del suelo'),
    t('normas', 'Normas'),
    t('afectaciones', 'Afectaciones'),
    t('predial', 'Predial'),
    t('admon', 'Administración (paz y salvo)'),
    t('licencia', 'Licencia'),
    t('proyecto', 'Proyecto'),
    t('accesoVia', 'Acceso vía principal'),
    t('otros', 'Otros'),
  ],
  casillas: [c('serviciosEPM', 'Servicios EPM al día'), c('planos', 'Planos disponibles'), c('vueloDron', 'Vuelo con dron')],
};

const ZONAS = ['Local', 'Urbano', 'Logístico'] as const;

export const FORMATOS = {
  habitacional: {
    label: 'Habitacional',
    tipos: ['Apartamento', 'Apartaestudio', 'Casa', 'Finca', 'Lote'],
    modalidad: false,
    secciones: [
      {
        titulo: 'Descripción',
        campos: [
          n('area', 'Área', 'm²'),
          n('areaConst', 'Área construida', 'm²'),
          n('alcobas', 'Alcobas'),
          n('banos', 'Baños'),
          s('cocina', 'Cocina', ['Integral', 'Integral abierta', 'Semi-integral', 'Sencilla']),
          n('closets', 'Closets'),
          n('piso', 'Piso (nivel)'),
          s('interno', 'Ubicación', ['Exterior', 'Interior']),
          t('fachada', 'Fachada'),
          s('techo', 'Techo', ['Losa', 'Teja de barro', 'Madera', 'Drywall']),
          s('parqueadero', 'Parqueadero', ['Privado', 'Privado cubierto', '2 privados', 'Comunal', 'No tiene']),
          n('estrato', 'Estrato'),
          n('antiguedad', 'Antigüedad', 'años'),
        ],
        casillas: [
          c('zonaRopas', 'Zona de ropas'),
          c('patio', 'Patio'),
          c('balcon', 'Balcón'),
          c('terraza', 'Terraza'),
          c('vestier', 'Vestier'),
          c('citofono', 'Citófono'),
          c('cuartoUtil', 'Cuarto útil'),
          c('restauracion', 'Requiere restauración'),
        ],
      },
      {
        titulo: 'Comodidades',
        campos: [m('adminFee', 'Valor administración'), n('torres', 'Torres')],
        casillas: [
          c('vigilancia24', 'Vigilancia 24 h'),
          c('piscina', 'Piscina'),
          c('cancha', 'Cancha'),
          c('juegos', 'Juegos infantiles'),
          c('gym', 'Gimnasio'),
          c('sauna', 'Sauna'),
          c('turco', 'Turco'),
          c('senderos', 'Senderos'),
          c('pqVisitantes', 'Parqueadero de visitantes'),
        ],
      },
    ],
    documentacion: DOCUMENTACION_BASE,
  },
  comercial: {
    label: 'Comercial',
    tipos: ['Local comercial', 'Burbuja', 'Oficina', 'Lote comercial'],
    modalidad: true,
    secciones: [
      {
        titulo: 'Descripción',
        campos: [
          n('area', 'Área', 'm²'),
          n('frente', 'Frente', 'm'),
          n('fondo', 'Fondo', 'm'),
          n('alto', 'Alto', 'm'),
          s('puerta', 'Puerta', ['Cortina enrollable', 'Vidrio templado', 'Metálica', 'Madera']),
          s('piso', 'Piso', ['Porcelanato', 'Cerámica', 'Concreto pulido', 'Madera laminada']),
          n('antiguedad', 'Antigüedad', 'años'),
        ],
        casillas: [c('reja', 'Reja'), c('vidriera', 'Vidriera')],
      },
      {
        titulo: 'Comodidades',
        campos: [n('bano', 'Baños')],
        casillas: [c('cocina', 'Cocina o cocineta'), c('redIncendios', 'Red contraincendios')],
      },
      {
        titulo: 'Unidad y administración',
        campos: [m('adminFee', 'Valor administración')],
        casillas: [c('centroComercial', 'En centro comercial'), c('unidadCerrada', 'Unidad cerrada'), c('vigilancia', 'Vigilancia')],
      },
      {
        titulo: 'Información comercial',
        campos: [s('zona', 'Zona', ZONAS), n('indiceOcup', 'Índice de ocupación', '%'), m('canon', 'Canon de arriendo actual')],
        casillas: [],
      },
    ],
    documentacion: DOCUMENTACION_BASE,
  },
  industrial: {
    label: 'Industrial',
    tipos: ['Bodega', 'Lote industrial'],
    modalidad: true,
    secciones: [
      {
        titulo: 'Descripción',
        campos: [
          s('tipoIndustria', 'Tipo de industria', ['Ligera', 'Mediana', 'Pesada']),
          s('bodegaTipo', 'Bodega', ['Cerrada', 'Abierta']),
          n('area', 'Área', 'm²'),
          n('frente', 'Frente', 'm'),
          n('alto', 'Alto libre', 'm'),
          n('planta1', 'Planta 1er nivel', 'm²'),
          n('planta2', 'Planta 2do nivel', 'm²'),
          n('oficina', 'Oficinas', 'm²'),
          t('acceso', 'Acceso'),
          t('uso', 'Uso'),
          n('parqueaderos', 'Parqueaderos'),
        ],
        casillas: [
          c('muelle', 'Muelle de carga'),
          c('zonaManiobras', 'Zona de maniobras'),
          c('unidad', 'En unidad o parque industrial'),
        ],
      },
      {
        titulo: 'Servicios públicos',
        campos: [],
        casillas: [c('agua', 'Agua'), c('energia', 'Energía trifásica'), c('gas', 'Gas natural')],
      },
      {
        titulo: 'Información comercial',
        campos: [s('zona', 'Zona', ZONAS), n('indiceOcup', 'Índice de ocupación', '%'), m('canon', 'Canon de arriendo actual')],
        casillas: [],
      },
    ],
    documentacion: {
      ...DOCUMENTACION_BASE,
      casillas: [...DOCUMENTACION_BASE.casillas, c('permisosAmb', 'Permisos ambientales y vertimientos')],
    },
  },
  inversion: {
    label: 'Inversión',
    tipos: ['Edificio', 'Hotel', 'Parcelación', 'Centro comercial'],
    modalidad: false,
    secciones: [
      {
        titulo: 'Descripción de la propiedad',
        campos: [
          n('areaTotal', 'Área total', 'm²'),
          n('area', 'Área construida', 'm²'),
          n('niveles', 'Niveles'),
          n('parqueaderos', 'Parqueaderos'),
          n('indiceOcup', 'Índice de ocupación', '%'),
          n('antiguedad', 'Antigüedad', 'años'),
        ],
        casillas: [c('sinDesenglobe', 'Propiedad sin desenglobe')],
      },
      {
        titulo: 'Unidades y rentas',
        campos: [
          n('numAptos', 'Apartamentos'),
          m('rentaAptos', 'Renta por apartamento'),
          n('numLocales', 'Locales'),
          m('rentaLocales', 'Renta por local'),
          n('habitaciones', 'Habitaciones (hotel)'),
          n('capacidad', 'Capacidad', 'personas'),
          t('distribucion', 'Distribución por piso'),
        ],
        casillas: [],
      },
      {
        titulo: 'Lotes y parcelación',
        campos: [
          n('numLotes', 'Número de lotes'),
          n('areaLotes', 'Área por lote', 'm²'),
          m('valorLote', 'Valor lote promedio'),
          m('valorProyecto', 'Valor del proyecto'),
        ],
        casillas: [],
      },
    ],
    documentacion: DOCUMENTACION_BASE,
  },
} as const satisfies Record<string, Formato>;

export type FormatoId = keyof typeof FORMATOS;
export const FORMATO_IDS = Object.keys(FORMATOS) as FormatoId[];

export const TIPOS_INMUEBLE = FORMATO_IDS.flatMap((id) => [...FORMATOS[id].tipos]) as [string, ...string[]];
export type TipoInmueble = (typeof FORMATOS)[FormatoId]['tipos'][number];

export function formatoDeTipo(tipo: string): FormatoId {
  const id = FORMATO_IDS.find((f) => (FORMATOS[f].tipos as readonly string[]).includes(tipo));
  if (!id) throw new Error(`Tipo de inmueble desconocido: ${tipo}`);
  return id;
}

export function tieneModalidad(tipo: string): boolean {
  return FORMATOS[formatoDeTipo(tipo)].modalidad;
}

export type ValorFicha = string | number | boolean;
export type Ficha = Record<string, ValorFicha>;

export interface ErrorFicha {
  readonly campo: string;
  readonly mensaje: string;
}

/**
 * Valida una ficha contra las secciones dadas: rechaza claves que no pertenecen al formato
 * y valores del tipo equivocado. Así nadie puede guardar campos arbitrarios en la base de datos.
 */
export function validarFicha(secciones: readonly Seccion[], ficha: Ficha): ErrorFicha[] {
  const campos = new Map<string, Campo>();
  const casillas = new Set<string>();
  for (const sec of secciones) {
    sec.campos.forEach((cp) => campos.set(cp.key, cp));
    sec.casillas.forEach((cs) => casillas.add(cs.key));
  }
  const errores: ErrorFicha[] = [];
  for (const [key, valor] of Object.entries(ficha)) {
    if (casillas.has(key)) {
      if (typeof valor !== 'boolean') errores.push({ campo: key, mensaje: 'Debe ser sí o no' });
      continue;
    }
    const campo = campos.get(key);
    if (!campo) {
      errores.push({ campo: key, mensaje: 'El campo no pertenece al formato de este tipo de inmueble' });
      continue;
    }
    if (campo.tipo === 'num' || campo.tipo === 'money') {
      if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > 1e13) {
        errores.push({ campo: key, mensaje: 'Debe ser un número positivo' });
      }
    } else if (campo.tipo === 'sel') {
      if (typeof valor !== 'string' || !campo.opciones?.includes(valor)) {
        errores.push({ campo: key, mensaje: 'Opción no válida' });
      }
    } else if (typeof valor !== 'string' || valor.length > 300) {
      errores.push({ campo: key, mensaje: 'Texto de máximo 300 caracteres' });
    }
  }
  return errores;
}
