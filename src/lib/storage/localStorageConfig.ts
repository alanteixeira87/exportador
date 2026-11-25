import { todayExcelSerial } from "../excel/excelDate";
import type { ProcessingConfig } from "../types/processing";

const STORAGE_KEY = "reexecucaoServiceDeskConfig";

export function loadConfig(): ProcessingConfig | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as ProcessingConfig;
    return {
      ciclo: parsed.ciclo ?? "16",
      grupo: parsed.grupo ?? "Reteste",
      wellKnown: parsed.wellKnown ?? "Well-known1",
      // o SLA sempre começa em hoje, para uma data antiga salva não ser exportada sem querer
      slaTeste: todayExcelSerial(),
      cliente: "1",
    };
  } catch {
    return null;
  }
}

export function saveConfig(config: ProcessingConfig) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}
