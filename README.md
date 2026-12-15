# TERRA · Ventas inmobiliarias

Plataforma web de TERRA (Medellín): sitio público de inmuebles + panel de administración.

## Stack

| Capa | Tecnología |
|---|---|
| Monorepo | npm workspaces · Node 22 (`.nvmrc`) · TypeScript estricto |
| `packages/schemas` | Zod 4: contrato compartido API ↔ front (formatos, validación, tipos) |
| `apps/api` | Fastify 5 · arquitectura hexagonal · firebase-admin · sharp |
| `apps/web` | Vite 8 · React 19 · React Router 7 · TanStack Query · react-hook-form |
| Persistencia | Firestore (producción) · JSON en disco (desarrollo) |
| Fotos | Cloud Storage (producción) · disco local (desarrollo) |
| Auth admin | Firebase Auth + custom claim `admin` (producción) · login local HMAC (desarrollo) |

## Arranque local

```bash
nvm use                      # Node 22
npm install
cp apps/api/.env.example apps/api/.env   # completa DEV_ADMIN_PASSWORD (≥10) y DEV_AUTH_SECRET (≥32)
npm run seed -w @terra/api   # 6 inmuebles de ejemplo con fotos
npm run dev                  # API en :3000 y web en http://localhost:5173
```

El panel está en `/admin` (credenciales: las de `apps/api/.env`). Los datos locales viven en `apps/api/.data/` (ignorado por git).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | API + web con recarga |
| `npm run check` | typecheck + lint + tests |
| `npm run build` | build de API (tsup) y web (vite) |
| `npm audit` | debe dar 0 vulnerabilidades |
| `npm run seed -w @terra/api` | datos de ejemplo (solo modo memoria) |

## Arquitectura de la API (hexagonal)

```
apps/api/src
├── domain/          Entidad Inmueble, catálogo, errores. Sin dependencias externas.
├── application/     Puertos (interfaces) y casos de uso. Valida entradas con @terra/schemas.
├── infrastructure/  Adaptadores: memoria/Firestore, disco/Cloud Storage, sharp, Firebase/dev auth.
├── http/            Fastify: rutas, autenticación, mapeo de errores.
└── contenedor.ts    Composition root: elige adaptadores según la configuración.
```

ESLint impide que `domain` y `application` importen infraestructura, HTTP o frameworks.

### Modelo en Firestore

| Documento | Contenido |
|---|---|
| `inmuebles/{id}` | Datos públicos, fotos embebidas, historial de estados |
| `inmuebles_internos/{id}` | Propietario, dirección, documentación (nunca se expone en endpoints públicos) |
| `publico/catalogo` | Catálogo desnormalizado: 1 lectura por visita a la home |
| `configuracion/carrusel` | Orden del carrusel |
| `contadores/inmuebles` | Consecutivo de códigos `TER-###` (transacción) |

Las reglas (`firestore.rules`, `storage.rules`) niegan todo acceso desde clientes: solo la API lee y escribe.

## Seguridad

- Validación Zod en el borde de la aplicación; campos desconocidos rechazados.
- helmet con CSP estricta, HSTS en producción, rate limit global y por login/subida.
- Límite de cuerpo 512 KB; multipart 15 MB y 1 archivo; protección contra prototype poisoning.
- Fotos: se verifica el formato real (jpeg/png/webp), límite de píxeles, se elimina EXIF/GPS y se aplica marca de agua. El original va a almacenamiento privado.
- Admin: token Bearer (sin cookies → sin CSRF), `verifyIdToken` con revocación + claim `admin`. El claim solo se asigna con `npm run asignar-admin -w @terra/api` (script).
- El login de desarrollo está prohibido en `NODE_ENV=production` por validación de configuración.
- Logs con el header `Authorization` redactado. Los datos internos nunca salen en endpoints públicos.

## Pendiente

- Despliegue (Cloud Run + Firebase Hosting), dominio, textos legales, "Quiénes somos" y redes sociales.
- Los adaptadores de Firestore, Cloud Storage y Firebase Auth están escritos pero falta probarlos contra un proyecto real.
