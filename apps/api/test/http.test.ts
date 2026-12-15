import { beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { construirApp } from '../src/http/app.js';
import { crearCasosDeUso } from '../src/contenedor.js';
import { adaptadoresDePrueba, type AlmacenFalso, CREDENCIALES, inmuebleValido } from './ayudas.js';

const config = { NODE_ENV: 'test', LOG_LEVEL: 'silent', CORS_ORIGINS: '' } as const;

let app: FastifyInstance;
let archivos: AlmacenFalso;
let token: string;

async function login() {
  const r = await app.inject({ method: 'POST', url: '/api/auth/dev-login', payload: CREDENCIALES });
  return r.json().token as string;
}
const auth = () => ({ authorization: `Bearer ${token}` });

function multipart(nombre: string, contenido: Buffer, tipo = 'image/jpeg') {
  const limite = '----terra' + Math.random().toString(16).slice(2);
  const cuerpo = Buffer.concat([
    Buffer.from(`--${limite}\r\nContent-Disposition: form-data; name="foto"; filename="${nombre}"\r\nContent-Type: ${tipo}\r\n\r\n`),
    contenido,
    Buffer.from(`\r\n--${limite}--\r\n`),
  ]);
  return { payload: cuerpo, headers: { 'content-type': `multipart/form-data; boundary=${limite}` } };
}

beforeEach(async () => {
  const adaptadores = await adaptadoresDePrueba();
  archivos = adaptadores.archivos as AlmacenFalso;
  app = await construirApp({ config, casos: crearCasosDeUso(adaptadores), adaptadores });
  token = await login();
});

describe('seguridad', () => {
  it('rechaza el admin sin token, con token falso o alterado', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/admin/inmuebles' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: '/api/admin/inmuebles', headers: { authorization: 'Bearer abc.def' } })).statusCode).toBe(401);
    const [p, f] = token.split('.');
    const alterado = Buffer.from(Buffer.from(p!, 'base64url').toString().replace('dev-admin', 'otro')).toString('base64url');
    expect((await app.inject({ method: 'GET', url: '/api/admin/inmuebles', headers: { authorization: `Bearer ${alterado}.${f}` } })).statusCode).toBe(401);
  });

  it('rechaza credenciales incorrectas sin revelar cuál falló', async () => {
    const r = await app.inject({ method: 'POST', url: '/api/auth/dev-login', payload: { ...CREDENCIALES, password: 'mala-clave-123' } });
    expect(r.statusCode).toBe(401);
    expect(r.json().mensaje).toBe('Correo o contraseña incorrectos');
  });

  it('limita los intentos de login', async () => {
    const codigos: number[] = [];
    for (let i = 0; i < 6; i++) {
      codigos.push((await app.inject({ method: 'POST', url: '/api/auth/dev-login', payload: { email: 'x@y.z', password: 'nop' } })).statusCode);
    }
    expect(codigos).toContain(429);
  });

  it('envía cabeceras de seguridad y no cachea el admin', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/admin/inmuebles', headers: auth() });
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['content-security-policy']).toContain("default-src 'none'");
    expect(r.headers['cache-control']).toBe('no-store');
  });

  it('bloquea prototype pollution en el JSON', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/api/admin/inmuebles',
      headers: { ...auth(), 'content-type': 'application/json' },
      payload: '{"__proto__":{"admin":true}}',
    });
    expect(r.statusCode).toBe(400);
  });

  it('valida ids para evitar inyección en rutas', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/inmuebles/..%2F..%2Fetc' })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/api/inmuebles/999' })).statusCode).toBe(404);
  });
});

describe('flujo del admin y del sitio público', () => {
  it('crea, publica, vende y pasa al histórico sin exponer datos internos', async () => {
    const creado = await app.inject({ method: 'POST', url: '/api/admin/inmuebles', headers: auth(), payload: inmuebleValido() });
    expect(creado.statusCode).toBe(201);
    const { id, codigo } = creado.json();
    expect(codigo).toBe(`TER-${id}`);

    let catalogo = (await app.inject({ method: 'GET', url: '/api/catalogo' })).json();
    expect(catalogo.disponibles).toHaveLength(1);

    const publico = await app.inject({ method: 'GET', url: `/api/inmuebles/${id}` });
    expect(publico.headers['cache-control']).toContain('public');
    expect(publico.body).not.toContain('Ana María Vélez');
    expect(publico.body).not.toContain('Cra. 25');

    await app.inject({ method: 'PUT', url: '/api/admin/carrusel', headers: auth(), payload: { ids: [id] } });
    const vendido = await app.inject({ method: 'PATCH', url: `/api/admin/inmuebles/${id}/estado`, headers: auth(), payload: { estado: 'vendido' } });
    expect(vendido.json().enCarrusel).toBe(false);

    catalogo = (await app.inject({ method: 'GET', url: '/api/catalogo' })).json();
    expect(catalogo.disponibles).toHaveLength(0);
    expect(catalogo.vendidos.map((v: { id: string }) => v.id)).toEqual([id]);
    expect(catalogo.carrusel).toHaveLength(0);
  });

  it('devuelve errores de validación por campo', async () => {
    const r = await app.inject({ method: 'POST', url: '/api/admin/inmuebles', headers: auth(), payload: inmuebleValido({ tipo: 'Bodega', precio: -1 }) });
    expect(r.statusCode).toBe(400);
    const campos = r.json().detalles.map((d: { campo: string }) => d.campo);
    expect(campos).toEqual(expect.arrayContaining(['precio', 'modalidad', 'restricciones', 'ficha.alcobas']));
  });

  it('no deja poner un vendido en el carrusel', async () => {
    const { id } = (await app.inject({ method: 'POST', url: '/api/admin/inmuebles', headers: auth(), payload: inmuebleValido() })).json();
    await app.inject({ method: 'PATCH', url: `/api/admin/inmuebles/${id}/estado`, headers: auth(), payload: { estado: 'vendido' } });
    const r = await app.inject({ method: 'PUT', url: '/api/admin/carrusel', headers: auth(), payload: { ids: [id] } });
    expect(r.statusCode).toBe(409);
  });

  it('sube, ordena y elimina fotos guardando el original en privado', async () => {
    const { id } = (await app.inject({ method: 'POST', url: '/api/admin/inmuebles', headers: auth(), payload: inmuebleValido() })).json();
    const subir = () => {
      const m = multipart('a.jpg', Buffer.from('img'));
      return app.inject({ method: 'POST', url: `/api/admin/inmuebles/${id}/fotos`, payload: m.payload, headers: { ...m.headers, ...auth() } });
    };
    const r1 = await subir();
    expect(r1.statusCode).toBe(201);
    const r2 = await subir();
    const fotos = r2.json().fotos as { id: string }[];
    expect(fotos).toHaveLength(2);
    expect([...archivos.privados.keys()].every((k) => k.startsWith('originales/'))).toBe(true);

    const orden = await app.inject({ method: 'PUT', url: `/api/admin/inmuebles/${id}/fotos/orden`, headers: auth(), payload: { ids: [fotos[1]!.id, fotos[0]!.id] } });
    expect(orden.json().fotos[0].id).toBe(fotos[1]!.id);

    const del = await app.inject({ method: 'DELETE', url: `/api/admin/inmuebles/${id}/fotos/${fotos[0]!.id}`, headers: auth() });
    expect(del.json().fotos).toHaveLength(1);
    expect(archivos.publicos.size).toBe(2); // principal + miniatura de la foto restante
  });
});
