import { useState, type FormEvent } from 'react';
import { enlaceWhatsApp } from '@terra/schemas';
import { IcoCheck, IcoWhatsApp } from '../components/Iconos';

const TIPOS = {
  vende: 'Alguien que quiere vender su inmueble',
  compra: 'Alguien que busca comprar',
  marca: 'Una marca que busca local',
} as const;

/**
 * El formulario no guarda datos en el servidor: arma un mensaje y abre WhatsApp.
 * Así no almacenamos datos personales de terceros (Ley 1581 de 2012).
 */
export default function IngresosExtras() {
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<keyof typeof TIPOS>('vende');
  const [detalle, setDetalle] = useState('');

  function enviar(e: FormEvent) {
    e.preventDefault();
    const msg = `Hola TERRA, soy ${nombre.trim()} y quiero referir a: ${TIPOS[tipo].toLowerCase()}.${detalle.trim() ? `\nDetalle: ${detalle.trim()}` : ''}`;
    window.open(enlaceWhatsApp(msg), '_blank', 'noopener,noreferrer');
  }

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <span className="eyebrow">Referidos</span>
          <h1>Genera ingresos extras</h1>
          <p>Refiere a quien quiere vender, comprar o posicionar un local. Con negocio hecho, recibes un porcentaje de la comisión.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap earn">
          <div style={{ minWidth: 0 }}>
            <p className="earn-msg">
              ¿Quieres generar ingresos extras? Con <em>referidos</em> y <em>negocio hecho</em> recibirás un porcentaje de la comisión.
            </p>
            <div className="earn-list">
              <div className="earn-item">
                <span>1</span>
                <div>
                  <h3>Refiere</h3>
                  <p>Cuéntanos de alguien que quiere vender su inmueble, alguien que busca comprar o una marca que necesita local.</p>
                </div>
              </div>
              <div className="earn-item">
                <span>2</span>
                <div>
                  <h3>Nosotros gestionamos</h3>
                  <p>Un asesor de TERRA contacta a tu referido y lo acompaña en todo el proceso.</p>
                </div>
              </div>
              <div className="earn-item">
                <span>3</span>
                <div>
                  <h3>Negocio hecho, recibes tu parte</h3>
                  <p>Cuando se firma la escritura o el contrato de posicionamiento, te pagamos el porcentaje de la comisión que acordamos contigo.</p>
                </div>
              </div>
            </div>
            <h2 style={{ fontSize: 22, margin: '36px 0 12px' }}>Condiciones</h2>
            <ul className="terms">
              <li>
                <IcoCheck />
                <span>Referir no tiene ningún costo y no necesitas ser agente inmobiliario.</span>
              </li>
              <li>
                <IcoCheck />
                <span>El porcentaje de comisión puede variar según el inmueble y el tipo de negocio. Te lo confirmamos antes de iniciar la gestión.</span>
              </li>
              <li>
                <IcoCheck />
                <span>El pago se hace solo con negocio hecho.</span>
              </li>
            </ul>
          </div>
          <form className="earn-form" onSubmit={enviar}>
            <h2>Envía tu referido</h2>
            <div className="field">
              <label htmlFor="r-nombre">Tu nombre</label>
              <input id="r-nombre" className="input" required maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="r-tipo">¿A quién refieres?</label>
              <select id="r-tipo" className="select" value={tipo} onChange={(e) => setTipo(e.target.value as keyof typeof TIPOS)}>
                {Object.entries(TIPOS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="r-detalle">Cuéntanos más (opcional)</label>
              <textarea id="r-detalle" className="input" maxLength={500} value={detalle} onChange={(e) => setDetalle(e.target.value)} placeholder="Zona, tipo de inmueble, presupuesto…" />
            </div>
            <button className="btn btn-wa btn-block" type="submit">
              <IcoWhatsApp />
              Enviar por WhatsApp
            </button>
            <p className="muted" style={{ fontSize: 12.5 }}>
              Se abrirá WhatsApp con el mensaje listo. No guardamos estos datos en el sitio.
            </p>
          </form>
        </div>
      </section>
    </>
  );
}
