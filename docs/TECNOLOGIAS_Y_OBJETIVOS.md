# JJ Hermanos — tecnologías y objetivos de desarrollo

Documento de referencia para no perder el hilo del stack y del orden sugerido de trabajo.

---

## Tecnologías

Frontend: Next.js (App Router), React 19, TypeScript

Estilos y UI: Tailwind CSS, Framer Motion

Validación: Zod

API backend (misma app Next): rutas en `src/app/api/**`

Backend / datos principales — Firebase:

Cloud Firestore — catálogo (`products`), pedidos (`orders`) y estado del flujo de compra (precios desde servidor, líneas del carrito persistidas ahí).

Firebase Authentication — sesión en cliente y `userId` ligado a pedidos.

Firebase Analytics — métricas en web (según configuración actual).

Firebase Admin SDK — Next y scripts: lectura/escritura segura en Firestore, sincronización de cuenta, etc.

Cloud Functions — triggers sobre documentos Firestore (p. ej. correos), secretos configurados en Firebase.

Email: Resend (consumido desde Cloud Functions)

Pagos: PayPal, Mercado Pago empresarial, OXXO (API REST: crear/capturar órdenes; campos relacionados también en documentos Firestore donde aplique).

En el mismo repo (paralelo, no sustituye a Firestore en la tienda): Prisma + SQLite local vía `DATABASE_URL` (`prisma/schema.prisma`, chequeo `/api/health/db`). README histórico habla de Postgres; el camino vivo de tienda pedidos/catalogo es Firebase.

Utilidades: `clsx`; scripts con `tsx`

Calidad: ESLint + `eslint-config-next`

Deploy (orientación típica): Vercel (Next + rutas API) + proyecto Firebase (Auth, Firestore, Functions).

Seguridad: reglas de Firestore y secretos bien configurados; no versionar ni compartir JSON de cuenta de servicio — usar variables de entorno / secretos del hosting.
---

## Objetivos de desarrollo (orden sugerido: del inicio al cierre de producto)

1. **Definir alcance** — Qué hace el sitio (marca, tienda, cuenta, contacto) y qué queda fuera de la primera versión.
2. **Esqueleto Next.js** — App Router, layout global, páginas base, assets y tipografía coherentes con la marca.
3. **Estilos y UI** — Tailwind, componentes reutilizables (botones, contenedores, footer), animaciones ligeras con Framer Motion donde aporte.
4. **Contenido estático / marketing** — Home (hero, servicios, testimonios, contacto, etc.) hasta que la parte «brochure» esté lista.
5. **Entorno y configuración** — `.env`, claves públicas Firebase, proyecto y emuladores si los usamos, `npm run dev` estable.
6. **Datos en Firebase** — Colecciones y documentos coherentes (`products`, `orders`, campos PayPal/delivery si aplica), reglas de seguridad de Firestore, índices si hacen falta consultas compuestas; que el servidor sea la fuente de verdad para precios y creación de pedidos.
7. **Catálogo y tienda** — Listados desde Firestore/API, página tienda, flujo carrito → pedido con `userId` de Auth.
8. **Firebase en cliente** — SDK configurado de forma segura, auth (entrar / verificar correo), contexto de usuario en la UI.
9. **Firebase Admin en Next** — Operaciones solo servidor contra Firestore (`orders-service`, catálogo, APIs de cuenta) sin exponer claves de servicio al navegador.
10. **PayPal** — Crear orden, captura, retorno; estado reflejado en Firestore; webhook en backend cuando toque cerrar conciliación servidor-servidor.
11. **Cloud Functions** — Código archivado en `archivo/functions/`. En producción los correos salen por Resend desde Vercel.
12. **Panel / cuenta** — «Mis pedidos», lectura de órdenes por usuario desde Firestore, mensajes claros, flujo post-pago.
13. **Producción** — Proyecto Firebase en producción (reglas revisadas), variables en Vercel/hosting, dominio HTTPS, revisar cuotas/límites de Firestore y Functions.
14. **Observabilidad y calidad** — Analytics, logs (Functions / consola Firebase), pruebas de checkout y auth.
15. **Cierre de v1** — Privacidad/cookies si hay analytics, rendimiento (imágenes, lazy load), accesibilidad básica, documentación de despliegue y backups/export si aplica.

