import { useMemo, useState } from 'react';
import { MAX_CARRUSEL } from '@terra/schemas';
import { useCarruselAdmin, useDefinirCarrusel, useListaAdmin } from './consultasAdmin';
import { useAviso } from './LayoutAdmin';
import { Cargando, ErrorCarga } from '../components/comunes';
import { IcoAbajo, IcoArriba, IcoX } from '../components/Iconos';
import { precioCorto } from '../lib/formato';

export default function Carrusel() {
  const { data, isPending, error, refetch } = useListaAdmin();
  const carrusel = useCarruselAdmin();
  const definir = useDefinirCarrusel();
  const avisar = useAviso();
  const [agregar, setAgregar] = useState('');

  // Mientras se guarda, mostramos el orden nuevo (optimista); si falla, volvemos al del servidor.
  const [orden, setOrden] = useState<string[] | null>(null);
  const ids = orden ?? carrusel.data?.ids ?? [];
  const porId = useMemo(() => new Map(data?.map((i) => [i.id, i])), [data]);
  const candidatos = data?.filter((i) => i.estado !== 'vendido' && !ids.includes(i.id)) ?? [];

  if (isPending || carrusel.isPending) return <Cargando />;
  if (error || carrusel.error) return <ErrorCarga error={error ?? carrusel.error} reintentar={() => void Promise.all([refetch(), carrusel.refetch()])} />;

  function guardar(nuevos: string[]) {
    setOrden(nuevos);
    definir.mutate(nuevos, {
      onSuccess: () => {
        setOrden(null);
        avisar('Carrusel actualizado');
      },
      onError: (e) => {
        setOrden(null);
        avisar(e.message, 'err');
      },
    });
  }

  const mover = (i: number, d: number) => {
    const n = [...ids];
    [n[i], n[i + d]] = [n[i + d]!, n[i]!];
    guardar(n);
  };

  return (
    <>
      <div className="admin-top">
        <div>
          <span className="eyebrow">Inicio del sitio</span>
          <h1>Carrusel principal</h1>
        </div>
      </div>
      <div className="panel">
        <div className="panel-head">
          <h2>
            Inmuebles destacados ({ids.length}/{MAX_CARRUSEL})
          </h2>
          <div className="toolbar">
            <select className="select" style={{ width: 'auto', maxWidth: 320 }} value={agregar} onChange={(e) => setAgregar(e.target.value)} aria-label="Inmueble para agregar" disabled={ids.length >= MAX_CARRUSEL}>
              <option value="">Elegir inmueble…</option>
              {candidatos.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.codigo} · {i.titulo}
                </option>
              ))}
            </select>
            <button
              className="btn btn-dark btn-sm"
              disabled={!agregar || ids.length >= MAX_CARRUSEL || definir.isPending}
              onClick={() => {
                guardar([...ids, agregar]);
                setAgregar('');
              }}
            >
              Agregar
            </button>
          </div>
        </div>
        <div className="slots">
          {ids.length === 0 && <div className="slot-empty">No hay inmuebles en el carrusel. El inicio mostrará un encabezado sin fotos.</div>}
          {ids.map((id, i) => {
            const p = porId.get(id);
            if (!p) return null;
            return (
              <div key={id} className="slot">
                <span className="n">{i + 1}</span>
                {p.fotos[0] ? <img src={p.fotos[0].thumbUrl} alt="" /> : <span className="ph" />}
                <div style={{ minWidth: 0 }}>
                  <b>{p.titulo}</b>
                  <small>
                    {p.codigo} · {p.barrio}, {p.ciudad} · {precioCorto(p.precio)}
                  </small>
                  {!p.fotos.length && <small style={{ display: 'block', color: 'var(--offer)' }}>Sin fotos: agrega al menos una para que se vea bien.</small>}
                </div>
                <div className="row-actions">
                  <button className="icon-btn" aria-label="Subir" disabled={i === 0 || definir.isPending} onClick={() => mover(i, -1)}>
                    <IcoArriba />
                  </button>
                  <button className="icon-btn" aria-label="Bajar" disabled={i === ids.length - 1 || definir.isPending} onClick={() => mover(i, 1)}>
                    <IcoAbajo />
                  </button>
                  <button className="icon-btn" aria-label="Quitar" disabled={definir.isPending} onClick={() => guardar(ids.filter((x) => x !== id))}>
                    <IcoX />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
