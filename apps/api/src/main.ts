import { cargarConfig } from './config.js';
import { crearAdaptadores, crearCasosDeUso } from './contenedor.js';
import { construirApp } from './http/app.js';

const config = cargarConfig();
const adaptadores = await crearAdaptadores(config);
const app = await construirApp({ config, casos: crearCasosDeUso(adaptadores), adaptadores });

// Cloud Run envía SIGTERM antes de apagar la instancia: cerramos limpio.
for (const senal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(senal, () => {
    app.log.info(`${senal} recibido, cerrando`);
    app.close().then(() => process.exit(0), () => process.exit(1));
  });
}

await app.listen({ port: config.PORT, host: config.HOST });