---

## Alcance esperado próximos 4 meses

Visión práctica de lo que debería quedar cerrado como producto usable en producción, alineado con el estado actual del repo (sitio Next, tienda Firestore, PayPal ya cableado en flujo, Functions para correos, cuenta y «Mis pedidos»). Las fechas son orientativas por mes corrido desde el momento en que empiece el sprint; ajústenlas al calendario real del equipo.

Mes 1 — Base lista para producción

Sitio público estable (landing, contacto/leads si aplica). Tienda: catálogo real o semilla gestionado en Firestore, carrito → pedido con usuario autenticado y correo verificado. Despliegue en Vercel + proyecto Firebase de producción, variables de entorno documentadas y dominio HTTPS. Reglas de Firestore revisadas (lectura catálogo, escritura solo vía servidor u operaciones permitidas por rol). Smoke tests manuales de registro, login y creación de pedido.

Mes 2 — Pagos y postventa núcleo

Flujo PayPal end-to-end en sandbox y luego live: crear orden, retorno al sitio, captura y orden `paid` en Firestore coherentes con «Mis pedidos». Webhook de PayPal en backend para conciliar/disputas y no depender solo del retorno del navegador (recomendado antes de alto tráfico). Cloud Functions y Resend funcionando para notificación de pedido entregado (ya encaminado en el repo). Ajustes de copy y errores claros ante `paypal_not_configured` u otros fallos.

Mes 3 — Operación y segunda pasarela (uno de los dos o ambos ligero)

Mercado Pago empresarial u OXXO: al menos una vía alternativa de pago definida por negocio, integración mínima viable y campos en `orders`/documentación interna coherentes con el método elegido (si MVP es solo efectivo/remisión, dejar PayPal estable y documentar el alcance). Panel operativo liviano opcional (página interna muy restringida o solo consola Firebase) para marcar envíos y `delivered` sin errores.

Mes 4 — Pulido + confianza

Analytics y revisión de embudos simples (Firebase Analytics u otra fuente definida). Rendimiento core (imágenes, LCP razonable en home y tienda). Aviso de privacidad / tratamiento de datos y consentimiento donde toque analytics. Checklist legal mínimo comercial. Rutina de backup o exportación de datos críticos (pedidos/catálogo) según volumen esperado.

### Desglose por semana (4 semanas por mes)

Cada objetivo mensual de arriba repartido en cuatro entregas semanales. Alineado con el calendario de hitos más abajo en este documento.

#### Mes 1 — Base lista para producción

| Semana | Entrega de la semana |
|--------|----------------------|
| **Semana 1** | Congelar alcance v1 del sitio (marca, tienda, cuenta, contacto). Checklist de variables (Firebase, Vercel). Proyecto Firebase de producción creado o validado. Plan de dominio y DNS. |
| **Semana 2** | Sitio público estable: landing y sección de contacto/leads si aplica. Deploy en Vercel conectado al repo; build estable. Documentar `.env` y secretos (sin credenciales en el repositorio). |
| **Semana 3** | Tienda: catálogo real o semilla en Firestore alineado con lo que venderán. Flujo carrito → pedido con usuario autenticado y correo verificado. Reglas de Firestore en producción revisadas (lectura catálogo, escritura solo vía servidor u operaciones permitidas). |
| **Semana 4** | Dominio HTTPS en URL pública. Cierre del mes: landing y tienda navegables; smoke tests manuales de registro, login y creación de pedido. Mini guía «cómo desplegar» y registro de incidencias conocidas. |

#### Mes 2 — Pagos y postventa núcleo

| Semana | Entrega de la semana |
|--------|----------------------|
| **Semana 1** | PayPal en sandbox de punta a punta: crear orden, aprobar pago de prueba, retorno al sitio. Estado `paid` en Firestore coherente con «Mis pedidos». |
| **Semana 2** | Webhook de PayPal en backend: diseño, implementación, validación de firma o idempotencia según documentación oficial. Logs y manejo de casos de error. |
| **Semana 3** | PayPal live en entorno limitado (pocos pedidos reales o equipo interno). Verificar webhook en producción. Notificaciones por correo (Resend en Vercel) probadas: pedido creado, pagado, cancelado y marcado entregado. |
| **Semana 4** | Cierre del mes: flujo PayPal end-to-end estable en producción. Documentar flujo de soporte ante pago fallido o disputa. Revisión de copy y mensajes claros ante `paypal_not_configured` u otros fallos en la UI. |

