import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ESTADOS, ESTADO_LABEL, MAX_CARRUSEL, type Estado, type InmuebleAdmin } from '@terra/schemas';
import { useCambiarEstado, useCarruselAdmin, useDefinirCarrusel, useListaAdmin } from './consultasAdmin';
import { useAviso } from './LayoutAdmin';
import { Cargando, ErrorCarga } from '../components/comunes';
import { IcoEstrella, IcoMas } from '../components/Iconos';
import { fecha, precioCorto } from '../lib/formato';

export default function Inventario() {
  const { data, isPending, error, refetch } = useListaAdmin();
  const cambiarEstado = useCambiarEstado();
  const carrusel = useDefinirCarrusel();
  const ordenCarrusel = useCarruselAdmin();
  const avisar = useAviso();
  const [buscar, setBuscar] = useState('');
  const [filtro, setFiltro] = useState<Estado | ''>('');
  const [confirmar, setConfirmar] = useState<{ i: InmuebleAdmin; estado: Estado } | null>(null);

  const lista = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (data ?? []).filter(
      (i) => (!filtro || i.estado === filtro) && (!q || `${i.codigo} ${i.titulo} ${i.barrio} ${i.ciudad} ${i.tipo}`.toLowerCase().includes(q)),
    );
  }, [data, buscar, filtro]);

  if (isPending) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={() => void refetch()} />;

  const total = (e: Estado) => data.filter((i) => i.estado === e).length;
  const enCarrusel = ordenCarrusel.data?.ids ?? data.filter((i) => i.enCarrusel).map((i) => i.id);

  function aplicarEstado(i: InmuebleAdmin, estado: Estado) {
    cambiarEstado.mutate(
      { id: i.id, estado },
      {
        onSuccess: () => avisar(estado === 'vendido' ? `${i.codigo} pasó al histórico` : `${i.codigo}: ${ESTADO_LABEL[estado]}`),
        onError: (e) => avisar(e.message, 'err'),
      },
    );
  }

  function alternarCarrusel(i: InmuebleAdmin) {
    const ids = i.enCarrusel ? enCarrusel.filter((x) => x !== i.id) : [...enCarrusel, i.id];
    carrusel.mutate(ids, {
      onSuccess: () => avisar(i.enCarrusel ? 'Quitado del carrusel' : 'Agregado al carrusel'),
      onError: (e) => avisar(e.message, 'err'),
    });
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <span className="eyebrow">Panel</span>
          <h1>Inventario</h1>
        </div>
        <Link className="btn btn-primary" to="/admin/nuevo">
          <IcoMas />
          Nuevo inmueble
        </Link>
      </div>

      <div className="kpis">
        <div className="kpi">
          <b>{data.length}</b>
          <span>Total</span>
        </div>
        <div className="kpi">
          <b>{total('disponible')}</b>
          <span>
            <i style={{ background: 'var(--ok)' }} />
            Disponibles
          </span>
        </div>
        <div className="kpi">
          <b>{total('oferta')}</b>
          <span>
            <i style={{ background: 'var(--offer)' }} />
            En oferta
          </span>
        </div>
        <div className="kpi">
          <b>{total('vendido')}</b>
          <span>
            <i style={{ background: 'var(--sold)' }} />
            Vendidos
          </span>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Inmuebles</h2>
          <div className="toolbar">
            <label className="sr-only" htmlFor="buscar">
              Buscar
            </label>
            <input id="buscar" className="input" placeholder="Buscar por código, barrio…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
            <select className="select" style={{ width: 'auto' }} value={filtro} onChange={(e) => setFiltro(e.target.value as Estado | '')} aria-label="Filtrar por estado">
              <option value="">Todos los estados</option>
              {ESTADOS.map((e) => (
                <option key={e} value={e}>
                  {ESTADO_LABEL[e]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Inmueble</th>
                <th>Tipo</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Carrusel</th>
                <th>Publicado</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.map((i) => {
                const vendido = i.estado === 'vendido';
                const lleno = !i.enCarrusel && enCarrusel.length >= MAX_CARRUSEL;
                return (
                  <tr key={i.id} className={vendido ? 'row-sold' : undefined}>
                    <td>
                      <div className="prop-cell">
                        {i.fotos[0] ? <img src={i.fotos[0].thumbUrl} alt="" /> : <span className="ph" />}
                        <div>
                          <b>{i.titulo}</b>
                          <small>
                            {i.codigo} · {i.barrio}, {i.ciudad}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{i.tipo}</td>
                    <td className="num">{precioCorto(i.precio)}</td>
                    <td>
                      <select
                        className={`status-select ${i.estado}`}
                        value={i.estado}
                        aria-label={`Estado de ${i.codigo}`}
                        disabled={cambiarEstado.isPending}
                        onChange={(e) => {
                          const estado = e.target.value as Estado;
                          if (estado === 'vendido' || vendido) setConfirmar({ i, estado });
                          else aplicarEstado(i, estado);
                        }}
                      >
                        {ESTADOS.map((e) => (
                          <option key={e} value={e}>
                            {ESTADO_LABEL[e]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        className="star"
                        aria-pressed={i.enCarrusel}
                        disabled={vendido || lleno || carrusel.isPending}
                        title={vendido ? 'Los vendidos no van en el carrusel' : lleno ? `Máximo ${MAX_CARRUSEL}` : 'Carrusel principal'}
                        aria-label={`${i.enCarrusel ? 'Quitar del' : 'Agregar al'} carrusel ${i.codigo}`}
                        onClick={() => alternarCarrusel(i)}
                      >
                        <IcoEstrella />
                      </button>
                    </td>
                    <td className="muted">{fecha(i.publicadoEn)}</td>
                    <td>
                      <div className="row-actions">
                        <Link className="btn btn-ghost btn-sm" to={`/admin/inmuebles/${i.id}`}>
                          Editar
                        </Link>
                        <a className="btn btn-ghost btn-sm" href={`/inmuebles/${i.id}`} target="_blank" rel="noopener">
                          Ver
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!lista.length && (
                <tr>
                  <td colSpan={7} className="muted" style={{ textAlign: 'center', padding: 32 }}>
                    No hay inmuebles con ese filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {confirmar && (
        <div className="modal-bg" role="presentation" onClick={() => setConfirmar(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="m-t" onClick={(e) => e.stopPropagation()}>
            <h3 id="m-t">{confirmar.estado === 'vendido' ? '¿Marcar como vendido?' : '¿Volver a publicar?'}</h3>
            <p>
              {confirmar.estado === 'vendido'
                ? `${confirmar.i.codigo} saldrá de Propiedades disponibles y del carrusel, y pasará al Histórico.`
                : `${confirmar.i.codigo} saldrá del Histórico y volverá a Propiedades disponibles.`}
            </p>
            <div className="acts">
              <button className="btn btn-ghost" onClick={() => setConfirmar(null)}>
                Cancelar
              </button>
              <button
                className="btn btn-dark"
                autoFocus
                onClick={() => {
                  aplicarEstado(confirmar.i, confirmar.estado);
                  setConfirmar(null);
                }}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
