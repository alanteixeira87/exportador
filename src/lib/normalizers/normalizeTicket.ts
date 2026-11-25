import { normalizeText } from "./normalizeText";

export function normalizeTicket(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value).toString();
  }

  // "#123456" é erro de digitação comum na planilha recebida: vale só a numeração
  const ticket = normalizeText(value).replace(/[\s#]+/g, "");
  return ticket.replace(/\.0+$/, "").trim();
}
