## JJ Hermanos — sitio moderno (Next.js)

Este proyecto migra la página a **Next.js + Tailwind** pensando en **deploy** (idealmente **Vercel**) y expansión futura:

- Tienda / catálogo / compras
- Pagos **PayPal** + webhooks
- Persistencia en **PostgreSQL en producción** (dev local con SQLite + Prisma)

La versión estática vieja quedó respaldada en `archivo/legacy-static/`.

Documentación del proyecto: carpeta `docs/`.
Material de archivo (sitio viejo, imágenes sin uso, Cloud Functions no usadas en producción): carpeta `archivo/`.

### Requisitos

- Node.js 22+

### Arranque local

```bash
npm install
npm run prisma:migrate
npm run dev
```

Abre `http://localhost:3000`.

### Base de datos (desarrollo)

Por defecto usa SQLite (`DATABASE_URL` en `.env`). Ver estado rápido:

- `GET /api/health/db`

### Producción / deploy

1. Crea una base Postgres (Neon/RDS/Supabase/etc.).
2. Configura `DATABASE_URL` en el hosting.
3. Ejecuta migraciones:

```bash
npm run prisma:migrate
npm run build
npm run start
```

### PayPal (siguiente fase técnica)

Ya existe el modelo `Payment` como “gancho”. Lo típico es:

- Endpoint `POST /api/paypal/create-order`
- Endpoint `POST /api/paypal/capture-order`
- `POST /api/paypal/webhook` para validar eventos

### Archivos útiles

- App: `src/app/page.tsx`
- APIs: `src/app/api/**`
- Prisma: `prisma/schema.prisma`
