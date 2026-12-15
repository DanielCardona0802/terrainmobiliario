import { formatoPrecio } from '@terra/schemas';

export { formatoPrecio };

/** $ 890 M · $ 1.250 M — para tarjetas y carrusel. */
export function precioCorto(valor: number): string {
  if (valor >= 1e6) return `$ ${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(Math.round(valor / 1e6))} M`;
  return formatoPrecio(valor);
}

export function fecha(iso?: string): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}

export function numero(v: number): string {
  return new Intl.NumberFormat('es-CO').format(v);
}

export const RANGOS_PRECIO = [
  { id: '', label: 'Cualquier precio', min: 0, max: Infinity },
  { id: '0-300', label: 'Hasta $300 M', min: 0, max: 300e6 },
  { id: '300-600', label: '$300 M a $600 M', min: 300e6, max: 600e6 },
  { id: '600-1000', label: '$600 M a $1.000 M', min: 600e6, max: 1000e6 },
  { id: '1000-', label: 'Más de $1.000 M', min: 1000e6, max: Infinity },
] as const;
