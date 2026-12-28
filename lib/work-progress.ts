export const kinds = {
  book: "Livro", manga: "Mangá", comic: "HQ", light_novel: "Light novel", other: "Outros",
} as const;
export const units = {
  page: { label: "Páginas", position: "Página", one: "página", many: "páginas", article: "a" },
  chapter: { label: "Capítulos", position: "Capítulo", one: "capítulo", many: "capítulos", article: "o" },
  volume: { label: "Volumes", position: "Volume", one: "volume", many: "volumes", article: "o" },
} as const;
export type Kind = keyof typeof kinds;
export type Unit = keyof typeof units;
export function kindOf(value: unknown): Kind {
  return typeof value === "string" && Object.hasOwn(kinds,value) ? value as Kind : "book";
}
export function unitOf(value: unknown): Unit {
  return typeof value === "string" && Object.hasOwn(units,value) ? value as Unit : "page";
}
export function progressText(unit: Unit | undefined, current: number, total = 0) {
  return units[unit ?? "page"].position + " " + current + (total ? " de " + total : "");
}
export function amountText(unit: Unit | undefined, count: number) {
  const u = units[unit ?? "page"];
  return count + " " + (count === 1 ? u.one : u.many);
}
export function untilText(unit: Unit | undefined, end?: number) {
  const u = units[unit ?? "page"];
  return end == null ? "" : " · até " + u.article + " " + u.one + " " + end;
}
export function progressFields(kind: Kind = "book", unit: Unit = "page", stored = false): { work_kind?: Kind; progress_unit?: Unit } {
  if (!stored && kind === "book" && unit === "page") return {};
  return { work_kind: kind, progress_unit: unit };
}