#### Mes 3 — Operación y segunda pasarela (uno de los dos o ambos ligero)

| Semana | Entrega de la semana |
|--------|----------------------|
| **Semana 1** | Decisión de negocio: Mercado Pago empresarial vs OXXO vs «solo PayPal» documentada. Spike técnico (SDK o API, credenciales de prueba). |
| **Semana 2** | MVP de la segunda pasarela elegida **o** documento de alcance aplazado con fecha. Esquema de campos en `orders` acordado con el método de pago elegido. |
| **Semana 3** | Integración mínima viable en dev/staging. Pruebas con montos de prueba. Confirmar que no se rompe el flujo PayPal existente. |
| **Semana 4** | Cierre del mes: flujo operativo de entrega (`delivered`) sin ambigüedad. Panel operativo liviano opcional (página interna restringida o proceso en consola Firebase) documentado para marcar envíos. |

#### Mes 4 — Pulido + confianza

| Semana | Entrega de la semana |
|--------|----------------------|
| **Semana 1** | Firebase Analytics (u otra herramienta elegida) con eventos clave definidos: vista tienda, inicio checkout, pago completado. Revisión de embudos simples. |
| **Semana 2** | Pase de rendimiento core: imágenes, lazy load, LCP razonable en home y tienda. Correcciones rápidas donde el diagnóstico lo indique. |
| **Semana 3** | Aviso de privacidad y tratamiento de datos. Consentimiento de cookies donde aplique analytics. Checklist legal mínimo comercial acordado con el negocio. |
| **Semana 4** | Cierre del mes: rutina de backup o exportación de pedidos/catálogo según volumen esperado. Checklist final pre-lanzo amplio. Retro del trimestre y backlog post-v1. |

Fuera del alcance de estos 4 meses salvo decisión explícita

Migrar la tienda a Prisma/Postgres como fuente de verdad; reemplazo total de Firebase; app móvil nativa; marketplace multi‑vendedor; inventario tiempo real avanzado; CRM complejo integrado.

Nota sobre prioridad de cobros

Hoy el código prioriza PayPal; Mercado Pago y OXXO figuran como objetivos de stack en tecnologías pero aún no sustituyen al flujo ya implementado. En 4 meses lo esperable es tener PayPal sólido y, si el negocio lo exige, al menos una ruta mexicana lista o claramente acotada a «fase posterior».

---

## Calendario de referencia (hitos por semana)

Ejemplo de arranque en **mayo 2026** y ventana **mayo–agosto 2026** (16 semanas ≈ 4 meses). Si el inicio real es otra fecha, desplazar todo el bloque manteniendo el orden de las semanas.

Mayo 2026

Semana 1 (aprox. 4–10 may): Congelar alcance v1; checklist de variables (Firebase, Vercel); proyecto Firebase prod creado o validado; dominio y DNS planificados.

Semana 2 (aprox. 11–17 may): Deploy Vercel conectado al repo; build estable; `.env` / secrets documentados (sin credenciales en el repo).

Semana 3 (aprox. 18–24 may): Reglas de Firestore en prod revisadas; catálogo en Firestore alineado con lo que venderán; smoke test carrito → pedido con usuario verificado.

Semana 4 (aprox. 25–31 may): Cierre «Mes 1»: landing y tienda navegables en URL pública; registro de incidencias conocidas; mini guía «cómo desplegar» para quien opere.

Junio 2026

Semana 5 (aprox. 1–7 jun): PayPal sandbox end-to-end (crear pedido, aprobar pago de prueba, retorno, `paid` en Firestore y reflejo en «Mis pedidos»).

Semana 6 (aprox. 8–14 jun): Endpoint webhook PayPal diseñado e implementado; validación de firma o idempotencia según doc oficial; logs y casos de error.

