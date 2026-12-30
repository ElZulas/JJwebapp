# EXPRIENCIAS — JJ Hermanos (JJwebapp)

Registro de lo construido, aprendizajes y decisiones técnicas del proyecto. Complementa `docs/DOCUMENTACION_DEL_SITIO.md`, `docs/TECNOLOGIAS_Y_OBJETIVOS.md` y `docs/CAMBIOS_PROXIMOS.md`.

---

## 1. Origen y objetivo del proyecto

- **Migración** de un sitio web estático (respaldado en `archivo/legacy-static/`) a una aplicación moderna con **Next.js 16 (App Router)**, **React 19**, **TypeScript** y **Tailwind CSS**.
- Objetivo de negocio: canal digital para **JJ Hermanos** — landing de marca, contacto, **tienda en línea** (videovigilancia y equipos vía catálogo Syscom), **cuenta de usuario**, **pedidos** y **pagos con PayPal**.
- Orientación a **deploy en Vercel** + **Firebase** (Auth, Firestore, Analytics) sin montar servidores propios.

---

## 2. Lo que se construyó (por áreas)

### 2.1 Sitio público / marketing

- **Landing** (`/`) con bloques: hero, servicios, proceso (“fácil”), sobre nosotros, testimonios, contacto.
- **Animaciones** con Framer Motion (blobs ambientales, stagger en secciones).
- **Formulario de contacto** → `POST /api/lead` → colección Firestore `leads`.
- **Footer** y shell global reutilizable (`site-shell`, `site-footer`).
- **Modo oscuro** con `next-themes` y toggle de tema.
- **Teaser de tienda** en portada usando snapshot local (sin lecturas Firestore ni llamadas Syscom en home).

### 2.2 Autenticación y cuenta

- **Firebase Auth** (email + contraseña) en cliente.
- Rutas: `/cuenta/entrar`, `/cuenta/verificar`, `/cuenta/perfil`.
- **`AuthContext`** para sesión en toda la UI.
- Gates de acceso: tienda y cuenta exigen sesión; opcionalmente **correo verificado** (`ALLOW_UNVERIFIED_SHOP` solo para dev).
- **Sincronización de perfil** → `POST /api/cuentas/sync` → colección `cuentas`.
- **Recuperación dev**: marcar email verificado con secreto (`/api/cuentas/recovery/mark-email-verified`).
- Validación de tokens en servidor con **Firebase Admin SDK** (`getShopUidFromRequest`).

### 2.3 Tienda y catálogo

- Página **`/tienda`**: listado, filtros por subcategoría Syscom, carrito en localStorage, checkout.
- **Precios siempre desde servidor** (Firestore o fallback); el cliente no define montos.
- **Mis pedidos** integrado en la tienda: listado, detalle, estados, reintento de pago PayPal, solicitud de cancelación.
- Estados de pedido: `awaiting_payment`, `paid`, `cancelled`, `delivered`, etc.
- **`customerEmail`** guardado al crear pedido (prioridad: email del token Auth).

#### Fuentes de catálogo (cadena de fallback)

| Modo | Comportamiento |
|------|----------------|
| `firestore` | Solo Firestore |
| `auto` (default) | Firestore → si vacío o cuota → snapshot JSON → Syscom API en vivo |
| `snapshot` | Archivo local `src/data/shop-catalog.snapshot.json` |
| `syscom` | Emergencia: API Syscom directa (sin depender de Firestore) |
| `demo` | Productos demo si no hay Admin ni Syscom |

- **Caché** de catálogo 15 min (`SHOP_CACHE_SECONDS=900`) para no agotar cuota Firestore.
- Límites configurables: `SHOP_CATALOG_MAX`, `SHOP_ORDERS_LIST_MAX`.

### 2.4 Integración Syscom (catálogo B2B)

- OAuth con **`SYSCOM_CLIENT_ID`** + **`SYSCOM_CLIENT_SECRET`** (developers.syscom.mx), **no** usuario/contraseña de portal.
- Módulo `src/lib/syscom/`: auth, HTTP, productos, sync a Firestore.
- **Margen de precio** configurable (`SYSCOM_PRICE_MARGIN`, ej. 1.15 = +15%).
- Sync por categoría, marca, búsqueda o IDs concretos (`SYSCOM_SYNC_CATEGORIA=22` = Videovigilancia).
- Scripts: `npm run syscom:sync`, `npm run syscom:health`.
- API protegida: `POST /api/syscom/sync` (cabecera `X-Syscom-Sync-Secret`).
- Productos en Firestore con `source: "syscom"`, IDs tipo `syscom-{producto_id}`.

