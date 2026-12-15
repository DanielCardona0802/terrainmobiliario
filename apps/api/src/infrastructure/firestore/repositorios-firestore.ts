import type { Firestore } from 'firebase-admin/firestore';
import type { Catalogo, DatosInternos } from '@terra/schemas';
import { Inmueble, type InmuebleDatos } from '../../domain/inmueble.js';
import type { AlmacenCatalogo, RepositorioCarrusel, RepositorioInmuebles } from '../../application/puertos.js';

/*
 * Modelo en Firestore (optimizado para pocas lecturas):
 *   inmuebles/{id}            datos públicos + fotos embebidas + historial
 *   inmuebles_internos/{id}   propietario, dirección, documentación (solo admin)
 *   publico/catalogo          resumen desnormalizado para el sitio (1 lectura por visita)
 *   configuracion/carrusel    { ids: string[] }
 *   contadores/inmuebles      { ultimo: number }
 * Las reglas de Firestore niegan todo acceso directo desde clientes: solo esta API (Admin SDK) lee y escribe.
 */
const COL_INMUEBLES = 'inmuebles';
const COL_INTERNOS = 'inmuebles_internos';

type DatosPublicos = Omit<InmuebleDatos, 'interno'>;

export class RepositorioInmueblesFirestore implements RepositorioInmuebles {
  constructor(private readonly db: Firestore) {}

  async siguienteId(): Promise<string> {
    const ref = this.db.doc('contadores/inmuebles');
    const id = await this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const siguiente = ((snap.data()?.ultimo as number | undefined) ?? 100) + 1;
      tx.set(ref, { ultimo: siguiente });
      return siguiente;
    });
    return String(id);
  }

  async buscar(id: string): Promise<Inmueble | null> {
    const [pub, int] = await this.db.getAll(this.db.doc(`${COL_INMUEBLES}/${id}`), this.db.doc(`${COL_INTERNOS}/${id}`));
    if (!pub?.exists) return null;
    return Inmueble.desde(unir(pub.data() as DatosPublicos, int?.data() as DatosInternos | undefined));
  }

  async listar(): Promise<Inmueble[]> {
    const [pubs, ints] = await Promise.all([
      this.db.collection(COL_INMUEBLES).get(),
      this.db.collection(COL_INTERNOS).get(),
    ]);
    const internos = new Map(ints.docs.map((d) => [d.id, d.data() as DatosInternos]));
    return pubs.docs.map((d) => Inmueble.desde(unir(d.data() as DatosPublicos, internos.get(d.id))));
  }

  async guardar(inmueble: Inmueble): Promise<void> {
    const { interno, ...publicos } = inmueble.aDatos();
    const batch = this.db.batch();
    batch.set(this.db.doc(`${COL_INMUEBLES}/${publicos.id}`), publicos);
    batch.set(this.db.doc(`${COL_INTERNOS}/${publicos.id}`), interno);
    await batch.commit();
  }
}

function unir(publicos: DatosPublicos, interno?: DatosInternos): InmuebleDatos {
  return { ...publicos, interno: interno ?? { propietario: '', direccion: '', unidad: '', documentacion: {} } };
}

export class RepositorioCarruselFirestore implements RepositorioCarrusel {
  constructor(private readonly db: Firestore) {}

  async leer(): Promise<string[]> {
    const snap = await this.db.doc('configuracion/carrusel').get();
    return (snap.data()?.ids as string[] | undefined) ?? [];
  }

  async guardar(ids: readonly string[]): Promise<void> {
    await this.db.doc('configuracion/carrusel').set({ ids: [...ids] });
  }
}

export class AlmacenCatalogoFirestore implements AlmacenCatalogo {
  constructor(private readonly db: Firestore) {}

  async leer(): Promise<Catalogo | null> {
    const snap = await this.db.doc('publico/catalogo').get();
    return snap.exists ? (snap.data() as Catalogo) : null;
  }

  async publicar(catalogo: Catalogo): Promise<void> {
    await this.db.doc('publico/catalogo').set(catalogo);
  }
}
