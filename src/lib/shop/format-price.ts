const fmt = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function formatPriceMxn(amount: number): string {
  return fmt.format(amount);
}
