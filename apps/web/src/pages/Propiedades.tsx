import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { FORMATOS, FORMATO_IDS, MODALIDADES, MODALIDAD_LABEL } from '@terra/schemas';
import { useCatalogo } from '../lib/consultas';
import { RANGOS_PRECIO } from '../lib/formato';
import { Cargando, ErrorCarga, TarjetaInmueble } from '../components/comunes';

const ORDENES = {
  recientes: 'Más recientes',
  'precio-asc': 'Menor precio',
  'precio-desc': 'Mayor precio',
} as const;

export default function Propiedades() {
  const { data, isPending, error, refetch } = useCatalogo();
  const [params, setParams] = useSearchParams();
  const tipo = params.get('tipo') ?? '';
  const ciudad = params.get('ciudad') ?? '';
  const precio = params.get('precio') ?? '';
  const modalidad = params.get('modalidad') ?? '';
  const orden = (params.get('orden') ?? 'recientes') as keyof typeof ORDENES;

  const cambiar = (clave: string, valor: string) => {
    const p = new URLSearchParams(params);
    if (valor) p.set(clave, valor);
    else p.delete(clave);
    setParams(p, { replace: true });
  };

  const ciudades = useMemo(() => [...new Set(data?.disponibles.map((r) => r.ciudad))].sort(), [data]);
  const resultados = useMemo(() => {
    const rango = RANGOS_PRECIO.find((r) => r.id === precio) ?? RANGOS_PRECIO[0];
    const lista = (data?.disponibles ?? []).filter(
      (r) =>
        (!tipo || r.tipo === tipo) &&
        (!ciudad || r.ciudad === ciudad) &&
        (!modalidad || r.modalidad === modalidad) &&
        r.precio >= rango.min &&
        r.precio < rango.max,
    );
    if (orden === 'precio-asc') return [...lista].sort((a, b) => a.precio - b.precio);
    if (orden === 'precio-desc') return [...lista].sort((a, b) => b.precio - a.precio);
    return lista;
  }, [data, tipo, ciudad, precio, modalidad, orden]);

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <span className="eyebrow">Inventario</span>
          <h1>Propiedades disponibles</h1>
          <p>Inmuebles en venta y oportunidades de posicionamiento en Medellín y el Valle de Aburrá.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap listing">
          <aside className="filters" aria-label="Filtros">
            <h3>
              Filtros
              {(tipo || ciudad || precio || modalidad) && (
                <button className="linkish" onClick={() => setParams({}, { replace: true })}>
                  Limpiar
                </button>
              )}
            </h3>
            <div className="field">
              <label htmlFor="f-tipo">Tipo de inmueble</label>
              <select id="f-tipo" className="select" value={tipo} onChange={(e) => cambiar('tipo', e.target.value)}>
                <option value="">Todos</option>
                {FORMATO_IDS.map((f) => (
                  <optgroup key={f} label={FORMATOS[f].label}>
                    {FORMATOS[f].tipos.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-ciudad">Ubicación</label>
              <select id="f-ciudad" className="select" value={ciudad} onChange={(e) => cambiar('ciudad', e.target.value)}>
                <option value="">Todas</option>
                {ciudades.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-precio">Precio</label>
              <select id="f-precio" className="select" value={precio} onChange={(e) => cambiar('precio', e.target.value)}>
                {RANGOS_PRECIO.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-mod">Modalidad</label>
              <select id="f-mod" className="select" value={modalidad} onChange={(e) => cambiar('modalidad', e.target.value)}>
                <option value="">Todas</option>
                {MODALIDADES.map((m) => (
                  <option key={m} value={m}>
                    {MODALIDAD_LABEL[m]}
                  </option>
                ))}
              </select>
            </div>
          </aside>

          <div>
            {isPending ? (
              <Cargando />
            ) : error ? (
              <ErrorCarga error={error} reintentar={() => void refetch()} />
            ) : (
              <>
                <div className="results-bar">
                  <span className="muted" aria-live="polite">
                    {resultados.length} {resultados.length === 1 ? 'inmueble' : 'inmuebles'}
                  </span>
                  <label className="sr-only" htmlFor="orden">
                    Ordenar
                  </label>
                  <select id="orden" className="select" value={orden} onChange={(e) => cambiar('orden', e.target.value === 'recientes' ? '' : e.target.value)}>
                    {Object.entries(ORDENES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                {resultados.length ? (
                  <div className="grid">
                    {resultados.map((r) => (
                      <TarjetaInmueble key={r.id} r={r} />
                    ))}
                  </div>
                ) : (
                  <div className="empty">
                    <h3>No hay inmuebles con esos filtros</h3>
                    <p className="muted">Prueba con otro rango de precio o ubicación.</p>
                    <button className="btn btn-ghost btn-sm" onClick={() => setParams({}, { replace: true })}>
                      Ver todos
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
