import { CarruselSchema, type ResumenInmueble } from '@terra/schemas';
import { ReglaDeNegocio } from '../../domain/errores.js';
import type { PublicadorCatalogo } from '../publicador-catalogo.js';
import type { RepositorioCarrusel, RepositorioInmuebles } from '../puertos.js';
import { validar } from '../validar.js';

export class ObtenerCarrusel {
  constructor(private readonly carrusel: RepositorioCarrusel) {}

  async ejecutar(): Promise<{ ids: string[] }> {
    return { ids: await this.carrusel.leer() };
  }
}

export class DefinirCarrusel {
  constructor(
    private readonly inmuebles: RepositorioInmuebles,
    private readonly carrusel: RepositorioCarrusel,
    private readonly publicador: PublicadorCatalogo,
  ) {}

  /** Guarda los inmuebles del carrusel en el orden dado. Solo admite inmuebles existentes y no vendidos. */
  async ejecutar(datos: unknown): Promise<ResumenInmueble[]> {
    const { ids } = validar(CarruselSchema, datos);
    const todos = new Map((await this.inmuebles.listar()).map((i) => [i.id, i]));
    for (const id of ids) {
      const inmueble = todos.get(id);
      if (!inmueble) throw new ReglaDeNegocio(`El inmueble TER-${id} no existe`);
      if (inmueble.vendido) throw new ReglaDeNegocio(`El inmueble TER-${id} está vendido y no puede ir en el carrusel`);
    }
    await this.carrusel.guardar(ids);
    const catalogo = await this.publicador.republicar();
    return catalogo.carrusel;
  }
}
