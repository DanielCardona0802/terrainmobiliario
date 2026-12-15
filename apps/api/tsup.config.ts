import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/main.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  clean: true,
  sourcemap: true,
  // El paquete de esquemas es TypeScript del monorepo: se empaqueta dentro de la API.
  noExternal: ['@terra/schemas'],
});
