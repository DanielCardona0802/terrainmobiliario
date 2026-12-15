import type { Catalogo, ResumenInmueble } from '@terra/schemas';
import type { Inmueble } from './inmueble.js';

/**
 * Arma el documento "catálogo": todo lo que el sitio público necesita para el inicio,
 * Propiedades disponibles e Histórico en una sola lectura.
 * - disponibles: estado disponible u oferta, del más reciente al más antiguo;
 * - vendidos: solo vendidos, por fecha de venta;
 * - carrusel: en el orden elegido por el admin, sin vendidos.
 */
export function construirCatalogo(inmuebles: readonly Inmueble[], carruselIds: readonly string[], ahora: Date): Catalogo {
  const resumenes = inmuebles.map((i) => i.aResumen());
  const porId = new Map(resumenes.map((r) => [r.id, r]));
  const desc = (a?: string, b?: string) => (b ?? '').localeCompare(a ?? '');

  const disponibles = resumenes
    .filter((r) => r.estado !== 'vendido')
    .sort((a, b) => desc(a.publicadoEn, b.publicadoEn));
  const vendidos = resumenes.filter((r) => r.estado === 'vendido').sort((a, b) => desc(a.vendidoEn, b.vendidoEn));
  const carrusel = carruselIds
    .map((id) => porId.get(id))
    .filter((r): r is ResumenInmueble => !!r && r.estado !== 'vendido');

  return { disponibles, vendidos, carrusel, actualizadoEn: ahora.toISOString() };
}
