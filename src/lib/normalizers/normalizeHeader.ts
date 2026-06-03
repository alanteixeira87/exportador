import { normalizeText } from "./normalizeText";

export function normalizeHeader(value: unknown): string {
  const text = normalizeText(value);
  if (text === "#") return "#";

  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}
