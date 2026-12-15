import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../lib/auth/AuthContext';
import { Cargando } from '../components/comunes';
import { IcoGrid, IcoMas, IcoOjo, IcoSlides } from '../components/Iconos';

/* -------- Avisos (toast) -------- */
type Aviso = { texto: string; tipo: 'ok' | 'err' } | null;
const AvisoCtx = createContext<(texto: string, tipo?: 'ok' | 'err') => void>(() => {});
export const useAviso = () => useContext(AvisoCtx);

function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso>(null);
  const mostrar = useCallback((texto: string, tipo: 'ok' | 'err' = 'ok') => {
    setAviso({ texto, tipo });
    window.setTimeout(() => setAviso((a) => (a?.texto === texto ? null : a)), 3500);
  }, []);
  return (
    <AvisoCtx.Provider value={mostrar}>
      {children}
      {aviso && (
        <div className={`toast${aviso.tipo === 'err' ? ' err' : ''}`} role={aviso.tipo === 'err' ? 'alert' : 'status'}>
          {aviso.texto}
        </div>
      )}
    </AvisoCtx.Provider>
  );
}

export default function LayoutAdmin() {
  const { estado, sesion, cerrar } = useAuth();
  const { pathname } = useLocation();
  const qc = useQueryClient();

  if (estado === 'cargando') return <Cargando />;
  if (estado === 'anonimo') return <Navigate to="/admin/login" replace state={{ desde: pathname }} />;

  async function salir() {
    await cerrar();
    qc.removeQueries({ queryKey: ['admin'] }); // no dejar datos internos en memoria
  }

  return (
    <ProveedorAvisos>
      <div className="admin">
        <aside className="admin-side">
          <Link className="logo" to="/admin" aria-label="Panel TERRA">
            <img src="/logo-terra.svg" alt="TERRA" />
          </Link>
          <nav aria-label="Administración">
            <NavLink to="/admin" end>
              <IcoGrid />
              <span>Inventario</span>
            </NavLink>
            <NavLink to="/admin/nuevo">
              <IcoMas />
              <span>Nuevo inmueble</span>
            </NavLink>
            <NavLink to="/admin/carrusel">
              <IcoSlides />
              <span>Carrusel</span>
            </NavLink>
            <a href="/" target="_blank" rel="noopener">
              <IcoOjo />
              <span>Ver sitio</span>
            </a>
          </nav>
          <div className="who">
            <span className="avatar">{sesion?.email.charAt(0).toUpperCase()}</span>
            <div style={{ minWidth: 0, display: 'grid' }}>
              <span>{sesion?.email}</span>
              <button className="logout" onClick={() => void salir()}>
                Cerrar sesión
              </button>
            </div>
          </div>
        </aside>
        <div className="admin-main">
          <div className="admin-inner">
            <Outlet />
          </div>
        </div>
      </div>
    </ProveedorAvisos>
  );
}
