const numberFormat = new Intl.NumberFormat("ru-RU");

export function formatCount(value: number): string {
  return numberFormat.format(value).replace(/\u00a0/g, " ");
}
