import { api } from '../api';

export interface Sesion {
  email: string;
}

/** Puerto de autenticación del front: el resto de la app no sabe si es Firebase o el modo local. */
export interface ProveedorAuth {
  iniciar(email: string, password: string): Promise<Sesion>;
  cerrar(): Promise<void>;
  token(): Promise<string | null>;
  /** Notifica la sesión actual (null si no hay) al iniciar y en cada cambio. */
  observar(cb: (s: Sesion | null) => void): () => void;
}

/* ---------------- Modo desarrollo: token firmado por la API local ---------------- */
const CLAVE = 'terra-dev-session';

function crearProveedorDev(): ProveedorAuth {
  const oyentes = new Set<(s: Sesion | null) => void>();
  const leer = (): { token: string; email: string; exp: number } | null => {
    try {
      const v = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as { token: string; email: string; exp: number } | null;
      return v && v.exp > Date.now() ? v : null;
    } catch {
      return null;
    }
  };
  const emitir = () => {
    const v = leer();
    oyentes.forEach((cb) => cb(v ? { email: v.email } : null));
  };
  return {
    async iniciar(email, password) {
      const { token } = await api.devLogin(email, password);
      const payload = JSON.parse(atob(token.split('.')[0]!.replace(/-/g, '+').replace(/_/g, '/'))) as { email: string; exp: number };
      // sessionStorage: la sesión termina al cerrar la pestaña.
      sessionStorage.setItem(CLAVE, JSON.stringify({ token, email: payload.email, exp: payload.exp }));
      emitir();
      return { email: payload.email };
    },
    async cerrar() {
      sessionStorage.removeItem(CLAVE);
      emitir();
    },
    async token() {
      return leer()?.token ?? null;
    },
    observar(cb) {
      oyentes.add(cb);
      queueMicrotask(() => {
        const v = leer();
        cb(v ? { email: v.email } : null);
      });
      return () => oyentes.delete(cb);
    },
  };
}

/* ---------------- Producción: Firebase Authentication (carga diferida) ---------------- */
function crearProveedorFirebase(): ProveedorAuth {
  const cargar = (async () => {
    const { initializeApp } = await import('firebase/app');
    const fa = await import('firebase/auth');
    const app = initializeApp({
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    });
    const auth = fa.getAuth(app);
    await fa.setPersistence(auth, fa.browserSessionPersistence);
    return { auth, fa };
  })();

  return {
    async iniciar(email, password) {
      const { auth, fa } = await cargar;
      const cred = await fa.signInWithEmailAndPassword(auth, email, password).catch(() => {
        throw new Error('Correo o contraseña incorrectos');
      });
      const { claims } = await cred.user.getIdTokenResult();
      if (claims.admin !== true) {
        await fa.signOut(auth);
        throw new Error('Esta cuenta no tiene permisos de administrador');
      }
      return { email: cred.user.email ?? email };
    },
    async cerrar() {
      const { auth, fa } = await cargar;
      await fa.signOut(auth);
    },
    async token() {
      const { auth } = await cargar;
      return (await auth.currentUser?.getIdToken()) ?? null;
    },
    observar(cb) {
      let cancelar = () => {};
      let activo = true;
      void cargar.then(({ auth, fa }) => {
        if (!activo) return;
        cancelar = fa.onIdTokenChanged(auth, async (u) => {
          if (!u) return cb(null);
          const { claims } = await u.getIdTokenResult();
          cb(claims.admin === true ? { email: u.email ?? '' } : null);
        });
      });
      return () => {
        activo = false;
        cancelar();
      };
    },
  };
}

let proveedor: ProveedorAuth | undefined;
export function proveedorAuth(): ProveedorAuth {
  proveedor ??= import.meta.env.VITE_AUTH_MODE === 'firebase' ? crearProveedorFirebase() : crearProveedorDev();
  return proveedor;
}