### 2.5 PayPal

- REST API server-side (`src/lib/paypal/rest.ts`): crear orden, captura en MXN.
- SDK cliente **`@paypal/react-paypal-js`**: botones en tienda y en pedidos pendientes.
- Flujo: carrito → `POST /api/shop/orders` → `POST /api/paypal/create-order` → aprobación → `POST /api/paypal/capture-order` → estado `paid` en Firestore.
- **Checkout batch**: varios pedidos en un solo pago (`create-batch`, colección `checkout_batches`).
- Retorno navegador: `/tienda/pago/return`.
- Sandbox configurado (`PAYPAL_ENV=sandbox`); live documentado para fase posterior.
- **Webhook PayPal**: planificado, aún no sustituye por completo la captura vía navegador.

### 2.6 Correos (Resend)

Dos caminos implementados (elegir según plan Firebase):

1. **Desde Next.js / Vercel** (sin plan Blaze):
   - `RESEND_API_KEY`, notificaciones admin al crear/pagar/cancelar pedido.
   - `POST /api/admin/orders/{id}/deliver` marca entregado y encola correos cliente + admin.

2. **Cloud Functions** (`archivo/functions/`, archivadas; producción usa Resend en Vercel):
   - `notifyOrderDelivered`: trigger al pasar `delivered: true`.
   - `notifyAdminOrderActivity`: cambios relevantes en `orders`.
   - Secreto `RESEND_API_KEY` vía Firebase Secrets.

- Campo **`deliveryEmailSentAt`** evita correos duplicados al cliente.

### 2.7 Backend, datos e infra

- **Firestore** como fuente de verdad de tienda: `products`, `orders`, `checkout_batches`, `cuentas`, `leads`.
- **Firebase Admin** en Next: path local al JSON en dev, JSON en una línea en Vercel (`FIREBASE_SERVICE_ACCOUNT_KEY`).
- **Prisma + SQLite** en paralelo (`/api/health/db`): preparado para evolución a Postgres; la tienda activa **no** usa Prisma para pedidos/catálogo.
- Health checks: `/api/health/db`, `/api/health/firebase-admin`.
- **Firebase Analytics** en cliente.
- **`firebase.json`** + carpeta `archivo/functions/` si algún día se vuelven a desplegar funciones.

### 2.8 Scripts operativos

| Script | Para qué |
|--------|----------|
| `npm run syscom:sync` | Importar/actualizar catálogo Syscom → Firestore |
| `npm run syscom:health` | Probar credenciales OAuth Syscom |
| `npm run shop:export-snapshot` | Exportar catálogo a JSON local (fallback sin cuota) |
| `npm run shop:prepare-firestore` | Checklist tras recuperar cuota Firebase |
| `npm run shop:remove-demo` | Quitar productos demo de Firestore |
| `npm run shop:backfill-delivered` | Rellenar `delivered: false` en pedidos viejos |

### 2.9 Documentación interna creada

- `README.md` — arranque y visión general.
- `docs/DOCUMENTACION_DEL_SITIO.md` — stack, rutas, APIs, Firestore.
- `docs/TECNOLOGIAS_Y_OBJETIVOS.md` — roadmap 4 meses, hitos semanales, beneficios de negocio.
- `docs/CAMBIOS_PROXIMOS.md` — correos y notas de Functions archivadas.
- `.env.example` — plantilla completa de variables (sin secretos reales).

---

## 3. Aprendizajes y experiencias

### 3.1 Firebase y cuotas

- El **plan gratuito de Firestore** tiene límites de lectura/escritura; agotar cuota tumba la tienda si solo dependes de Firestore.
- **Solución aprendida**: cadena `auto` → snapshot local → Syscom en vivo; caché de 15 min; teaser en home sin lecturas.
- Tras recuperar cuota: `shop:prepare-firestore` + volver a `SHOP_CATALOG_SOURCE=auto`.
- Cada sync Syscom **escribe** en Firestore: limitar `SYSCOM_SYNC_MAX_PAGES` para no quemar cuota.

