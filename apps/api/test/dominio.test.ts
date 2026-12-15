import { describe, expect, it } from 'vitest';
import { InmuebleInputSchema } from '@terra/schemas';
import { Inmueble } from '../src/domain/inmueble.js';
import { construirCatalogo } from '../src/domain/catalogo.js';
import { NoEncontrado, ReglaDeNegocio } from '../src/domain/errores.js';

const t0 = new Date('2026-12-01T10:00:00Z');
const t1 = new Date('2026-12-05T10:00:00Z');

const input = (extra: object = {}) =>
  InmuebleInputSchema.parse({
    titulo: 'Local esquinero',
    tipo: 'Local comercial',
    ciudad: 'Envigado',
    barrio: 'Zona Centro',
    precio: 640_000_000,
    descripcion: 'Local de esquina con doble fachada en vidrio y alto flujo peatonal.',
    pagos: ['efectivo'],
    modalidad: 'venta',
    restricciones: { tiene: true, texto: 'No bares' },
    ficha: { area: 86 },
    interno: { propietario: 'Jorge Ochoa', direccion: 'Cl. 38 Sur', documentacion: { escrituras: 'Al día' } },
    ...extra,
  });

const foto = (id: string) => ({ id, url: `/m/${id}.webp`, thumbUrl: `/m/${id}-t.webp`, ancho: 10, alto: 10, claves: [id] });

describe('Inmueble', () => {
  it('nace disponible con historial', () => {
    const i = Inmueble.crear('101', input(), t0);
    expect(i.estado).toBe('disponible');
    expect(i.aAdmin(false).historial).toEqual([{ estado: 'disponible', fecha: t0.toISOString(), nota: 'Publicado' }]);
  });

  it('al venderse guarda la fecha y al reactivarse la quita', () => {
    const i = Inmueble.crear('101', input(), t0);
    i.cambiarEstado('vendido', t1);
    expect(i.aPublico().vendidoEn).toBe(t1.toISOString());
    i.cambiarEstado('disponible', t1, 'Se cayó el negocio');
    expect(i.aPublico().vendidoEn).toBeUndefined();
    expect(i.aAdmin(false).historial).toHaveLength(3);
  });

  it('no permite cambiar al mismo estado', () => {
    const i = Inmueble.crear('101', input(), t0);
    expect(() => i.cambiarEstado('disponible', t1)).toThrow(ReglaDeNegocio);
  });

  it('la vista pública no expone datos internos ni claves de archivos', () => {
    const i = Inmueble.crear('101', input(), t0);
    i.agregarFoto(foto('a'), t1);
    const pub = JSON.stringify(i.aPublico());
    expect(pub).not.toContain('Jorge Ochoa');
    expect(pub).not.toContain('Cl. 38 Sur');
    expect(pub).not.toContain('Al día');
    expect(pub).not.toContain('claves');
  });

  it('quita modalidad y restricciones si el tipo cambia a uno habitacional', () => {
    const i = Inmueble.crear('101', input(), t0);
    i.actualizar(input({ tipo: 'Casa', modalidad: undefined, restricciones: undefined, ficha: { alcobas: 3 } }), t1);
    const pub = i.aPublico();
    expect(pub.modalidad).toBeUndefined();
    expect(pub.restricciones).toBeUndefined();
  });

  it('ordena fotos solo con el conjunto exacto', () => {
    const i = Inmueble.crear('101', input(), t0);
    i.agregarFoto(foto('a'), t1);
    i.agregarFoto(foto('b'), t1);
    i.ordenarFotos(['b', 'a'], t1);
    expect(i.aResumen().portada?.url).toBe('/m/b.webp');
    expect(() => i.ordenarFotos(['b'], t1)).toThrow(ReglaDeNegocio);
    expect(() => i.ordenarFotos(['b', 'b'], t1)).toThrow(ReglaDeNegocio);
    expect(() => i.quitarFoto('zzz', t1)).toThrow(NoEncontrado);
  });

  it('limita el número de fotos', () => {
    const i = Inmueble.crear('101', input(), t0);
    for (let k = 0; k < 30; k++) i.agregarFoto(foto(String(k)), t1);
    expect(() => i.agregarFoto(foto('x'), t1)).toThrow(ReglaDeNegocio);
  });
});

describe('construirCatalogo', () => {
  it('separa disponibles y vendidos, y saca vendidos del carrusel', () => {
    const a = Inmueble.crear('101', input(), t0);
    const b = Inmueble.crear('102', input(), t1);
    const c = Inmueble.crear('103', input(), t1);
    c.cambiarEstado('vendido', t1);
    const cat = construirCatalogo([a, b, c], ['103', '101', '999'], t1);
    expect(cat.disponibles.map((r) => r.id)).toEqual(['102', '101']);
    expect(cat.vendidos.map((r) => r.id)).toEqual(['103']);
    expect(cat.carrusel.map((r) => r.id)).toEqual(['101']);
  });
});
