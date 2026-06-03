export function normalizeText(value: unknown): string {
  let text = "";

  if (value === null || value === undefined) {
    text = "";
  } else if (value instanceof Date) {
    text = value.toISOString();
  } else if (typeof value === "object" && "richText" in value && Array.isArray(value.richText)) {
    text = value.richText.map((part) => normalizeText(part?.text)).join("");
  } else if (typeof value === "object" && "result" in value) {
    text = normalizeText(value.result);
  } else if (typeof value === "object" && "text" in value) {
    text = normalizeText(value.text);
  } else {
    text = String(value);
  }

  return text
    .replace(/\r?\n/g, " ")
    .replace(/[\u0000-\u001F\u007F\u00A0\u200B-\u200F\u2028\u2029\u2060\uFEFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
