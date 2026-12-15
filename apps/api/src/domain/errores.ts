/** Errores del dominio. La capa HTTP los traduce a códigos de estado; aquí no se conoce HTTP. */
export abstract class ErrorDominio extends Error {
  abstract readonly codigo: string;
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

export class NoEncontrado extends ErrorDominio {
  readonly codigo = 'NO_ENCONTRADO';
}

export class ReglaDeNegocio extends ErrorDominio {
  readonly codigo = 'REGLA_DE_NEGOCIO';
}

export class DatosInvalidos extends ErrorDominio {
  readonly codigo = 'DATOS_INVALIDOS';
  constructor(
    mensaje: string,
    readonly detalles: { campo: string; mensaje: string }[] = [],
  ) {
    super(mensaje);
  }
}

export class NoAutorizado extends ErrorDominio {
  readonly codigo = 'NO_AUTORIZADO';
}
