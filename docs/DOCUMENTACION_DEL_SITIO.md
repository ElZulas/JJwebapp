# Documentación del sitio — JJ Hermanos

Resumen de **qué incluye el proyecto**, **tecnologías** y **piezas conectadas**. La versión web estática anterior del sitio sigue en `archivo/legacy-static/` solo como respaldo.

---

## Stack tecnológico

| Capa | Tecnología | Notas |
|------|------------|--------|
| Framework | **Next.js 16** (App Router) | Rutas en `src/app/`, APIs en `src/app/api/` |
| Lenguaje | **TypeScript 5.x** | Modo strict |
| UI | **React 19**, **Tailwind CSS 3** | Componentes reutilizables (`src/components/`) |
| Animación | **Framer Motion** | Hero, blobs, transiciones donde aplica |
| Validación API | **Zod 4** | Cuerpos de pedidos y payloads |
| Utilidades CSS | **clsx** | Clases condicionales |

### Backend / datos en la app Next

| Uso | Tecnología |
|-----|------------|
| Autenticación cliente | **Firebase Auth** (SDK web `firebase`) |
| Servidor (Admin SDK) | **firebase-admin** — Firestore, verificación de ID tokens |
| Catálogo y pedidos en prod | **Cloud Firestore** (colecciones `products`, `orders`, etc.) |
| ORM / DB local | **Prisma 6** + **SQLite** en desarrollo (`DATABASE_URL=file:./dev.db`) |
| Pagos | **PayPal REST** (fetch a la API de PayPal; credenciales por env) |

Los modelos Prisma (`Product`, `Order`, `Payment`, …) preparan **evolución** hacia Postgres en producción; la **tienda activa** lee precios y guarda pedidos principalmente en **Firestore**, no en Prisma.

### Infraestructura adicional (fuera del repo Next)

| Pieza | Ubicación | Función |
|-------|-----------|---------|
| **Firebase Cloud Functions** | carpeta `archivo/functions/` | Código archivado. En producción los correos salen por Resend desde las rutas de Next en Vercel (ver `docs/CAMBIOS_PROXIMOS.md`) |
| **firebase.json** | raíz | Config de deploy de funciones |

### Herramientas de desarrollo

- **ESLint** + `eslint-config-next`
- **PostCSS** + **Autoprefixer**
- **tsx** — scripts Node/TS (p. ej. backfill de pedidos)

---

## Páginas y rutas (App Router)

| Ruta | Descripción |
|------|-------------|
| `/` | Landing: hero, servicios, proceso, sobre/nosotros, testimonios, contacto |
| `/cuenta/entrar` | Inicio de sesión / registro (Firebase email + contraseña) |
| `/cuenta/verificar` | Flujo para verificación de correo |
| `/tienda` | Catálogo, carrito, creación de pedidos (requiere sesión según configuración) |
| `/tienda/pago/return` | Retorno tras flujo PayPal |

Layout global: `src/app/layout.tsx` (fuentes, shell del sitio, providers de auth).

---

## API routes (`src/app/api/`)

| Endpoint | Método | Rol |
|----------|--------|-----|
| `/api/health/db` | GET | Comprueba conexión Prisma / DB |
| `/api/lead` | POST | Formulario de contacto → guarda en Firestore `leads` si hay Admin configurado |
| `/api/products` | GET | Lista productos (Firestore / catálogo) |
| `/api/cuentas/sync` | POST | Sincroniza perfil en colección `cuentas` |
| `/api/cuentas/recovery/mark-email-verified` | POST | Recuperación/dev: marcar email verificado (secreto en cabecera) |
| `/api/shop/orders` | POST | Crear pedido desde líneas del carrito (precios desde Firestore) |
| `/api/shop/orders/mine` | GET | Pedidos del usuario autenticado |
| `/api/shop/orders/[orderId]` | GET | Detalle de un pedido (dueño del token) |
| `/api/paypal/create-order` | POST | Inicia checkout PayPal para un pedido |
| `/api/paypal/create-batch` | POST | Checkout agrupado de varios pedidos |
| `/api/paypal/capture-order` | POST | Captura tras aprobación PayPal |

La mayoría de rutas “de tienda” y PayPal exigen **Bearer** con ID token de Firebase y, según flags, **email verificado**.

---

## Firestore (colecciones usadas en código)

- **`products`** — Catálogo (SKU como id de documento en parte del flujo); puede sembrarse con productos demo si está vacío.
- **`orders`** — Pedidos: líneas snapshot, totales, `userId`, `customerEmail`, PayPal (`orderId`, `captureId`), `delivered`, `deliveredAt`, `deliveryEmailSentAt`, etc.
- **`checkout_batches`** — Pagos combinados (varios pedidos → un `paypalOrderId`).
- **`cuentas`** — Perfil ligado al `uid` de Auth.
- **`leads`** — Mensajes del formulario de contacto.

---

## Autenticación y reglas de negocio (resumen)

- Cliente: `AuthContext` + `firebase/auth` (`src/lib/firebase/auth-client.ts`, `src/components/auth/auth-context.tsx`).
- Servidor: `getShopUidFromRequest` / helpers en `src/lib/auth/request-user.ts` validando el JWT con Admin SDK.
- Tienda puede exigir correo verificado (configurable por variables de entorno; ver `.env.example`).

---

## PayPal

- Configuración: `src/lib/paypal/config.ts` (`PAYPAL_ENV`, client id/secret).
- URLs de retorno/cancelación usan `NEXT_PUBLIC_APP_URL` en producción.
- Webhooks documentados en README como mejora futura; la captura actual puede depender del flujo en navegador.

---

## Scripts npm (raíz)

| Script | Uso |
|--------|-----|
| `npm run dev` | Servidor de desarrollo Next |
| `npm run build` / `npm run start` | Producción |
| `npm run lint` | ESLint |
| `prisma:*` | Generate, migrate, Studio |
| `npm run shop:backfill-delivered` | Rellenar `delivered: false` en pedidos antiguos (ver comentarios en `.env.example`) |

En `archivo/functions/`: `npm run build`, `npm run deploy` (con Firebase CLI). No hace falta para el deploy actual en Vercel.

---

## Variables de entorno (referencia)

Lista detallada y placeholders en **`.env.example`**: Firebase web, credenciales de servicio, PayPal, URL pública, flags de correo no verificado, secretos de recuperación, etc. **No** subir `.env` real al repositorio.

---

## Deploy orientativo

- **App Next:** encaja bien en **Vercel** (o cualquier Node que ejecute `next build` / `next start`).
- **Firestore + Auth:** proyecto **Firebase**.
- **Correos de pedidos:** Resend desde las APIs de Next en Vercel (`src/lib/mail/`). Las Cloud Functions quedaron en `archivo/functions/`.

---

## Contenido visible en la landing (bloques)

- Hero principal  
- Sección de servicios  
- “Fácil / proceso”  
- Sobre la empresa (split)  
- Testimonios  
- Contacto (formulario → API `lead`)  
- Pie de página global (`site-footer`)  

La **tienda** es una vista aparte con carrito, autenticación y listado de pedidos.

---

*Última revisión alineada con el árbol `src/` y dependencias del `package.json`. Funciones archivadas en `archivo/functions/`.*
