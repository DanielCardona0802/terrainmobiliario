import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { FORMATOS, FORMATO_IDS, MODALIDAD_LABEL, type ResumenInmueble } from '@terra/schemas';
import { useCatalogo } from '../lib/consultas';
import { RANGOS_PRECIO, precioCorto } from '../lib/formato';
import { BotonWhatsApp, Cargando, ErrorCarga, SinFoto, TarjetaInmueble } from '../components/comunes';
import { IcoDer, IcoIzq, IcoUbicacion } from '../components/Iconos';

function Carrusel({ items }: { items: ResumenInmueble[] }) {
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const n = items.length;

  useEffect(() => {
    if (n < 2 || pausa || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, pausa]);

  if (n === 0) {
    return (
      <section className="hero">
        <div className="hero-empty">
          <div style={{ display: 'grid', gap: 14 }}>
            <span className="eyebrow" style={{ color: 'var(--accent)' }}>TERRA · Ventas inmobiliarias</span>
            <h1>Encuentra tu próximo inmueble</h1>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="hero" aria-roledescription="carrusel" aria-label="Inmuebles destacados" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)} onFocus={() => setPausa(true)} onBlur={() => setPausa(false)}>
      <div className="slides">
        {items.map((r, k) => (
          <div key={r.id} className={`slide${k === i ? ' active' : ''}`} aria-hidden={k !== i} role="group" aria-roledescription="diapositiva" aria-label={`${k + 1} de ${n}`}>
            {r.portada ? <img src={r.portada.url} alt="" fetchPriority={k === 0 ? 'high' : 'low'} /> : <SinFoto />}
            <div className="slide-body">
              <div className="wrap">
                <div className="slide-copy">
                  <span className="eyebrow" style={{ color: 'var(--accent)' }}>
                    {r.tipo}
                    {r.modalidad === 'posicionamiento' ? ` · ${MODALIDAD_LABEL.posicionamiento}` : ''}
                  </span>
                  <h2>{r.titulo}</h2>
                  <div className="slide-meta">
                    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                      <IcoUbicacion width={15} height={15} />
                      {r.barrio}, {r.ciudad}
                    </span>
                    {r.area !== undefined && <span>{r.area} m²</span>}
                  </div>
                  <span className="slide-price num">{precioCorto(r.precio)}</span>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <Link className="btn btn-primary" to={`/inmuebles/${r.id}`} tabIndex={k === i ? 0 : -1}>
                      Ver inmueble
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {n > 1 && (
        <div className="hero-ctrl">
          <div className="dots">
            {items.map((r, k) => (
              <button key={r.id} aria-label={`Ir a ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} />
            ))}
          </div>
          <button className="icon-btn" aria-label="Anterior" onClick={() => setI((v) => (v - 1 + n) % n)}>
            <IcoIzq />
          </button>
          <button className="icon-btn" aria-label="Siguiente" onClick={() => setI((v) => (v + 1) % n)}>
            <IcoDer />
          </button>
        </div>
      )}
    </section>
  );
}

export default function Inicio() {
  const { data, isPending, error, refetch } = useCatalogo();
  const navigate = useNavigate();
  const [tipo, setTipo] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [precio, setPrecio] = useState('');

  const ciudades = useMemo(() => [...new Set(data?.disponibles.map((r) => r.ciudad))].sort(), [data]);
  const conteo = useMemo(() => {
    const c = new Map<string, number>();
    data?.disponibles.forEach((r) => c.set(r.tipo, (c.get(r.tipo) ?? 0) + 1));
    return c;
  }, [data]);

  function buscar(e: FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (tipo) q.set('tipo', tipo);
    if (ciudad) q.set('ciudad', ciudad);
    if (precio) q.set('precio', precio);
    navigate(`/propiedades${q.size ? `?${q}` : ''}`);
  }

  if (isPending) return <Cargando />;
  if (error) return <ErrorCarga error={error} reintentar={() => void refetch()} />;

  return (
    <>
      <Carrusel items={data.carrusel} />

      <div className="wrap search">
        <form className="search-card" onSubmit={buscar} role="search">
          <div className="field">
            <label htmlFor="b-tipo">Tipo de inmueble</label>
            <select id="b-tipo" className="select" value={tipo} onChange={(e) => setTipo(e.target.value)}>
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
            <label htmlFor="b-ciudad">Ubicación</label>
            <select id="b-ciudad" className="select" value={ciudad} onChange={(e) => setCiudad(e.target.value)}>
              <option value="">Todas</option>
              {ciudades.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-precio">Precio</label>
            <select id="b-precio" className="select" value={precio} onChange={(e) => setPrecio(e.target.value)}>
              {RANGOS_PRECIO.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-dark" type="submit">
            Buscar
          </button>
        </form>
      </div>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Explora por tipo</span>
              <h2>¿Qué estás buscando?</h2>
            </div>
          </div>
          <div className="types">
            {[...conteo.entries()].map(([t, c]) => (
              <Link key={t} className="chip" to={`/propiedades?tipo=${encodeURIComponent(t)}`}>
                {t} <b>{c}</b>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Recién publicados</span>
              <h2>Propiedades disponibles</h2>
            </div>
            <Link className="btn btn-ghost" to="/propiedades">
              Ver todas ({data.disponibles.length})
            </Link>
          </div>
          {data.disponibles.length ? (
            <div className="grid">
              {data.disponibles.slice(0, 6).map((r) => (
                <TarjetaInmueble key={r.id} r={r} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h3>Pronto publicaremos nuevos inmuebles</h3>
              <p className="muted">Escríbenos y te contamos qué tenemos disponible.</p>
            </div>
          )}
        </div>
      </section>

      <section className="connect" id="marca-local">
        <div className="wrap">
          <div className="lead">
            <span className="eyebrow" style={{ color: 'var(--accent)' }}>Conexión marca y local</span>
            <h2>Conectamos marcas con el local indicado</h2>
            <p>Si tienes un local, una burbuja o una bodega, o si tu marca busca dónde abrir, te ayudamos a encontrar la pareja ideal.</p>
          </div>
          <div className="connect-card">
            <h3>Tengo un espacio</h3>
            <p>Publica tu local, burbuja o bodega en venta o en posicionamiento.</p>
            <ul>
              <li>Ficha técnica completa</li>
              <li>Fotos con marca de agua</li>
              <li>Difusión en nuestras redes</li>
            </ul>
            <BotonWhatsApp className="btn btn-primary" texto="Publicar mi espacio" mensaje="Hola TERRA, tengo un espacio comercial y quiero publicarlo." />
          </div>
          <div className="connect-card">
            <h3>Soy una marca</h3>
            <p>Cuéntanos qué buscas: zona, área, flujo de personas y presupuesto.</p>
            <ul>
              <li>Locales y burbujas en centros comerciales</li>
              <li>Opciones en venta o posicionamiento</li>
              <li>Acompañamiento hasta el cierre</li>
            </ul>
            <BotonWhatsApp className="btn btn-primary" texto="Buscar un local" mensaje="Hola TERRA, represento una marca y busco un local." />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Cómo trabajamos</span>
              <h2>Comprar con TERRA es simple</h2>
            </div>
          </div>
          <div className="steps">
            <div className="step">
              <span>01</span>
              <h3>Elige</h3>
              <p>Filtra por tipo, ubicación y precio y revisa la ficha completa de cada inmueble.</p>
            </div>
            <div className="step">
              <span>02</span>
              <h3>Escríbenos</h3>
              <p>Un asesor te responde por WhatsApp y agenda la visita.</p>
            </div>
            <div className="step">
              <span>03</span>
              <h3>Cierra</h3>
              <p>Te acompañamos con crédito hipotecario, efectivo o permuta hasta la escritura.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
