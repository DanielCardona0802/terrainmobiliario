import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useForm, type UseFormRegister, type FieldErrors } from 'react-hook-form';
import {
  ESTADO_LABEL,
  FORMATOS,
  FORMATO_IDS,
  InmuebleInputSchema,
  MODALIDADES,
  MODALIDAD_LABEL,
  PAGOS,
  PAGO_LABEL,
  codigoDe,
  formatoDeTipo,
  type Campo,
  type InmuebleAdmin,
  type InmuebleInput,
  type MedioPago,
  type Modalidad,
  type Seccion,
} from '@terra/schemas';
import { useGuardarInmueble, useInmuebleAdmin } from './consultasAdmin';
import { useAviso } from './LayoutAdmin';
import { ErrorDeApi } from '../lib/api';
import { fecha, formatoPrecio } from '../lib/formato';
import { Cargando, ErrorCarga, EstadoPill, TarjetaInmueble } from '../components/comunes';
import { IcoCandado } from '../components/Iconos';
import EditorFotos from './EditorFotos';

type Valor = string | boolean;
interface Valores {
  titulo: string;
  tipo: string;
  ciudad: string;
  barrio: string;
  precio: string;
  descripcion: string;
  pagos: MedioPago[];
  pagoNota: string;
  modalidad: '' | Modalidad;
  restrTiene: '' | 'si' | 'no';
  restrTexto: string;
  ficha: Record<string, Valor>;
  propietario: string;
  direccion: string;
  unidad: string;
  fechaCaptacion: string;
  docs: Record<string, Valor>;
}

const VACIO: Valores = {
  titulo: '', tipo: 'Apartamento', ciudad: '', barrio: '', precio: '', descripcion: '', pagos: [], pagoNota: '',
  modalidad: '', restrTiene: '', restrTexto: '', ficha: {}, propietario: '', direccion: '', unidad: '', fechaCaptacion: '', docs: {},
};

const aTexto = (o: Record<string, string | number | boolean>): Record<string, Valor> =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? String(v) : v]));

function desdeInmueble(i: InmuebleAdmin): Valores {
  return {
    titulo: i.titulo, tipo: i.tipo, ciudad: i.ciudad, barrio: i.barrio, precio: String(i.precio), descripcion: i.descripcion,
    pagos: i.pagos, pagoNota: i.pagoNota, modalidad: i.modalidad ?? '',
    restrTiene: i.restricciones ? (i.restricciones.tiene ? 'si' : 'no') : '', restrTexto: i.restricciones?.texto ?? '',
    ficha: aTexto(i.ficha), propietario: i.interno.propietario, direccion: i.interno.direccion, unidad: i.interno.unidad,
    fechaCaptacion: i.interno.fechaCaptacion ?? '', docs: aTexto(i.interno.documentacion),
  };
}

/** Convierte el formulario al contrato de la API, conservando solo los campos del formato actual. */
function aEntrada(v: Valores): unknown {
  const formato = FORMATOS[formatoDeTipo(v.tipo)];
  const convertir = (secciones: readonly Seccion[], datos: Record<string, Valor>) => {
    const salida: Record<string, string | number | boolean> = {};
    for (const s of secciones) {
      for (const c of s.campos) {
        const x = datos[c.key];
        if (typeof x !== 'string' || x.trim() === '') continue;
        salida[c.key] = c.tipo === 'num' || c.tipo === 'money' ? Number(x) : x.trim();
      }
      for (const c of s.casillas) if (datos[c.key] === true) salida[c.key] = true;
    }
    return salida;
  };
  return {
    titulo: v.titulo, tipo: v.tipo, ciudad: v.ciudad, barrio: v.barrio,
    precio: v.precio.trim() === '' ? NaN : Number(v.precio), descripcion: v.descripcion,
    pagos: v.pagos, pagoNota: v.pagoNota,
    ...(formato.modalidad
      ? {
          ...(v.modalidad ? { modalidad: v.modalidad } : {}),
          ...(v.restrTiene ? { restricciones: { tiene: v.restrTiene === 'si', texto: v.restrTiene === 'si' ? v.restrTexto : '' } } : {}),
        }
      : {}),
    ficha: convertir(formato.secciones, v.ficha),
    interno: {
      propietario: v.propietario, direccion: v.direccion, unidad: v.unidad,
      ...(v.fechaCaptacion ? { fechaCaptacion: v.fechaCaptacion } : {}),
      documentacion: convertir([formato.documentacion], v.docs),
    },
  };
}

/** Traduce rutas de error del contrato a nombres de campos del formulario. */
function campoForm(ruta: string): string {
  if (ruta.startsWith('interno.documentacion.')) return `docs.${ruta.split('.')[2]}`;
  if (ruta.startsWith('interno.')) return ruta.slice('interno.'.length);
  if (ruta === 'restricciones') return 'restrTiene';
  if (ruta === 'restricciones.texto') return 'restrTexto';
  return ruta;
}

