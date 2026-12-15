import { Link } from 'react-router';

export default function NoEncontrada() {
  return (
    <div className="state">
      <h1 style={{ color: 'var(--ink)' }}>No encontramos esta página</h1>
      <p>Puede que el inmueble ya no esté publicado.</p>
      <Link className="btn btn-dark" to="/propiedades">
        Ver propiedades disponibles
      </Link>
    </div>
  );
}
