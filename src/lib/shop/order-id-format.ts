export function isHumanOrderId(id: string): boolean {
  return /^JJ-\d{8}-\d{4}$/.test(id);
}

/** Texto para UI y correos (cliente y servidor). */
export function formatOrderLabel(id: string): string {
  if (isHumanOrderId(id)) return id;
  if (id.length <= 12) return id;
  return `${id.slice(0, 8)}…`;
}
