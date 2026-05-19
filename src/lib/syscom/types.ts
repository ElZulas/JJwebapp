export type SyscomPrecios = {
  precio_lista?: string | number;
  precio_especial?: string | number;
  precio_descuento?: string | number;
  precio_descuentos?: string | number;
};

export type SyscomProductCategoryRef = {
  id: string | number;
  nombre?: string;
};

export type SyscomProductListItem = {
  producto_id: string | number;
  modelo?: string;
  total_existencia?: number;
  titulo?: string;
  marca?: string;
  img_portada?: string;
  link?: string;
  descripcion?: string;
  precios?: SyscomPrecios;
  categorías?: SyscomProductCategoryRef[];
  imagenes?: { orden?: number; url?: string }[];
};

export type SyscomProductSearchResponse = {
  cantidad?: number;
  pagina?: number;
  paginas?: number;
  productos?: SyscomProductListItem[];
};

export type SyscomCategory = {
  id: string;
  nombre: string;
  nivel?: number;
};

export type SyscomSubcategory = {
  id: string;
  nombre: string;
  nivel?: string | number;
};

export type SyscomCategoryDetail = {
  id: string;
  nombre: string;
  nivel?: string | number;
  subcategorías?: SyscomSubcategory[];
};

export type SyscomTokenResponse = {
  token_type: string;
  expires_in: number;
  access_token: string;
};