Semana 7 (aprox. 15–21 jun): PayPal live en entorno limitado (pocos pedidos reales o equipo interno); verificar webhook en prod; Functions + Resend probados con pedido marcado entregado.

Semana 8 (aprox. 22–28 jun): Cierre «Mes 2»: documentar flujo de soporte ante pago fallido o disputa; revisión de mensajes de error en UI.

Julio 2026

Semana 9 (aprox. 29 jun–5 jul): Decisión negocio: Mercado Pago empresarial vs OXXO vs «solo PayPal» documentado; spike técnico (SDK o API, credenciales de prueba).

Semana 10 (aprox. 6–12 jul): MVP de segunda pasarela o documento de alcance aplazado con fecha; esquema de campos en `orders` acordado con el método elegido.

Semana 11 (aprox. 13–19 jul): Integración mínima en dev/staging; pruebas con montos de prueba; no romper flujo PayPal existente.

Semana 12 (aprox. 20–26 jul): Cierre «Mes 3»: flujo operativo de entrega (`delivered`) sin ambigüedad; opcional mini panel o proceso en consola documentado.

Agosto 2026

Semana 13 (aprox. 27 jul–2 ago): Firebase Analytics (o herramienta elegida) con eventos clave definidos (vista tienda, inicio checkout, pago completado).

Semana 14 (aprox. 3–9 ago): Pase de rendimiento (imágenes, lazy load, LCP); correcciones rápidas en home y tienda.

Semana 15 (aprox. 10–16 ago): Aviso de privacidad y cookies/consentimiento si hay analytics; revisión legal mínima acordada con el negocio.

Semana 16 (aprox. 17–23 ago): Cierre «Mes 4»: rutina de backup/export; checklist final pre‑lanzo amplio; retro y backlog post‑v1.

---

## Beneficios para la empresa

Canal de ventas y servicios abierto las 24 horas: el cliente puede ver catálogo, armar pedido y pagar sin depender solo de horario de mostrador o de que alguien conteste al instante en teléfono o mensajería.

Menos errores operativos: precios y totales salen del servidor y de Firestore; el pedido queda documentado con líneas y montos, lo que reduce malentendidos frente a cotizaciones verbales o capturas sueltas.

Historial y trazabilidad: cada cuenta tiene sus pedidos en «Mis pedidos»; el taller puede alinear estado de pago y entrega en un solo lugar (Firestore), con menos idas y vueltas de «¿ya pagó?», «¿qué llevaba el pedido?».

Comunicación automática al cliente: las Cloud Functions con correo (Resend) al marcar entregado avisan sin que alguien tenga que redactar el mismo mensaje pedido tras pedido; mejora la experiencia y libera tiempo del equipo.

Imagen de marca y confianza: sitio moderno, HTTPS y pasarelas conocidas (PayPal y, a futuro, opciones locales) refuerzan seriedad frente a competidores que solo operan por redes sociales.

Escalado sin infraestructura propia pesada: Firebase y Vercel absorben picos de tráfico con modelo gestionado; no hace falta montar y mantener un servidor físico solo para la web.

Datos para decidir: Analytics y embudos simples permiten ver si la gente llega a la tienda, inicia checkout o abandona; el negocio puede ajustar precios, catálogo o promos con base en hechos, no solo en intuición.

Velocidad de mejora: despliegues frecuentes en Vercel permiten corregir textos, fotos de producto o reglas de negocio en días, no en ciclos largos de «página estática nueva cada seis meses».

Cumplimiento y tranquilidad legal básica: aviso de privacidad y consentimiento donde toque reducen riesgo reputacional y fricción con clientes que preguntan por sus datos.

Resiliencia del cobro: webhook de PayPal y flujos bien definidos disminuyen la dependencia de que el navegador del cliente «vuelva bien» a la página; menos pedidos «pagados en PayPal pero no registrados» en el sistema.

Concentración en el core del negocio: menos tiempo en tareas repetitivas de registro manual y seguimiento disperso; más tiempo en surtido, calidad de servicio y relación con clientes recurrentes.


re_MTv2Ltm5_9ggvUCkHv6atC7qqwqVR6wTx