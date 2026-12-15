import { describe, expect, it } from 'vitest';
import { InmuebleInputSchema, formatoDeTipo, tieneModalidad, validarFicha, FORMATOS } from '../src/index.js';

const base = {
  titulo: 'Apartamento en El Poblado',
  tipo: 'Apartamento',
  ciudad: 'Medellín',
  barrio: 'Los Balsos',
  precio: 890_000_000,
  descripcion: 'Piso 14 con vista abierta al valle de Aburrá y balcón corrido.',
  pagos: ['hipotecario', 'efectivo'],
};

describe('formatos', () => {
  it('asigna cada tipo a su formato', () => {
    expect(formatoDeTipo('Burbuja')).toBe('comercial');
    expect(formatoDeTipo('Bodega')).toBe('industrial');
    expect(formatoDeTipo('Hotel')).toBe('inversion');
    expect(tieneModalidad('Lote comercial')).toBe(true);
    expect(tieneModalidad('Casa')).toBe(false);
  });

  it('rechaza campos que no son del formato y tipos equivocados', () => {
    const errores = validarFicha(FORMATOS.habitacional.secciones, { area: 'mucho', inventado: 1, balcon: true });
    expect(errores.map((e) => e.campo).sort()).toEqual(['area', 'inventado']);
  });
});

describe('InmuebleInputSchema', () => {
  it('acepta un inmueble habitacional válido', () => {
    const r = InmuebleInputSchema.safeParse({ ...base, ficha: { area: 132, alcobas: 3, balcon: true } });
    expect(r.success).toBe(true);
  });

  it('exige modalidad y restricciones en comercial', () => {
    const r = InmuebleInputSchema.safeParse({ ...base, tipo: 'Local comercial' });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path.join('.'));
    expect(paths).toContain('modalidad');
    expect(paths).toContain('restricciones');
  });

  it('exige texto cuando hay restricciones', () => {
    const r = InmuebleInputSchema.safeParse({
      ...base,
      tipo: 'Burbuja',
      modalidad: 'posicionamiento',
      restricciones: { tiene: true, texto: '' },
    });
    expect(r.success).toBe(false);
  });

  it('rechaza precio con decimales y medios de pago repetidos', () => {
    expect(InmuebleInputSchema.safeParse({ ...base, precio: 10.5 }).success).toBe(false);
    expect(InmuebleInputSchema.safeParse({ ...base, pagos: ['efectivo', 'efectivo'] }).success).toBe(false);
  });

  it('valida la documentación interna contra el formato', () => {
    const r = InmuebleInputSchema.safeParse({ ...base, interno: { documentacion: { hackeo: 'x' } } });
    expect(r.success).toBe(false);
  });
});
