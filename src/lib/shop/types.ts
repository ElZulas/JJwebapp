export type ShopProduct = {
  id: string;
  sku: string;
  name: string;
  description: string;
  /** Pesos mexicanos (entero) */
  priceMxn: number;
  /** Ruta bajo /public o URL externa (Syscom) */
  imageSrc: string;
  sortOrder: number;
  active: boolean;
  brand?: string;
  stock?: number;
  source?: "demo" | "syscom";
};
