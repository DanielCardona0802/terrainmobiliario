/**
 * Da (o quita) el rol de administrador a un usuario de Firebase Authentication.
 * Es la ÚNICA forma de crear administradores: el front no puede asignarse permisos.
 *
 * Uso (con credenciales de Google Cloud del proyecto):
 *   npx tsx src/scripts/asignar-admin.ts correo@terra.com           -> lo vuelve admin
 *   npx tsx src/scripts/asignar-admin.ts correo@terra.com --quitar  -> le quita el rol y revoca sesiones
 */
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error('Indica el correo del usuario.');
  process.exit(1);
}

const auth = getAuth(initializeApp({ credential: applicationDefault() }));
const usuario = await auth.getUserByEmail(email);
const quitar = flag === '--quitar';
await auth.setCustomUserClaims(usuario.uid, quitar ? {} : { admin: true });
if (quitar) await auth.revokeRefreshTokens(usuario.uid);
console.log(`${quitar ? 'Rol quitado a' : 'Ahora es administrador:'} ${email}`);
