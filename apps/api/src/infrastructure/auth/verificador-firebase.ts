import type { Auth } from 'firebase-admin/auth';
import { NoAutorizado } from '../../domain/errores.js';
import type { UsuarioAutenticado, VerificadorIdentidad } from '../../application/puertos.js';

/**
 * Producción: verifica el ID token de Firebase Authentication.
 * - checkRevoked: un admin desactivado o con sesión revocada pierde acceso de inmediato.
 * - exige el custom claim `admin: true`, que solo se asigna con el script de la API (nunca desde el front).
 */
export class VerificadorFirebase implements VerificadorIdentidad {
  constructor(private readonly auth: Auth) {}

  async verificarAdmin(token: string): Promise<UsuarioAutenticado> {
    let decodificado;
    try {
      decodificado = await this.auth.verifyIdToken(token, true);
    } catch {
      throw new NoAutorizado('Sesión no válida o vencida');
    }
    if (decodificado.admin !== true) throw new NoAutorizado('No tienes permisos de administrador');
    return { uid: decodificado.uid, ...(decodificado.email ? { email: decodificado.email } : {}) };
  }
}
