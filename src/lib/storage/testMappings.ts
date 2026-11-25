import { buildTestMapping } from "../mappings/buildTestMapping";
import { createComparableKey } from "../normalizers/createComparableKey";

export type SavedTestMapping = {
  nomePlanilha: string;
  testePrincipal: string;
  planoDeTeste: string;
};

const STORAGE_KEY = "reexecucaoServiceDeskDePara";

export function loadTestMappings(): SavedTestMapping[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item) => item?.nomePlanilha && item?.testePrincipal && item?.planoDeTeste)
      : [];
  } catch {
    return [];
  }
}

export function storeTestMappings(mappings: SavedTestMapping[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mappings));
    return true;
  } catch {
    return false;
  }
}

// um nome novo substitui o que já estava salvo para ele
export function mergeTestMappings(current: SavedTestMapping[], added: SavedTestMapping[]): SavedTestMapping[] {
  const byKey = new Map(current.map((item) => [createComparableKey(item.nomePlanilha), item]));
  added.forEach((item) => byKey.set(createComparableKey(item.nomePlanilha), item));
  return Array.from(byKey.values());
}

// A aba De-para Teste é a fonte oficial: o que foi salvo só vale para nomes que ela não tem.
export function savedMappingsToApply(saved: SavedTestMapping[], deParaTeste: Array<Record<string, string>>) {
  const official = buildTestMapping(deParaTeste);
  return Object.fromEntries(
    saved
      .filter((item) => !official.has(createComparableKey(item.nomePlanilha)))
      .map((item) => [item.nomePlanilha, { planoDeTeste: item.planoDeTeste, testePrincipal: item.testePrincipal }]),
  );
}
