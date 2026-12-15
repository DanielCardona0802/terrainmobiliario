import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { FORMATOS, MODALIDAD_LABEL, PAGO_LABEL, type Foto, type InmueblePublico, type Seccion } from '@terra/schemas';
import { useInmueble } from '../lib/consultas';
import { ErrorDeApi } from '../lib/api';
import { fecha, formatoPrecio, numero } from '../lib/formato';
import { BotonWhatsApp, Cargando, ErrorCarga, EstadoPill, SinFoto, mensajeWhatsApp } from '../components/comunes';
import { IcoCheck, IcoDer, IcoIzq, IcoUbicacion } from '../components/Iconos';
import NoEncontrada from './NoEncontrada';

function Galeria({ fotos, titulo }: { fotos: Foto[]; titulo: string }) {
  const [i, setI] = useState(0);
  const n = fotos.length;
  if (n === 0) {
    return (
      <div className="gallery-main">
        <SinFoto />
      </div>
    );
  }
  const actual = fotos[Math.min(i, n - 1)]!;
  return (
    <div>
      <div className="gallery-main" aria-roledescription="galería" aria-label={`Fotos de ${titulo}`}>
        <img src={actual.url} alt={`${titulo}, foto ${i + 1} de ${n}`} width={actual.ancho} height={actual.alto} />
        {n > 1 && (
          <>
            <button className="icon-btn prev" aria-label="Foto anterior" onClick={() => setI((v) => (v - 1 + n) % n)}>
              <IcoIzq />
            </button>
            <button className="icon-btn next" aria-label="Foto siguiente" onClick={() => setI((v) => (v + 1) % n)}>
              <IcoDer />
            </button>
          </>
        )}
        <span className="gallery-count num">
          {i + 1} / {n}
        </span>
      </div>
      {n > 1 && (
        <div className="thumbs">
          {fotos.map((f, k) => (
            <button key={f.id} aria-label={`Ver foto ${k + 1}`} aria-current={k === i} onClick={() => setI(k)}>
              <img src={f.thumbUrl} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SeccionFicha({ sec, ficha }: { sec: Seccion; ficha: InmueblePublico['ficha'] }) {
  const campos = sec.campos.filter((c) => ficha[c.key] !== undefined && ficha[c.key] !== '');
  const casillas = sec.casillas.filter((c) => ficha[c.key] === true);
  if (!campos.length && !casillas.length) return null;
  return (
    <div className="ficha-sec">
      <h3>{sec.titulo}</h3>
      {campos.length > 0 && (
        <dl className="kv">
          {campos.map((c) => {
            const v = ficha[c.key]!;
            const txt = c.tipo === 'money' ? formatoPrecio(Number(v)) : typeof v === 'number' ? `${numero(v)}${c.unidad ? ` ${c.unidad}` : ''}` : String(v);
            return (
              <div key={c.key}>
                <dt>{c.label}</dt>
                <dd>{txt}</dd>
              </div>
            );
          })}
        </dl>
      )}
      {casillas.length > 0 && (
        <ul className="feats">
          {casillas.map((c) => (
            <li key={c.key}>
              <IcoCheck />
              {c.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Inmueble() {
  const { id = '' } = useParams();
  const { data: p, isPending, error, refetch } = useInmueble(id);

  if (isPending) return <Cargando />;
  if (error instanceof ErrorDeApi && (error.status === 404 || error.status === 400)) return <NoEncontrada />;
  if (error) return <ErrorCarga error={error} reintentar={() => void refetch()} />;

  const formato = FORMATOS[p.formato];
  const vendido = p.estado === 'vendido';
  const etiquetaPrecio = vendido ? 'Vendido' : p.modalidad === 'posicionamiento' ? 'Valor del posicionamiento' : 'Precio de venta';

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <nav className="crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link>/<Link to={vendido ? '/historico' : '/propiedades'}>{vendido ? 'Histórico' : 'Propiedades'}</Link>/
        <span>{p.codigo}</span>
      </nav>

      <div className="detail">
        <div>
          <Galeria fotos={p.fotos} titulo={p.titulo} />

          <div className="prose">
            <h2>Descripción</h2>
            <p>{p.descripcion}</p>
          </div>

          <div className="ficha">
            <div className="ficha-head">
              <h2>Ficha técnica</h2>
              <span className="tag">{formato.label}</span>
            </div>
            {formato.secciones.map((sec) => (
              <SeccionFicha key={sec.titulo} sec={sec} ficha={p.ficha} />
            ))}
          </div>
        </div>

        <aside className="aside-card">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <EstadoPill estado={p.estado} />
            <span className="card-type">{p.tipo}</span>
            {p.modalidad && <span className="tag">{MODALIDAD_LABEL[p.modalidad]}</span>}
          </div>
          <h1>{p.titulo}</h1>
          <span className="card-loc">
            <IcoUbicacion />
            {p.barrio}, {p.ciudad}
          </span>
          <div className="price num">
            <small>{etiquetaPrecio}</small>
            {formatoPrecio(p.precio)}
          </div>
          {vendido && p.vendidoEn && <p className="muted">Vendido el {fecha(p.vendidoEn)}</p>}

          {!vendido && (
            <>
              <div style={{ display: 'grid', gap: 8 }}>
                <span className="block-label">Medios de pago</span>
                <div className="pay-list">
                  {p.pagos.map((m) => (
                    <span key={m} className="pay">
                      <IcoCheck />
                      {PAGO_LABEL[m]}
                    </span>
                  ))}
                </div>
                {p.pagoNota && <p className="muted" style={{ fontSize: 13.5 }}>{p.pagoNota}</p>}
              </div>

              {p.restricciones && (
                <div className={`restr ${p.restricciones.tiene ? 'has' : 'none'}`}>
                  <b>{p.restricciones.tiene ? 'Con restricciones de uso' : 'Sin restricciones de uso'}</b>
                  {p.restricciones.tiene && (
                    <ul>
                      {p.restricciones.texto.split('\n').filter(Boolean).map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <BotonWhatsApp className="btn btn-wa btn-block" texto="Quiero más información" mensaje={mensajeWhatsApp(p)} />
            </>
          )}
          <div className="advisor">
            <span className="avatar">T</span>
            <div>
              <b style={{ fontWeight: 500 }}>Asesor TERRA</b>
              <p className="muted" style={{ fontSize: 13 }}>Respondemos por WhatsApp</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