### 3.2 Syscom / OAuth

- La API de developers.syscom.mx usa **Client ID + Secret**, no credenciales de login web.
- Token OAuth con caché en memoria en el servidor (`syscomGetAccessToken`).
- Categoría 22 = Videovigilancia; subcategorías se cargan para filtros en tienda.
- Imágenes y precios vienen del proveedor; el margen se aplica al publicar en Firestore.

### 3.3 Seguridad en tienda

- **Nunca confiar en precios del cliente**: siempre resolver producto en servidor al crear pedido.
- APIs de tienda y PayPal exigen **Bearer** (Firebase ID token).
- Secretos por cabecera para operaciones sensibles: sync Syscom, marcar entregado, recovery email.
- JSON de cuenta de servicio en **`.gitignore`**; en Vercel el JSON va en variable de entorno.
- `.env` real **no debe subirse a Git** (PayPal, Syscom, Firebase, etc.).

### 3.4 PayPal en México

- Moneda **MXN**, locale **es-MX**, `shipping_preference: NO_SHIPPING`.
- Flujo sandbox probado; producción requiere `NEXT_PUBLIC_APP_URL` correcta para return/cancel.
- Riesgo conocido: si el usuario cierra el navegador tras pagar, la captura puede fallar → **webhook** como siguiente paso crítico.

### 3.5 Correos: Vercel vs Firebase Functions

- **Resend en Vercel** evita plan Blaze de Firebase para notificaciones básicas.
- **Functions** siguen siendo útiles si se marca `delivered` directo en consola Firestore (Next no ve ese cambio).
- Pedidos antiguos sin `customerEmail` no reciben correo de entrega — hay que backfill manual si hace falta.

### 3.6 Next.js App Router

- Rutas API en `src/app/api/**` como backend ligado al frontend.
- `unstable_cache` + tags para catálogo sin martillar Firestore.
- Componentes cliente solo donde hace falta (auth, carrito, PayPal, formularios).

### 3.7 UX y operación

- Mensajes de error explícitos: `paypal_not_configured`, `email_not_verified`, `firebase_admin_not_configured`.
- Folios de pedido legibles para soporte (`formatOrderLabel`).
- Cancelación con flujo “solicitud en revisión” para pedidos ya pagados.
- Marcar entregado vía API admin o consola Firebase (según proceso del taller).

### 3.8 Stack dual (Prisma vs Firestore)

- Prisma quedó como **capa futura** / health check; la tienda viva es **100 % Firestore**.
- Evita confusión: documentar siempre cuál es la fuente de verdad por feature.

---

## 4. Pendiente / siguiente fase (a junio 2026)

- Webhook PayPal en producción (conciliación sin depender del retorno del navegador).
- PayPal **live** con tráfico controlado.
- Desplegar Cloud Functions + dominio verificado en Resend (si se elige ese camino).
- Segunda pasarela: Mercado Pago u OXXO (solo planificado en `docs/TECNOLOGIAS_Y_OBJETIVOS.md`).
- Privacidad, cookies/consentimiento, Analytics con embudos.
- Dominio HTTPS en producción y variables en Vercel alineadas con `.env.example`.
- Migrar tienda a Postgres **fuera de alcance** salvo decisión explícita.

---

## 5. Comandos que más se usaron

```bash
npm install
npm run dev                    # http://localhost:3000
npm run syscom:sync            # Catálogo Syscom → Firestore
npm run shop:export-snapshot   # Fallback local
npm run shop:prepare-firestore # Tras recuperar cuota Firebase
npm run build && npm run start # Producción local
```

---

## 6. Resumen en una frase

Se pasó de una web estática a una **tienda Next.js + Firebase** con catálogo Syscom, pagos PayPal, cuenta de usuario, pedidos trazables, fallbacks ante cuota Firestore y correos vía Resend — con documentación y scripts para operar el catálogo sin depender solo de la consola.

---

*Documento generado a partir del estado del repo y la documentación existente. Actualizar cuando cierre un hito importante (PayPal live, webhooks, segunda pasarela, etc.).*
