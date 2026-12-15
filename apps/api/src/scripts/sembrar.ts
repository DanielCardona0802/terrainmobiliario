/**
 * Carga inmuebles de ejemplo (los del mockup) para desarrollo local.
 * Uso: npm run seed -w @terra/api   (solo funciona con PERSISTENCIA=memoria)
 */
import sharp from 'sharp';
import type { InmuebleInputForm } from '@terra/schemas';
import { cargarConfig } from '../config.js';
import { crearAdaptadores, crearCasosDeUso } from '../contenedor.js';

const config = cargarConfig();
if (config.PERSISTENCIA !== 'memoria' || config.NODE_ENV === 'production') {
  console.error('La semilla solo se ejecuta en desarrollo con PERSISTENCIA=memoria.');
  process.exit(1);
}

const adaptadores = await crearAdaptadores(config);
const casos = crearCasosDeUso(adaptadores);
if ((await adaptadores.inmuebles.listar()).length > 0) {
  console.error('Ya hay inmuebles cargados. Borra la carpeta .data para volver a sembrar.');
  process.exit(1);
}

type Semilla = InmuebleInputForm & { estado?: 'oferta' | 'vendido'; colores: [string, string] };

const SEMILLAS: Semilla[] = [
  {
    titulo: 'Casa familiar en Envigado', tipo: 'Casa', ciudad: 'Envigado', barrio: 'La Magnolia', precio: 780e6, estado: 'vendido',
    descripcion: 'Casa de dos niveles con patio, terraza y cuarto útil, en calle cerrada.', pagos: ['hipotecario', 'efectivo'],
    ficha: { area: 180, areaConst: 180, alcobas: 4, banos: 3, parqueadero: '2 privados', estrato: 5, patio: true, terraza: true }, colores: ['#7a5c3e', '#c9a27a'],
  },
  {
    titulo: 'Bodega con muelle de carga', tipo: 'Bodega', ciudad: 'Itagüí', barrio: 'Zona Industrial', precio: 1580e6,
    descripcion: 'Bodega con altura libre de 9 m, muelle de carga para tractomula, oficinas en mezanine y patio de maniobras.',
    pagos: ['hipotecario', 'efectivo'], modalidad: 'venta',
    restricciones: { tiene: true, texto: 'Solo industria ligera y mediana\nNo se permite almacenamiento de químicos peligrosos' },
    ficha: { tipoIndustria: 'Mediana', bodegaTipo: 'Cerrada', area: 620, frente: 18, alto: 9, muelle: true, zonaManiobras: true, agua: true, energia: true },
    colores: ['#4d5a63', '#a7b4bc'],
  },
  {
    titulo: 'Oficina corporativa en Ciudad del Río', tipo: 'Oficina', ciudad: 'Medellín', barrio: 'Ciudad del Río', precio: 735e6, estado: 'oferta',
    descripcion: 'Oficina en piso 9 con planta libre, dos baños y cocineta. Edificio con recepción y planta eléctrica.',
    pagos: ['hipotecario', 'efectivo', 'permuta'], modalidad: 'venta', restricciones: { tiene: false, texto: '' },
    ficha: { area: 104, alto: 2.8, piso: 'Porcelanato', bano: 2, cocina: true, redIncendios: true, adminFee: 610000, zona: 'Urbano' },
    colores: ['#2f4858', '#86bbd8'],
  },
  {
    titulo: 'Casa campestre en La Ceja', tipo: 'Casa', ciudad: 'La Ceja', barrio: 'Vereda San Miguel', precio: 1250e6, estado: 'oferta',
    descripcion: 'Casa de un nivel en condominio cerrado, con 1.800 m² de lote, jardín y chimenea en la sala.',
    pagos: ['hipotecario', 'efectivo', 'permuta'], pagoNota: 'Recibe apartamento en Medellín como parte de pago.',
    ficha: { area: 1800, areaConst: 310, alcobas: 4, banos: 4, cocina: 'Integral', estrato: 5, terraza: true, vigilancia24: true },
    interno: { propietario: 'Familia Restrepo Gil', direccion: 'Condominio Los Arrayanes, casa 7', documentacion: { escrituras: 'Al día' } },
    colores: ['#3f6b3a', '#b5cf8f'],
  },
  {
    titulo: 'Apartamento con vista en El Poblado', tipo: 'Apartamento', ciudad: 'Medellín', barrio: 'El Poblado · Los Balsos', precio: 890e6,
    descripcion: 'Piso 14 con vista abierta al valle de Aburrá. Sala comedor con ventanal de piso a techo, balcón corrido y cocina abierta con isla.',
    pagos: ['hipotecario', 'efectivo'],
    ficha: { area: 132, alcobas: 3, banos: 3, cocina: 'Integral abierta', piso: 14, parqueadero: '2 privados', estrato: 6, balcon: true, piscina: true, gym: true },
    interno: { propietario: 'Ana María Vélez', direccion: 'Cra. 25 # 9 Sur-120, apto 1402', documentacion: { ctl: 'Hipoteca con Bancolombia' } },
    colores: ['#24361a', '#e8964a'],
  },
  {
    titulo: 'Burbuja en pasillo principal de centro comercial', tipo: 'Burbuja', ciudad: 'Sabaneta', barrio: 'Zona sur · Centro comercial', precio: 95e6,
    descripcion: 'Burbuja de 9 m² frente a la plazoleta de comidas, en el pasillo de mayor flujo. El valor corresponde al posicionamiento.',
    pagos: ['efectivo'], modalidad: 'posicionamiento',
    restricciones: { tiene: true, texto: 'Solo venta de accesorios, tecnología o bebidas sin preparación\nNo se permite cocina ni uso de gas' },
    ficha: { area: 9, frente: 3, fondo: 3, alto: 2.4, vidriera: true, centroComercial: true, adminFee: 380000, zona: 'Local', canon: 2800000 },
    colores: ['#8a4f7d', '#f2b5d4'],
  },
];

for (const { estado, colores, ...input } of SEMILLAS) {
  const creado = await casos.crear.ejecutar(input);
  for (let i = 0; i < 3; i++) await casos.subirFoto.ejecutar(creado.id, await fotoDeEjemplo(colores, i));
  if (estado) await casos.cambiarEstado.ejecutar(creado.id, { estado });
  console.log(`✓ ${creado.codigo} ${creado.titulo}`);
}
const ids = (await adaptadores.inmuebles.listar()).filter((i) => !i.vendido).map((i) => i.id).slice(-3).reverse();
await casos.definirCarrusel.ejecutar({ ids });
console.log(`Carrusel: ${ids.map((i) => `TER-${i}`).join(', ')}`);

/** Imagen de relleno (degradado con siluetas) para ver la marca de agua sin fotos reales. */
async function fotoDeEjemplo([a, b]: [string, string], variante: number): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1067">
    <defs><linearGradient id="g" x1="0" y1="0" x2="${variante % 2}" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs>
    <rect width="1600" height="1067" fill="url(#g)"/>
    <g fill="${a}" opacity=".55">
      <rect x="${180 + variante * 90}" y="420" width="360" height="647"/><rect x="${620 - variante * 40}" y="300" width="300" height="767"/>
      <rect x="${1000 + variante * 30}" y="520" width="420" height="547"/>
    </g>
    <g fill="#fff" opacity=".18">${Array.from({ length: 24 }, (_, k) => `<rect x="${220 + (k % 4) * 70 + variante * 90}" y="${470 + Math.floor(k / 4) * 90}" width="40" height="55"/>`).join('')}</g>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer();
}
