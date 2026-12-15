import { readFile } from 'node:fs/promises';
import sharp, { type Sharp } from 'sharp';
import { DatosInvalidos } from '../../domain/errores.js';
import type { ImagenProcesada, ProcesadorFotos } from '../../application/puertos.js';

const FORMATOS_PERMITIDOS = new Set(['jpeg', 'png', 'webp']);
const MAX_PIXELES_ENTRADA = 60_000_000; // ~60 MP: protege contra "bombas" de descompresión
const ANCHO_PRINCIPAL = 2000;
const ANCHO_MINIATURA = 640;
const OPACIDAD_MARCA = 0.42;
const PROPORCION_MARCA = 0.42; // ancho de la marca respecto al de la foto

/**
 * Procesa fotos con sharp:
 * 1. Verifica el formato real leyendo el archivo (no se confía en la extensión ni en el Content-Type).
 * 2. Corrige la orientación y elimina TODOS los metadatos (EXIF con GPS, cámara, etc.).
 * 3. Pone la marca de agua de TERRA centrada en la foto principal y en la miniatura.
 */
export class ProcesadorFotosSharp implements ProcesadorFotos {
  private constructor(private readonly marcaSvg: Buffer) {}

  static async crear(rutaLogoSvg: string): Promise<ProcesadorFotosSharp> {
    const svg = await readFile(rutaLogoSvg, 'utf8');
    // Aplica la opacidad al grupo principal del logo.
    const conOpacidad = svg.replace('</defs>\n<g>', `</defs>\n<g opacity="${OPACIDAD_MARCA}">`);
    if (conOpacidad === svg) throw new Error('El SVG de la marca de agua no tiene la estructura esperada');
    return new ProcesadorFotosSharp(Buffer.from(conOpacidad));
  }

  async procesar(contenido: Buffer) {
    const meta = await sharp(contenido, { limitInputPixels: MAX_PIXELES_ENTRADA, failOn: 'error' })
      .metadata()
      .catch(() => {
        throw new DatosInvalidos('El archivo no es una imagen válida');
      });
    if (!meta.format || !FORMATOS_PERMITIDOS.has(meta.format)) {
      throw new DatosInvalidos('Formato no permitido. Sube fotos JPG, PNG o WebP');
    }

    // Original saneado: orientado y sin metadatos, en calidad alta (para reprocesar a futuro).
    const original = await this.codificar(sharp(contenido, { limitInputPixels: MAX_PIXELES_ENTRADA }).rotate(), 92, 'jpeg');
    const principal = await this.conMarca(contenido, ANCHO_PRINCIPAL, 82);
    const miniatura = await this.conMarca(contenido, ANCHO_MINIATURA, 74);
    return { principal, miniatura, original };
  }

  private async conMarca(contenido: Buffer, anchoMax: number, calidad: number): Promise<ImagenProcesada> {
    const base = await sharp(contenido, { limitInputPixels: MAX_PIXELES_ENTRADA })
      .rotate()
      .resize({ width: anchoMax, height: anchoMax, fit: 'inside', withoutEnlargement: true })
      .toBuffer({ resolveWithObject: true });
    const { width } = base.info;

    const anchoMarca = Math.max(120, Math.round(width * PROPORCION_MARCA));
    const marca = await sharp(this.marcaSvg, { density: 300 }).resize({ width: Math.min(anchoMarca, width) }).png().toBuffer();

    const resultado = sharp(base.data).composite([{ input: marca, gravity: 'centre' }]);
    return this.codificar(resultado, calidad, 'webp');
  }

  private async codificar(img: Sharp, calidad: number, formato: 'webp' | 'jpeg'): Promise<ImagenProcesada> {
    // sharp no copia metadatos a la salida salvo que se pida con withMetadata(): aquí no se pide.
    const { data, info } = await (formato === 'webp' ? img.webp({ quality: calidad }) : img.jpeg({ quality: calidad, mozjpeg: true })).toBuffer({
      resolveWithObject: true,
    });
    return {
      contenido: data,
      tipoContenido: formato === 'webp' ? 'image/webp' : 'image/jpeg',
      extension: formato === 'webp' ? 'webp' : 'jpg',
      ancho: info.width,
      alto: info.height,
    };
  }
}
