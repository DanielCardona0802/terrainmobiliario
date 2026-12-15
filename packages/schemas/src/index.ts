import { z } from 'zod';

// Mensajes de validación por defecto en español (API y front).
z.config(z.locales.es());

export * from './formatos.js';
export * from './inmueble.js';
export * from './contacto.js';
