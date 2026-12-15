import { useRef, useState, type DragEvent } from 'react';
import { FOTO_MIME_PERMITIDOS, MAX_FOTOS, MAX_FOTO_BYTES, type InmuebleAdmin } from '@terra/schemas';
import { useFotos } from './consultasAdmin';
import { useAviso } from './LayoutAdmin';
import { IcoCheck, IcoDer, IcoIzq, IcoSubir, IcoX } from '../components/Iconos';

export default function EditorFotos({ inmueble }: { inmueble: InmuebleAdmin }) {
  const { subir, eliminar, ordenar } = useFotos(inmueble.id);
  const avisar = useAviso();
  const input = useRef<HTMLInputElement>(null);
  const [encima, setEncima] = useState(false);
  const [progreso, setProgreso] = useState<{ actual: number; total: number } | null>(null);
  const fotos = inmueble.fotos;
  const ocupado = !!progreso || eliminar.isPending || ordenar.isPending;

  async function cargar(lista: FileList | File[]) {
    const archivos = [...lista];
    const libres = MAX_FOTOS - fotos.length;
    const validos = archivos.filter((f) => (FOTO_MIME_PERMITIDOS as readonly string[]).includes(f.type) && f.size <= MAX_FOTO_BYTES).slice(0, libres);
    const descartados = archivos.length - validos.length;
    if (descartados) avisar(`${descartados} archivo(s) no se subieron: solo JPG, PNG o WebP de hasta 15 MB, máximo ${MAX_FOTOS} fotos.`, 'err');
    // Subida en serie: así el orden se respeta y no saturamos la API.
    for (let k = 0; k < validos.length; k++) {
      setProgreso({ actual: k + 1, total: validos.length });
      try {
        await subir.mutateAsync(validos[k]!);
      } catch (e) {
        avisar(`${validos[k]!.name}: ${(e as Error).message}`, 'err');
      }
    }
    setProgreso(null);
    if (input.current) input.current.value = '';
  }

  function mover(i: number, delta: number) {
    const ids = fotos.map((f) => f.id);
    const j = i + delta;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    ordenar.mutate(ids, { onError: (e) => avisar(e.message, 'err') });
  }

  function soltar(e: DragEvent) {
    e.preventDefault();
    setEncima(false);
    if (!ocupado && e.dataTransfer.files.length) void cargar(e.dataTransfer.files);
  }

  return (
    <>
      <div
        className={`drop${encima ? ' over' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => !ocupado && input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !ocupado && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={soltar}
      >
        <IcoSubir />
        <b style={{ fontWeight: 500 }}>Arrastra las fotos aquí o haz clic para elegirlas</b>
        <span className="muted" style={{ fontSize: 13 }}>
          JPG, PNG o WebP · hasta 15 MB cada una · {fotos.length}/{MAX_FOTOS}
        </span>
        <input ref={input} type="file" hidden multiple accept={FOTO_MIME_PERMITIDOS.join(',')} onChange={(e) => e.target.files && void cargar(e.target.files)} />
      </div>
      <p className="wm-note">
        <IcoCheck />
        La marca de agua se aplica al subir y se eliminan los datos de ubicación (GPS) de la foto.
      </p>
      {progreso && (
        <p className="processing" role="status">
          <span className="spinner" />
          Subiendo y aplicando marca de agua {progreso.actual} de {progreso.total}…
        </p>
      )}
      {fotos.length > 0 && (
        <div className="photos">
          {fotos.map((f, i) => (
            <div key={f.id} className="photo">
              <img src={f.thumbUrl} alt={`Foto ${i + 1}`} />
              {i === 0 && <span className="cover">Portada</span>}
              <div className="ph-actions">
                <button type="button" aria-label="Mover a la izquierda" disabled={i === 0 || ocupado} onClick={() => mover(i, -1)}>
                  <IcoIzq />
                </button>
                <button type="button" aria-label="Mover a la derecha" disabled={i === fotos.length - 1 || ocupado} onClick={() => mover(i, 1)}>
                  <IcoDer />
                </button>
                <button
                  type="button"
                  aria-label="Eliminar foto"
                  disabled={ocupado}
                  onClick={() => {
                    if (confirm('¿Eliminar esta foto? No se puede deshacer.')) eliminar.mutate(f.id, { onError: (e) => avisar(e.message, 'err') });
                  }}
                >
                  <IcoX />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
