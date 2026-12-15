import { createHmac, timingSafeEqual } from 'node:crypto';
import { NoAutorizado } from '../../domain/errores.js';
import type { UsuarioAutenticado, VerificadorIdentidad } from '../../application/puertos.js';

const DURACION_MS = 8 * 60 * 60 * 1000;

/**
 * SOLO DESARROLLO: permite probar el panel admin sin un proyecto de Firebase.
 * La configuración impide activarlo cuando NODE_ENV=production.
 * Token = base64url(payload).base64url(HMAC-SHA256(payload, secreto)).
 */
export class VerificadorDev implements VerificadorIdentidad {
  constructor(
    private readonly secreto: string,
    private readonly email: string,
    private readonly password: string,
    private readonly ahora: () => number = Date.now,
  ) {}

  iniciarSesion(email: string, password: string): string {
    const ok = iguales(email.trim().toLowerCase(), this.email.toLowerCase()) & iguales(password, this.password);
    if (!ok) throw new NoAutorizado('Correo o contraseña incorrectos');
    const payload = Buffer.from(JSON.stringify({ sub: 'dev-admin', email: this.email, exp: this.ahora() + DURACION_MS })).toString('base64url');
    return `${payload}.${this.firmar(payload)}`;
  }

  async verificarAdmin(token: string): Promise<UsuarioAutenticado> {
    const [payload, firma] = token.split('.');
    if (!payload || !firma || !iguales(firma, this.firmar(payload))) throw new NoAutorizado('Sesión no válida');
    const datos = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sub: string; email: string; exp: number };
    if (typeof datos.exp !== 'number' || datos.exp < this.ahora()) throw new NoAutorizado('La sesión venció');
    return { uid: datos.sub, email: datos.email };
  }

  private firmar(payload: string): string {
    return createHmac('sha256', this.secreto).update(payload).digest('base64url');
  }
}

/** Comparación en tiempo constante (evita ataques de tiempo). Devuelve 1 o 0 para combinar sin cortocircuito. */
function iguales(a: string, b: string): 1 | 0 {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) {
    timingSafeEqual(ba, ba);
    return 0;
  }
  return timingSafeEqual(ba, bb) ? 1 : 0;
}
