import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ProcesadorFotosSharp } from '../src/infrastructure/fotos/procesador-sharp.js';
import { DatosInvalidos } from '../src/domain/errores.js';

const logo = fileURLToPath(new URL('../assets/marca-agua.svg', import.meta.url));

async function jpegConGps(ancho: number, alto: number) {
  return sharp({ create: { width: ancho, height: alto, channels: 3, background: '#24361a' } })
    .jpeg()
    .withExif({ IFD0: { Make: 'CamaraSecreta' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '6/1 15/1 0/1' } })
    .toBuffer();
}

describe('ProcesadorFotosSharp', () => {
  it('redimensiona, pone marca de agua y elimina metadatos (GPS)', async () => {
    const p = await ProcesadorFotosSharp.crear(logo);
    const entrada = await jpegConGps(3000, 2000);
    expect((await sharp(entrada).metadata()).exif).toBeDefined();

    const { principal, miniatura, original } = await p.procesar(entrada);
    expect([principal.ancho, principal.alto]).toEqual([2000, 1333]);
    expect(miniatura.ancho).toBe(640);
    for (const img of [principal, miniatura, original]) {
      const meta = await sharp(img.contenido).metadata();
      expect(meta.exif).toBeUndefined();
    }

    // La marca de agua aclara el centro de una foto oscura y deja las esquinas iguales.
    const { data, info } = await sharp(principal.contenido).raw().toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) => data[(y * info.width + x) * info.channels]!;
    expect(pixel(5, 5)).toBeLessThan(60);
    const centro = Array.from({ length: 200 }, (_, k) => pixel(Math.round(info.width * 0.3) + k * 4, Math.round(info.height * 0.42)));
    expect(Math.max(...centro)).toBeGreaterThan(100);
  });

  it('rechaza archivos que no son imágenes aunque digan serlo', async () => {
    const p = await ProcesadorFotosSharp.crear(logo);
    await expect(p.procesar(Buffer.from('<?php echo 1; ?>'))).rejects.toBeInstanceOf(DatosInvalidos);
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } }).gif().toBuffer();
    await expect(p.procesar(gif)).rejects.toThrow('Formato no permitido');
  });
});
