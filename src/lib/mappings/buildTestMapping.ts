import { createComparableKey } from "../normalizers/createComparableKey";
import { normalizeText } from "../normalizers/normalizeText";
import type { TestMapping } from "../types/mappings";

const inputKeys = ["testeantigo", "nomeantigo", "nomedoteste", "teste", "origem", "de"];
const outputKeys = ["testeprincipal", "testeatualizado", "testenormalizado", "nomeatualizado", "destino", "para"];
const planKeys = ["planodeteste", "plano", "testeplano", "planoteste"];

export function buildTestMapping(rows: Array<Record<string, string>>): Map<string, TestMapping> {
  const mapping = new Map<string, TestMapping>();
  const headerKeys = Object.keys(rows[0] ?? {});
  const inputKey = headerKeys.find((key) => inputKeys.includes(key)) ?? headerKeys[0];
  const outputKey = headerKeys.find((key) => outputKeys.includes(key)) ?? headerKeys[1] ?? inputKey;
  const planKey = headerKeys.find((key) => planKeys.includes(key)) ?? headerKeys[2] ?? "";

  rows.forEach((row) => {
    const oldValue = normalizeText(row[inputKey]);
    if (!oldValue) return;
    const key = createComparableKey(oldValue);
    mapping.set(key, {
      testePrincipal: normalizeText(row[outputKey]),
      planoDeTeste: planKey ? normalizeText(row[planKey]) : "",
    });
  });

  return mapping;
}
