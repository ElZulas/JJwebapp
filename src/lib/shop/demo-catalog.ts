import type { ShopProduct } from "./types";

/** Catálogo demo (fuente de verdad para poblar Firestore con merge). */
export const DEMO_CATALOG: Omit<ShopProduct, "id">[] = [
  {
    sku: "svc-ssd-512",
    name: "Instalación SSD 512 GB",
    description:
      "Migración o instalación de disco SSD; respaldo básico sugerido antes del servicio (demo).",
    priceMxn: 890,
    imageSrc: "/assets/icon-flash.png",
    sortOrder: 10,
    active: true,
  },
  {
    sku: "svc-ram-16",
    name: "Upgrade RAM 16 GB",
    description:
      "Actualización de memoria compatible con tu equipo; cotización final según modelo (demo).",
    priceMxn: 1290,
    imageSrc: "/assets/icon-desktop.png",
    sortOrder: 20,
    active: true,
  },
  {
    sku: "svc-laptop-clean",
    name: "Mantenimiento laptop",
    description:
      "Limpieza térmica, revisión de disco y actualización de sistema operativo si aplica (demo).",
    priceMxn: 649,
    imageSrc: "/assets/icon-laptop.png",
    sortOrder: 30,
    active: true,
  },
  {
    sku: "svc-tablet-glass",
    name: "Revisión tableta / táctil",
    description: "Diagnóstico de pantalla táctil y puerto de carga; cotización de refacción aparte (demo).",
    priceMxn: 349,
    imageSrc: "/assets/icon-tablet.png",
    sortOrder: 40,
    active: true,
  },
];
