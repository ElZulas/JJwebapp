# Cambios próximos — correos de pedidos

## Correo del cliente (`customerEmail`)

- Cada pedido nuevo guarda el correo del usuario **Firebase Auth** al crear el pedido (prioridad sobre un campo enviado por el cliente).
- La tienda muestra ese correo en **Mis pedidos** y el detalle del pedido lo expone por API.

## Correo cuando el pedido queda entregado

- Implementación actual: Resend desde Next (`src/lib/mail/order-emails.ts` y `POST /api/admin/orders/[orderId]/deliver`).
- Implementación anterior archivada: Cloud Function **`notifyOrderDelivered`** (`archivo/functions/src/index.ts`).
- Se dispara al actualizar `orders/{orderId}` cuando el pedido **pasa a entregado** (`delivered: true`, o `status === 'delivered'` si se usa ese campo).
- Envío vía **Resend** (HTML). Tras enviar bien, se escribe **`deliveryEmailSentAt`** para evitar correos duplicados.

### Pendiente en infra / deploy

1. Cuenta en [Resend](https://resend.com), dominio y remitente verificados.
2. Firebase CLI (`firebase login`, `firebase use <tu-proyecto>`).
3. Crear secreto de la función:
   ```bash
   firebase functions:secrets:set RESEND_API_KEY
   ```
4. Opcional — remitente (si no usas solo el default de prueba Resend):
   ```bash
   firebase deploy --only functions --params='DELIVERY_MAIL_FROM="JJ Hermanos <notificaciones@tudominio.com>"'
   ```
5. Compilar y desplegar funciones desde el repo:
   ```bash
   cd functions && npm ci && npm run build && cd .. && firebase deploy --only functions
   ```

### Notas

- **Pedidos antiguos** sin `customerEmail` en Firestore no recibirán el correo; revisar logs de la función si hace falta backfill manual del campo.
- Next.js **no** detecta solo cambios hechos en la consola de Firestore; por eso el correo depende de esta función desplegada y activa.


npm run shop:prepare-firestore


npm run syscom:sync
npm run shop:export-snapshot