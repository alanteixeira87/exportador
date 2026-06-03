import { createComparableKey } from "../normalizers/createComparableKey";
import { normalizeText } from "../normalizers/normalizeText";
import type { FormatMapping } from "../types/mappings";

const inputKeys = ["formato", "tipoteste", "sistemaoperacional", "ambiente", "valorantigo", "entrada", "de"];
const outputKeys = ["formatonormalizado", "tipoteste", "saida", "valornovo", "para", "valorfinal"];

export function buildFormatMapping(rows: Array<Record<string, string>>): Map<string, FormatMapping> {
  const mapping = new Map<string, FormatMapping>();
  const headerKeys = Object.keys(rows[0] ?? {});
  const inputKey = headerKeys.find((key) => inputKeys.includes(key)) ?? headerKeys[0];
  const outputKey = headerKeys.find((key) => outputKeys.includes(key)) ?? headerKeys[1] ?? inputKey;

  rows.forEach((row) => {
    const value = normalizeText(row[inputKey]);
    if (!value) return;
    const key = createComparableKey(value);
    mapping.set(key, { valorNormalizado: normalizeText(row[outputKey]) });
  });

  return mapping;
}
