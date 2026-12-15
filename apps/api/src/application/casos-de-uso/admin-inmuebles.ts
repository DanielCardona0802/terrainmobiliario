import {
  CambioEstadoSchema,
  InmuebleIdSchema,
  InmuebleInputSchema,
  type InmuebleAdmin,
} from '@terra/schemas';
import { NoEncontrado } from '../../domain/errores.js';
import { Inmueble } from '../../domain/inmueble.js';
import type { PublicadorCatalogo } from '../publicador-catalogo.js';
import type { Reloj, RepositorioCarrusel, RepositorioInmuebles } from '../puertos.js';
import { validar } from '../validar.js';

/** Utilidad compartida por los casos de uso del admin: busca o falla. */
export async function cargar(repo: RepositorioInmuebles, idCrudo: unknown): Promise<Inmueble> {
  const id = validar(InmuebleIdSchema, idCrudo);
  const inmueble = await repo.buscar(id);
  if (!inmueble) throw new NoEncontrado('El inmueble no existe');
  return inmueble;
}

export class ListarInmueblesAdmin {
  constructor(
    private readonly inmuebles: RepositorioInmuebles,
    private readonly carrusel: RepositorioCarrusel,
  ) {}

  async ejecutar(): Promise<InmuebleAdmin[]> {
    const [todos, ids] = await Promise.all([this.inmuebles.listar(), this.carrusel.leer()]);
    const enCarrusel = new Set(ids);
    return todos
      .map((i) => i.aAdmin(enCarrusel.has(i.id)))
      .sort((a, b) => Number(b.id) - Number(a.id));
  }
}

export class ObtenerInmuebleAdmin {
  constructor(
    private readonly inmuebles: RepositorioInmuebles,
    private readonly carrusel: RepositorioCarrusel,
  ) {}

  async ejecutar(id: unknown): Promise<InmuebleAdmin> {
    const inmueble = await cargar(this.inmuebles, id);
    const ids = await this.carrusel.leer();
    return inmueble.aAdmin(ids.includes(inmueble.id));
  }
}

export class CrearInmueble {
  constructor(
    private readonly inmuebles: RepositorioInmuebles,
    private readonly publicador: PublicadorCatalogo,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(datos: unknown): Promise<InmuebleAdmin> {
    const input = validar(InmuebleInputSchema, datos);
    const id = await this.inmuebles.siguienteId();
    const inmueble = Inmueble.crear(id, input, this.reloj.ahora());
    await this.inmuebles.guardar(inmueble);
    await this.publicador.republicar();
    return inmueble.aAdmin(false);
  }
}

export class ActualizarInmueble {
  constructor(
    private readonly inmuebles: RepositorioInmuebles,
    private readonly carrusel: RepositorioCarrusel,
    private readonly publicador: PublicadorCatalogo,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(id: unknown, datos: unknown): Promise<InmuebleAdmin> {
    const inmueble = await cargar(this.inmuebles, id);
    const input = validar(InmuebleInputSchema, datos);
    inmueble.actualizar(input, this.reloj.ahora());
    await this.inmuebles.guardar(inmueble);
    await this.publicador.republicar();
    return inmueble.aAdmin((await this.carrusel.leer()).includes(inmueble.id));
  }
}

export class CambiarEstadoInmueble {
  constructor(
    private readonly inmuebles: RepositorioInmuebles,
    private readonly carrusel: RepositorioCarrusel,
    private readonly publicador: PublicadorCatalogo,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(id: unknown, datos: unknown): Promise<InmuebleAdmin> {
    const inmueble = await cargar(this.inmuebles, id);
    const { estado, nota } = validar(CambioEstadoSchema, datos);
    inmueble.cambiarEstado(estado, this.reloj.ahora(), nota);
    await this.inmuebles.guardar(inmueble);

    // Un inmueble vendido sale del carrusel automáticamente.
    let ids = await this.carrusel.leer();
    if (inmueble.vendido && ids.includes(inmueble.id)) {
      ids = ids.filter((x) => x !== inmueble.id);
      await this.carrusel.guardar(ids);
    }
    await this.publicador.republicar();
    return inmueble.aAdmin(ids.includes(inmueble.id));
  }
}
