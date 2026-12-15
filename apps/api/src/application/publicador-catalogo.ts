import type { Catalogo } from '@terra/schemas';
import { construirCatalogo } from '../domain/catalogo.js';
import type { AlmacenCatalogo, Reloj, RepositorioCarrusel, RepositorioInmuebles } from './puertos.js';

/**
 * Regenera el documento catálogo después de cada cambio del admin.
 * Escribir es raro (lo hace solo el admin) y leer es constante (cada visita): por eso se paga en la escritura.
 */
export class PublicadorCatalogo {
  constructor(
    private readonly inmuebles: RepositorioInmuebles,
    private readonly carrusel: RepositorioCarrusel,
    private readonly catalogo: AlmacenCatalogo,
    private readonly reloj: Reloj,
  ) {}

  async republicar(): Promise<Catalogo> {
    const [todos, ids] = await Promise.all([this.inmuebles.listar(), this.carrusel.leer()]);
    const catalogo = construirCatalogo(todos, ids, this.reloj.ahora());
    await this.catalogo.publicar(catalogo);
    return catalogo;
  }
}
