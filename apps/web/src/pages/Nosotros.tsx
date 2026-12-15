import { CONTACTO } from '@terra/schemas';
import { BotonWhatsApp } from '../components/comunes';

// Texto general: TERRA entregará el definitivo al final del proyecto.
export default function Nosotros() {
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <span className="eyebrow">Quiénes somos</span>
          <h1>Somos TERRA</h1>
          <p>Una empresa de ventas inmobiliarias que acompaña a cada cliente desde la primera visita hasta la escritura.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap about">
          <div style={{ display: 'grid', gap: 16 }}>
            <span className="eyebrow">Nuestra forma de trabajar</span>
            <h2 style={{ fontSize: 'clamp(26px,3vw,36px)' }}>Conectamos personas y marcas con el inmueble indicado</h2>
            <p className="muted">
              En TERRA vendemos apartamentos, casas, locales, bodegas, lotes y propiedades de inversión. Revisamos la documentación de cada
              inmueble antes de publicarlo y te damos la información completa para que decidas con tranquilidad.
            </p>
            <p className="muted">
              También ayudamos a las marcas a encontrar el local o la burbuja comercial que necesitan, en venta o en posicionamiento.
            </p>
          </div>
          <div className="about-visual">
            <img src="/logo-terra.svg" alt="" />
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap values">
          <div className="value">
            <h3>Transparencia</h3>
            <p>Información clara sobre el inmueble, su documentación y sus medios de pago.</p>
          </div>
          <div className="value">
            <h3>Acompañamiento</h3>
            <p>Un asesor te guía en cada paso: visita, negociación, crédito y cierre.</p>
          </div>
          <div className="value">
            <h3>Conocimiento local</h3>
            <p>Conocemos Medellín y el Valle de Aburrá barrio por barrio.</p>
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="contact">
            <div>
              <b>WhatsApp</b>
              <span>{CONTACTO.whatsappVisible}</span>
            </div>
            <div>
              <b>Ubicación</b>
              <span>Medellín, Antioquia</span>
            </div>
            <div>
              <BotonWhatsApp className="btn btn-wa" texto="Habla con un asesor" mensaje="Hola TERRA, quiero hablar con un asesor." />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