function errorDe(errors: FieldErrors<Valores>, nombre: string): string | undefined {
  const partes = nombre.split('.');
  let e: unknown = errors;
  for (const p of partes) e = (e as Record<string, unknown> | undefined)?.[p];
  return (e as { message?: string } | undefined)?.message;
}

function CampoFicha({ c, prefijo, register, errors }: { c: Campo; prefijo: 'ficha' | 'docs'; register: UseFormRegister<Valores>; errors: FieldErrors<Valores> }) {
  const nombre = `${prefijo}.${c.key}` as const;
  const err = errorDe(errors, nombre);
  const id = `f-${prefijo}-${c.key}`;
  return (
    <div className={`field${err ? ' invalid' : ''}`}>
      <label htmlFor={id}>
        {c.label}
        {c.unidad ? ` (${c.unidad})` : c.tipo === 'money' ? ' ($)' : ''}
      </label>
      {c.tipo === 'sel' ? (
        <select id={id} className="select" {...register(nombre)}>
          <option value="">—</option>
          {c.opciones?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input id={id} className="input" inputMode={c.tipo === 'text' ? 'text' : 'decimal'} type={c.tipo === 'text' ? 'text' : 'number'} min={0} step="any" maxLength={300} {...register(nombre)} />
      )}
      {err && <span className="err">{err}</span>}
    </div>
  );
}

function SeccionForm({ sec, prefijo, register, errors, interna }: { sec: Seccion; prefijo: 'ficha' | 'docs'; register: UseFormRegister<Valores>; errors: FieldErrors<Valores>; interna?: boolean }) {
  return (
    <div className={`form-section${interna ? ' internal' : ''}`}>
      <h2>
        {sec.titulo}
        {interna && (
          <span className="lock">
            <IcoCandado />
            Solo admin
          </span>
        )}
      </h2>
      {sec.campos.length > 0 && (
        <div className="row" style={{ '--cols': 3 } as React.CSSProperties}>
          {sec.campos.map((c) => (
            <CampoFicha key={c.key} c={c} prefijo={prefijo} register={register} errors={errors} />
          ))}
        </div>
      )}
      {sec.casillas.length > 0 && (
        <div className="check-grid">
          {sec.casillas.map((c) => (
            <label key={c.key} className="check">
              <input type="checkbox" {...register(`${prefijo}.${c.key}` as const)} />
              {c.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function Formulario({ inicial, existente }: { inicial: Valores; existente?: InmuebleAdmin }) {
  const navigate = useNavigate();
  const avisar = useAviso();
  const guardar = useGuardarInmueble(existente?.id);
  const [errorGeneral, setErrorGeneral] = useState('');
  const { register, handleSubmit, watch, setError, formState: { errors, isDirty } } = useForm<Valores>({ defaultValues: inicial });

  const v = watch();
  const formatoId = formatoDeTipo(v.tipo);
  const formato = FORMATOS[formatoId];
  const precioNum = Number(v.precio);

  async function enviar(valores: Valores) {
    setErrorGeneral('');
    const r = InmuebleInputSchema.safeParse(aEntrada(valores));
    // Zod omite las reglas cruzadas mientras haya otros errores; estas las mostramos desde el primer intento.
    const extra: [keyof Valores, string][] = [];
    if (FORMATOS[formatoDeTipo(valores.tipo)].modalidad) {
      if (!valores.modalidad) extra.push(['modalidad', 'Elige venta o posicionamiento']);
      if (!valores.restrTiene) extra.push(['restrTiene', 'Indica si tiene restricciones']);
    }
    if (!r.success || extra.length) {
      r.error?.issues.forEach((i) => setError(campoForm(i.path.join('.')) as keyof Valores, { message: i.message }));
      extra.forEach(([campo, message]) => setError(campo, { message }));
      setErrorGeneral('Revisa los campos marcados.');
      return;
    }
    try {
      const guardado = await guardar.mutateAsync(r.data as InmuebleInput);
      avisar(existente ? 'Cambios guardados' : `${guardado.codigo} creado. Ahora agrega las fotos.`);
      if (!existente) navigate(`/admin/inmuebles/${guardado.id}`, { replace: true });
    } catch (e) {
      if (e instanceof ErrorDeApi && e.detalles.length) e.detalles.forEach((d) => setError(campoForm(d.campo) as keyof Valores, { message: d.mensaje }));
      setErrorGeneral(e instanceof Error ? e.message : 'No se pudo guardar');
    }
  }

  const err = (n: keyof Valores) => (errors[n] as { message?: string } | undefined)?.message;

  return (
    <form className="form-layout" onSubmit={handleSubmit(enviar)} noValidate>
      <div style={{ display: 'grid', gap: 16, minWidth: 0 }}>
        <div className="fmt-banner">
          <b>{formato.label.toUpperCase()}</b>
          <span>El formulario muestra los campos del formato {formato.label.toLowerCase()}.</span>
        </div>

        <div className="panel">
          <div className="form-section">
            <h2>Información general</h2>
            <div className={`field${err('titulo') ? ' invalid' : ''}`}>
              <label htmlFor="titulo">Título</label>
              <input id="titulo" className="input" maxLength={120} {...register('titulo')} />
              {err('titulo') && <span className="err">{err('titulo')}</span>}
            </div>
            <div className="row" style={{ '--cols': 3 } as React.CSSProperties}>
              <div className={`field${err('tipo') ? ' invalid' : ''}`}>
                <label htmlFor="tipo">Tipo de inmueble</label>
                <select id="tipo" className="select" {...register('tipo')}>
                  {FORMATO_IDS.map((f) => (
                    <optgroup key={f} label={FORMATOS[f].label}>
                      {FORMATOS[f].tipos.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className={`field${err('ciudad') ? ' invalid' : ''}`}>
                <label htmlFor="ciudad">Ciudad o municipio</label>
                <input id="ciudad" className="input" maxLength={60} {...register('ciudad')} />
                {err('ciudad') && <span className="err">{err('ciudad')}</span>}
              </div>
              <div className={`field${err('barrio') ? ' invalid' : ''}`}>
                <label htmlFor="barrio">Barrio o sector</label>
                <input id="barrio" className="input" maxLength={120} {...register('barrio')} />
                {err('barrio') && <span className="err">{err('barrio')}</span>}
              </div>
            </div>
            <div className={`field${err('precio') ? ' invalid' : ''}`}>
              <label htmlFor="precio">
                {v.modalidad === 'posicionamiento' ? 'Valor del posicionamiento' : 'Precio de venta'} (COP)
              </label>
              <input id="precio" className="input num" type="number" inputMode="numeric" min={1} step={1} {...register('precio')} />
              {Number.isFinite(precioNum) && precioNum > 0 && <span className="muted" style={{ fontSize: 12.5 }}>{formatoPrecio(precioNum)}</span>}
              {err('precio') && <span className="err">{err('precio')}</span>}
            </div>
            <div className={`field${err('descripcion') ? ' invalid' : ''}`}>
              <label htmlFor="descripcion">Descripción</label>
              <textarea id="descripcion" className="input" maxLength={3000} {...register('descripcion')} />
              {err('descripcion') && <span className="err">{err('descripcion')}</span>}
            </div>
          </div>

          {formato.modalidad && (
            <div className="form-section">
              <h2>
                Modalidad y restricciones <small>Comercial e industrial</small>
              </h2>
              <div className="field">
                <span className="label">Modalidad</span>
                <div className="seg">
                  {MODALIDADES.map((m) => (
                    <label key={m}>
                      <input type="radio" value={m} {...register('modalidad')} />
                      <span>{MODALIDAD_LABEL[m]}</span>
                    </label>
                  ))}
                </div>
                {err('modalidad') && <span className="err">{err('modalidad')}</span>}
              </div>
              <div className="field">
                <span className="label">Restricciones de uso</span>
                <div className="seg">
                  <label>
                    <input type="radio" value="no" {...register('restrTiene')} />
                    <span>Sin restricciones</span>
                  </label>
                  <label>
                    <input type="radio" value="si" {...register('restrTiene')} />
                    <span>Con restricciones</span>
                  </label>
                </div>
                {err('restrTiene') && <span className="err">{err('restrTiene')}</span>}
              </div>
              {v.restrTiene === 'si' && (
                <div className={`field${err('restrTexto') ? ' invalid' : ''}`}>
                  <label htmlFor="restrTexto">¿Cuáles? (una por línea)</label>
                  <textarea id="restrTexto" className="input" maxLength={1000} {...register('restrTexto')} />
                  {err('restrTexto') && <span className="err">{err('restrTexto')}</span>}
                </div>
              )}
            </div>
          )}

          <div className="form-section">
            <h2>Medios de pago</h2>
            <div className="seg">
              {PAGOS.map((p) => (
                <label key={p}>
                  <input type="checkbox" value={p} {...register('pagos')} />
                  <span>{PAGO_LABEL[p]}</span>
                </label>
              ))}
            </div>
            {err('pagos') && <span className="err">{err('pagos')}</span>}
            <div className="field">
              <label htmlFor="pagoNota">Nota sobre el pago (opcional)</label>
              <input id="pagoNota" className="input" maxLength={300} placeholder="Ej.: recibe permuta hasta el 30 % del valor" {...register('pagoNota')} />
            </div>
          </div>

          {formato.secciones.map((sec) => (
            <SeccionForm key={sec.titulo} sec={sec} prefijo="ficha" register={register} errors={errors} />
          ))}

          <div className="form-section internal">
            <h2>
              Datos internos
              <span className="lock">
                <IcoCandado />
                Solo admin
              </span>
            </h2>
            <div className="row">
              <div className="field">
                <label htmlFor="propietario">Propietario</label>
                <input id="propietario" className="input" maxLength={120} autoComplete="off" {...register('propietario')} />
              </div>
              <div className="field">
                <label htmlFor="direccion">Dirección exacta</label>
                <input id="direccion" className="input" maxLength={200} autoComplete="off" {...register('direccion')} />
              </div>
              <div className="field">
                <label htmlFor="unidad">{formatoId === 'comercial' ? 'Local / oficina / burbuja N.º' : 'Unidad / apto N.º'}</label>
                <input id="unidad" className="input" maxLength={60} autoComplete="off" {...register('unidad')} />
              </div>
              <div className={`field${err('fechaCaptacion') ? ' invalid' : ''}`}>
                <label htmlFor="fechaCaptacion">Fecha de captación</label>
                <input id="fechaCaptacion" className="input" type="date" {...register('fechaCaptacion')} />
              </div>
            </div>
          </div>
          <SeccionForm sec={formato.documentacion} prefijo="docs" register={register} errors={errors} interna />

          {errorGeneral && (
            <div style={{ padding: '0 20px 16px' }}>
              <div className="alert err" role="alert">
                {errorGeneral}
              </div>
            </div>
          )}
          <div className="form-actions">
            <Link className="btn btn-ghost" to="/admin">
              Cancelar
            </Link>
            <button className="btn btn-dark" type="submit" disabled={guardar.isPending || (!!existente && !isDirty)}>
              {guardar.isPending && <span className="spinner" />}
              {existente ? 'Guardar cambios' : 'Crear inmueble'}
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="form-section">
            <h2>
              Fotos <small>Se publican con la marca de agua de TERRA</small>
            </h2>
            {existente ? <EditorFotos inmueble={existente} /> : <p className="muted">Crea el inmueble para poder subir las fotos.</p>}
          </div>
        </div>
      </div>

      <div className="preview-col">
        <span className="block-label">Vista previa de la tarjeta</span>
        <TarjetaInmueble
          r={{
            id: existente?.id ?? '0', codigo: existente?.codigo ?? codigoDe('—'), titulo: v.titulo || 'Título del inmueble', tipo: v.tipo, formato: formatoId,
            ciudad: v.ciudad || 'Ciudad', barrio: v.barrio || 'Barrio', precio: precioNum > 0 ? precioNum : 0, estado: existente?.estado ?? 'disponible',
            ...(formato.modalidad && v.modalidad ? { modalidad: v.modalidad } : {}),
            ...(existente?.fotos[0] ? { portada: existente.fotos[0] } : {}),
            numFotos: existente?.fotos.length ?? 0, publicadoEn: existente?.publicadoEn ?? '',
            ...(Number(v.ficha.area) > 0 ? { area: Number(v.ficha.area) } : {}),
            ...(Number(v.ficha.alcobas) > 0 ? { alcobas: Number(v.ficha.alcobas) } : {}),
          }}
        />
        {existente && (
          <div className="panel">
            <div className="panel-head">
              <h2>Historial</h2>
              <EstadoPill estado={existente.estado} />
            </div>
            <ol className="timeline">
              {[...existente.historial].reverse().map((h, k) => (
                <li key={k}>
                  <span className={`pill ${h.estado}`}>{ESTADO_LABEL[h.estado]}</span>
                  <span>
                    {fecha(h.fecha)}
                    {h.nota ? ` · ${h.nota}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </form>
  );
}

export default function FormularioInmueble() {
  const { id } = useParams();
  const { data, isPending, error, refetch } = useInmuebleAdmin(id);

  if (id && isPending) return <Cargando />;
  if (id && error) return <ErrorCarga error={error} reintentar={() => void refetch()} />;

  return (
    <>
      <div className="admin-top">
        <div>
          <Link className="linkish" to="/admin">
            ← Inventario
          </Link>
          <h1>{data ? `Editar ${data.codigo}` : 'Nuevo inmueble'}</h1>
        </div>
        {data && (
          <a className="btn btn-ghost" href={`/inmuebles/${data.id}`} target="_blank" rel="noopener">
            Ver en el sitio
          </a>
        )}
      </div>
      {/* key: al cambiar de inmueble se reinicia el formulario con sus datos */}
      <Formulario key={data ? `${data.id}-${data.actualizadoEn}` : 'nuevo'} inicial={data ? desdeInmueble(data) : VACIO} {...(data ? { existente: data } : {})} />
    </>
  );
}
