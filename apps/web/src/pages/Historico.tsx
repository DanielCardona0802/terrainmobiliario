import { useCatalogo } from '../lib/consultas';
import { Cargando, ErrorCarga, TarjetaInmueble } from '../components/comunes';

export default function Historico() {
  const { data, isPending, error, refetch } = useCatalogo();
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <span className="eyebrow">Nuestra trayectoria</span>
          <h1>Histórico de inmuebles</h1>
          <p>Inmuebles que ya vendimos. Cada uno es una familia o una marca que encontró su lugar con TERRA.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap">
          {isPending ? (
            <Cargando />
          ) : error ? (
            <ErrorCarga error={error} reintentar={() => void refetch()} />
          ) : data.vendidos.length ? (
            <div className="grid">
              {data.vendidos.map((r) => (
                <TarjetaInmueble key={r.id} r={r} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h3>Aún no hay inmuebles vendidos</h3>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
