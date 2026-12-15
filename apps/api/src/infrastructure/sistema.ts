import { randomUUID } from 'node:crypto';
import type { GeneradorIds, Reloj } from '../application/puertos.js';

export const relojSistema: Reloj = { ahora: () => new Date() };
export const generadorIdsCrypto: GeneradorIds = { uuid: () => randomUUID() };
