import { InmuebleIdSchema, type Catalogo, type InmueblePublico } from '@terra/schemas';
import { NoEncontrado } from '../../domain/errores.js';
import type { PublicadorCatalogo } from '../publicador-catalogo.js';
import type { AlmacenCatalogo, RepositorioInmuebles } from '../puertos.js';
import { validar } from '../validar.js';

export class ObtenerCatalogo {
  constructor(
    private readonly catalogo: AlmacenCatalogo,
    private readonly publicador: PublicadorCatalogo,
  ) {}

  /** Lee el catálogo ya armado; si aún no existe (primer arranque), lo construye. */
  async ejecutar(): Promise<Catalogo> {
    return (await this.catalogo.leer()) ?? (await this.publicador.republicar());
  }
}

export class ObtenerInmueblePublico {
  constructor(private readonly inmuebles: RepositorioInmuebles) {}

  async ejecutar(idCrudo: unknown): Promise<InmueblePublico> {
    const id = validar(InmuebleIdSchema, idCrudo);
    const inmueble = await this.inmuebles.buscar(id);
    if (!inmueble) throw new NoEncontrado('El inmueble no existe');
    return inmueble.aPublico();
  }
}
