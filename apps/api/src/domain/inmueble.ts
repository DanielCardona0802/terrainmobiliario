import {
  MAX_FOTOS,
  codigoDe,
  formatoDeTipo,
  tieneModalidad,
  type CambioDeEstado,
  type DatosInternos,
  type Estado,
  type Foto,
  type InmuebleAdmin,
  type InmuebleInput,
  type InmueblePublico,
  type MedioPago,
  type Modalidad,
  type ResumenInmueble,
} from '@terra/schemas';
import { NoEncontrado, ReglaDeNegocio } from './errores.js';

/** Foto guardada: además de lo público, conoce las claves de sus archivos para poder borrarlos. */
export interface FotoAlmacenada extends Foto {
  claves: string[];
}

/** Estado persistible del agregado. Es lo que guardan los repositorios. */
export interface InmuebleDatos {
  id: string;
  titulo: string;
  tipo: string;
  ciudad: string;
  barrio: string;
  precio: number;
  descripcion: string;
  pagos: MedioPago[];
  pagoNota: string;
  modalidad?: Modalidad;
  restricciones?: { tiene: boolean; texto: string };
  ficha: Record<string, string | number | boolean>;
  interno: DatosInternos;
  estado: Estado;
  fotos: FotoAlmacenada[];
  historial: CambioDeEstado[];
  publicadoEn: string;
  vendidoEn?: string;
  actualizadoEn: string;
}

/**
 * Agregado Inmueble. Concentra las reglas de negocio:
 * - nace disponible y registra cada cambio de estado;
 * - al venderse guarda la fecha de venta (y así pasa al histórico);
 * - solo comercial e industrial tienen modalidad y restricciones;
 * - máximo MAX_FOTOS fotos.
 */
export class Inmueble {
  private constructor(private datos: InmuebleDatos) {}

  static crear(id: string, input: InmuebleInput, ahora: Date): Inmueble {
    const fecha = ahora.toISOString();
    return new Inmueble({
      id,
      ...Inmueble.camposEditables(input),
      estado: 'disponible',
      fotos: [],
      historial: [{ estado: 'disponible', fecha, nota: 'Publicado' }],
      publicadoEn: fecha,
      actualizadoEn: fecha,
    });
  }

  static desde(datos: InmuebleDatos): Inmueble {
    return new Inmueble(structuredClone(datos));
  }

  private static camposEditables(input: InmuebleInput) {
    const conModalidad = tieneModalidad(input.tipo);
    return {
      titulo: input.titulo,
      tipo: input.tipo,
      ciudad: input.ciudad,
      barrio: input.barrio,
      precio: input.precio,
      descripcion: input.descripcion,
      pagos: [...input.pagos],
      pagoNota: input.pagoNota,
      ...(conModalidad && input.modalidad ? { modalidad: input.modalidad } : {}),
      ...(conModalidad && input.restricciones
        ? { restricciones: { tiene: input.restricciones.tiene, texto: input.restricciones.tiene ? input.restricciones.texto : '' } }
        : {}),
      ficha: { ...input.ficha },
      interno: structuredClone(input.interno),
    };
  }

  get id() {
    return this.datos.id;
  }
  get estado() {
    return this.datos.estado;
  }
  get vendido() {
    return this.datos.estado === 'vendido';
  }
  get fotos(): readonly FotoAlmacenada[] {
    return this.datos.fotos;
  }

  actualizar(input: InmuebleInput, ahora: Date): void {
    const { modalidad: _m, restricciones: _r, ...resto } = this.datos;
    this.datos = { ...resto, ...Inmueble.camposEditables(input), actualizadoEn: ahora.toISOString() };
  }

  cambiarEstado(estado: Estado, ahora: Date, nota?: string): void {
    if (estado === this.datos.estado) throw new ReglaDeNegocio(`El inmueble ya está en estado ${estado}`);
    const fecha = ahora.toISOString();
    this.datos.estado = estado;
    this.datos.historial.push({ estado, fecha, ...(nota ? { nota } : {}) });
    if (estado === 'vendido') this.datos.vendidoEn = fecha;
    else delete this.datos.vendidoEn;
    this.datos.actualizadoEn = fecha;
  }

  agregarFoto(foto: FotoAlmacenada, ahora: Date): void {
    if (this.datos.fotos.length >= MAX_FOTOS) throw new ReglaDeNegocio(`Máximo ${MAX_FOTOS} fotos por inmueble`);
    this.datos.fotos.push(foto);
    this.datos.actualizadoEn = ahora.toISOString();
  }

  quitarFoto(fotoId: string, ahora: Date): FotoAlmacenada {
    const i = this.datos.fotos.findIndex((f) => f.id === fotoId);
    if (i < 0) throw new NoEncontrado('La foto no existe');
    const [foto] = this.datos.fotos.splice(i, 1);
    this.datos.actualizadoEn = ahora.toISOString();
    return foto!;
  }

  /** Reordena las fotos. La primera es la portada. Debe incluir exactamente las fotos actuales. */
  ordenarFotos(ids: readonly string[], ahora: Date): void {
    const actuales = new Map(this.datos.fotos.map((f) => [f.id, f]));
    const unicos = new Set(ids);
    if (unicos.size !== ids.length || ids.length !== actuales.size || !ids.every((id) => actuales.has(id))) {
      throw new ReglaDeNegocio('El orden debe incluir todas las fotos del inmueble, sin repetir');
    }
    this.datos.fotos = ids.map((id) => actuales.get(id)!);
    this.datos.actualizadoEn = ahora.toISOString();
  }

  aDatos(): InmuebleDatos {
    return structuredClone(this.datos);
  }

  aResumen(): ResumenInmueble {
    const d = this.datos;
    const portada = d.fotos[0];
    const num = (k: string) => (typeof d.ficha[k] === 'number' ? (d.ficha[k] as number) : undefined);
    return limpiar({
      id: d.id,
      codigo: codigoDe(d.id),
      titulo: d.titulo,
      tipo: d.tipo,
      formato: formatoDeTipo(d.tipo),
      ciudad: d.ciudad,
      barrio: d.barrio,
      precio: d.precio,
      estado: d.estado,
      modalidad: d.modalidad,
      portada: portada ? { url: portada.url, thumbUrl: portada.thumbUrl } : undefined,
      numFotos: d.fotos.length,
      area: num('area'),
      alcobas: num('alcobas'),
      banos: num('banos') ?? num('bano'),
      publicadoEn: d.publicadoEn,
      vendidoEn: d.vendidoEn,
    });
  }

  /** Vista pública: sin datos internos ni claves de almacenamiento. */
  aPublico(): InmueblePublico {
    const { portada: _p, numFotos: _n, ...resumen } = this.aResumen();
    const d = this.datos;
    return limpiar({
      ...resumen,
      descripcion: d.descripcion,
      pagos: [...d.pagos],
      pagoNota: d.pagoNota,
      restricciones: d.restricciones ? { ...d.restricciones } : undefined,
      ficha: { ...d.ficha },
      fotos: d.fotos.map(({ claves: _c, ...f }) => f),
    });
  }

  aAdmin(enCarrusel: boolean): InmuebleAdmin {
    const d = this.datos;
    return {
      ...this.aPublico(),
      interno: structuredClone(d.interno),
      historial: structuredClone(d.historial),
      enCarrusel,
      actualizadoEn: d.actualizadoEn,
    };
  }
}

/** Quita las propiedades undefined (Firestore no las acepta y el JSON queda más limpio). */
function limpiar<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}
