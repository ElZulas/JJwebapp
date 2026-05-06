export type ShopProduct = {
  id: string;
  sku: string;
  name: string;
  description: string;
  /** Pesos mexicanos (entero) */
  priceMxn: number;
  /** Ruta bajo /public */
  imageSrc: string;
  sortOrder: number;
  active: boolean;
};
