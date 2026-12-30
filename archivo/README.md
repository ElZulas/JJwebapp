# Archivo del proyecto

Aquí está el material que **no usa la tienda en producción**, pero todavía sirve como respaldo o referencia.

| Carpeta | Para qué sirve |
|---------|----------------|
| `legacy-static/` | Sitio HTML/CSS/JS anterior a Next.js. Ábrelo con `index.html`. Incluye las imágenes que ese HTML necesita. |
| `imagenes-sin-uso/` | Imágenes de la marca que la app actual ya no muestra (versiones viejas o capturas que dejaron de usarse). |
| `functions/` | Cloud Functions de Firebase para correos. El plan actual envía avisos con Resend desde Vercel, sin plan Blaze. Se conserva por si más adelante se reactiva. |

La aplicación viva está en `src/`, `public/`, `scripts/` y `prisma/`.
