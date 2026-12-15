import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { configurarSesion } from '../api';
import { proveedorAuth, type Sesion } from './proveedores';

interface EstadoAuth {
  estado: 'cargando' | 'anonimo' | 'autenticado';
  sesion: Sesion | null;
  iniciar(email: string, password: string): Promise<void>;
  cerrar(): Promise<void>;
}

const Contexto = createContext<EstadoAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null | undefined>(undefined);

  useEffect(() => {
    const p = proveedorAuth();
    configurarSesion(
      () => p.token(),
      () => void p.cerrar(),
    );
    return p.observar(setSesion);
  }, []);

  const valor = useMemo<EstadoAuth>(
    () => ({
      estado: sesion === undefined ? 'cargando' : sesion ? 'autenticado' : 'anonimo',
      sesion: sesion ?? null,
      async iniciar(email, password) {
        await proveedorAuth().iniciar(email, password);
      },
      async cerrar() {
        await proveedorAuth().cerrar();
      },
    }),
    [sesion],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAuth(): EstadoAuth {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
