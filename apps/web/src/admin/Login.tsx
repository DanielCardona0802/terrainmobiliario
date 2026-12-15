import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../lib/auth/AuthContext';
import { Cargando } from '../components/comunes';

export default function Login() {
  const { estado, iniciar } = useAuth();
  const navigate = useNavigate();
  const desde = (useLocation().state as { desde?: string } | null)?.desde ?? '/admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ver, setVer] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (estado === 'cargando') return <Cargando />;
  // Solo redirige a rutas internas del admin (evita redirecciones abiertas).
  if (estado === 'autenticado') return <Navigate to={desde.startsWith('/admin') ? desde : '/admin'} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await iniciar(email, password);
      navigate(desde.startsWith('/admin') ? desde : '/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión');
      setPassword('');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <div className="login-art">
        <span className="logo">
          <img src="/logo-terra.svg" alt="TERRA Ventas inmobiliarias" />
        </span>
        <blockquote>
          <p>Administra el inventario, las fotos y el carrusel del sitio desde un solo lugar.</p>
          <span>Panel de administración TERRA</span>
        </blockquote>
      </div>
      <div className="login-main">
        <div className="login-box">
          <div>
            <span className="eyebrow">Acceso administradores</span>
            <h1>Inicia sesión</h1>
          </div>
          {error && (
            <div className="alert err" role="alert">
              {error}
            </div>
          )}
          <form onSubmit={enviar} noValidate={false}>
            <div className="field">
              <label htmlFor="l-email">Correo</label>
              <input id="l-email" className="input" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="l-pass">Contraseña</label>
              <div className="pw">
                <input id="l-pass" className="input" type={ver ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setVer((v) => !v)} aria-pressed={ver}>
                  {ver ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>
            <button className="btn btn-dark btn-block" type="submit" disabled={enviando}>
              {enviando ? <span className="spinner" /> : null}
              {enviando ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
