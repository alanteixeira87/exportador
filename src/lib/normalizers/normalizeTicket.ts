import { normalizeText } from "./normalizeText";

export function normalizeTicket(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value).toString();
  }

  const ticket = normalizeText(value).replace(/\s+/g, "");
  return ticket.replace(/\.0+$/, "").trim();
}
