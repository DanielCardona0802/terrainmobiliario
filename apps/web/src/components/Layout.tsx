import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { CONTACTO, enlaceWhatsApp } from '@terra/schemas';
import { IcoFacebook, IcoInstagram, IcoMenu, IcoTiktok, IcoWhatsApp } from './Iconos';

const MENU = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/propiedades', label: 'Propiedades disponibles' },
  { to: '/historico', label: 'Histórico de inmuebles' },
  { to: '/nosotros', label: 'Quiénes somos' },
  { to: '/ingresos-extras', label: 'Genera ingresos extras', hot: true },
];

const SALUDO = 'Hola TERRA, quiero hablar con un asesor.';

function Redes() {
  const redes = [
    { href: CONTACTO.redes.instagram, label: 'Instagram', Ico: IcoInstagram },
    { href: CONTACTO.redes.facebook, label: 'Facebook', Ico: IcoFacebook },
    { href: CONTACTO.redes.tiktok, label: 'TikTok', Ico: IcoTiktok },
  ].filter((r) => r.href);
  return (
    <div className="socials">
      <a href={enlaceWhatsApp(SALUDO)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
        <IcoWhatsApp />
      </a>
      {redes.map(({ href, label, Ico }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
          <Ico />
        </a>
      ))}
    </div>
  );
}

export function LayoutPublico() {
  const [abierto, setAbierto] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setAbierto(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="sr-only" href="#contenido">
        Saltar al contenido
      </a>
      <header className="site-header">
        <div className="wrap">
          <Link className="logo" to="/" aria-label="TERRA, ir al inicio">
            <img src="/logo-terra.svg" alt="TERRA Ventas inmobiliarias" width="118" height="48" />
          </Link>
          <nav className={`nav${abierto ? ' open' : ''}`} id="menu" aria-label="Principal">
            {MENU.map((m) => (
              <NavLink key={m.to} to={m.to} end={m.end} className={m.hot ? 'nav-hot' : undefined}>
                {m.label}
              </NavLink>
            ))}
          </nav>
          <div className="header-cta">
            <a className="btn btn-primary" href={enlaceWhatsApp(SALUDO)} target="_blank" rel="noopener noreferrer">
              <IcoWhatsApp />
              <span className="btn-label">Habla con un asesor</span>
            </a>
          </div>
          <button className="menu-btn" aria-expanded={abierto} aria-controls="menu" aria-label="Menú" onClick={() => setAbierto((v) => !v)}>
            <IcoMenu />
          </button>
        </div>
      </header>

      <main id="contenido">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <div>
            <Link className="logo" to="/" aria-label="TERRA">
              <img src="/logo-terra.svg" alt="TERRA Ventas inmobiliarias" width="138" height="56" />
            </Link>
            <p style={{ marginTop: 14, fontSize: 14 }}>Inmuebles en venta en Medellín y el Valle de Aburrá.</p>
            <Redes />
          </div>
          <div>
            <h4>Explora</h4>
            {MENU.slice(1).map((m) => (
              <Link key={m.to} to={m.to}>
                {m.label}
              </Link>
            ))}
          </div>
          <div>
            <h4>Servicios</h4>
            <Link to="/#marca-local">Conexión marca y local</Link>
            <Link to="/propiedades?tipo=Burbuja">Burbujas comerciales</Link>
            <Link to="/ingresos-extras">Referidos</Link>
          </div>
          <div>
            <h4>Contacto</h4>
            <a href={enlaceWhatsApp(SALUDO)} target="_blank" rel="noopener noreferrer">
              WhatsApp {CONTACTO.whatsappVisible}
            </a>
            <span style={{ fontSize: 14 }}>Medellín, Antioquia</span>
          </div>
          <div className="footer-base">
            <span>© {new Date().getFullYear()} TERRA Ventas inmobiliarias</span>
            <Link to="/admin">Acceso administradores</Link>
          </div>
        </div>
      </footer>

      <a className="wa-float" href={enlaceWhatsApp(SALUDO)} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">
        <IcoWhatsApp />
      </a>
    </>
  );
}
