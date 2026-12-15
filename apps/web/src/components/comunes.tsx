import { ESTADO_LABEL, MODALIDAD_LABEL, codigoDe, enlaceWhatsApp, type Estado, type ResumenInmueble } from '@terra/schemas';
import { Link } from 'react-router';
import { precioCorto } from '../lib/formato';
import { IcoArea, IcoBano, IcoCama, IcoUbicacion, IcoWhatsApp } from './Iconos';
import { ErrorDeApi } from '../lib/api';

export function EstadoPill({ estado }: { estado: Estado }) {
  return <span className={`pill ${estado}`}>{ESTADO_LABEL[estado]}</span>;
}

export function SinFoto() {
  return (
    <div className="no-photo">
      <img src="/logo-terra.svg" alt="" />
    </div>
  );
}

export function mensajeWhatsApp(r: Pick<ResumenInmueble, 'id' | 'titulo'>) {
  return `Hola TERRA, me interesa el inmueble ${codigoDe(r.id)} · ${r.titulo}. ¿Me pueden dar más información?`;
}

export function BotonWhatsApp({ mensaje, texto = 'WhatsApp', className = 'btn btn-wa btn-sm' }: { mensaje: string; texto?: string; className?: string }) {
  return (
    <a className={className} href={enlaceWhatsApp(mensaje)} target="_blank" rel="noopener noreferrer">
      <IcoWhatsApp />
      {texto}
    </a>
  );
}

export function TarjetaInmueble({ r }: { r: ResumenInmueble }) {
  const vendido = r.estado === 'vendido';
  return (
    <article className={`card${vendido ? ' is-sold' : ''}`}>
      <div className="card-media">
        {r.portada ? <img src={r.portada.thumbUrl} alt="" loading="lazy" decoding="async" /> : <SinFoto />}
        <EstadoPill estado={r.estado} />
        <span className="card-code">{r.codigo}</span>
        {r.modalidad === 'posicionamiento' && <span className="tag">{MODALIDAD_LABEL.posicionamiento}</span>}
        {vendido && <div className="stamp">VENDIDO</div>}
      </div>
      <div className="card-body">
        <span className="card-type">{r.tipo}</span>
        <h3>
          <Link to={`/inmuebles/${r.id}`}>{r.titulo}</Link>
        </h3>
        <span className="card-loc">
          <IcoUbicacion />
          {r.barrio}, {r.ciudad}
        </span>
        <div className="specs">
          {r.area !== undefined && (
            <span>
              <IcoArea />
              {r.area} m²
            </span>
          )}
          {r.alcobas !== undefined && (
            <span>
              <IcoCama />
              {r.alcobas} alc.
            </span>
          )}
          {r.banos !== undefined && (
            <span>
              <IcoBano />
              {r.banos} baños
            </span>
          )}
        </div>
      </div>
      <div className="card-foot">
        <span className="price num">
          <small>{vendido ? 'Vendido' : r.modalidad === 'posicionamiento' ? 'Posicionamiento' : 'Precio'}</small>
          {precioCorto(r.precio)}
        </span>
        {!vendido && <BotonWhatsApp mensaje={mensajeWhatsApp(r)} />}
      </div>
    </article>
  );
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="state" role="status">
      <span className="spinner" />
      {texto}
    </div>
  );
}

export function ErrorCarga({ error, reintentar }: { error: unknown; reintentar?: () => void }) {
  const msg = error instanceof ErrorDeApi ? error.message : 'No pudimos cargar la información.';
  return (
    <div className="state" role="alert">
      <p>{msg}</p>
      {reintentar && (
        <button className="btn btn-ghost btn-sm" onClick={reintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}
