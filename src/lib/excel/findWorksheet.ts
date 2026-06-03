import type { Workbook, Worksheet } from "exceljs";
import { normalizeHeader } from "../normalizers/normalizeHeader";

const sheetAliases: Record<string, string[]> = {
  ticketsreexecucao: ["report", "relatorio", "relatoriocontestacaoereexecucaofvp"],
};

export function findWorksheet(workbook: Workbook, name: string): Worksheet | undefined {
  const normalizedName = normalizeHeader(name);
  const acceptedNames = new Set([normalizedName, ...(sheetAliases[normalizedName] ?? [])]);
  return workbook.worksheets.find((worksheet) => acceptedNames.has(normalizeHeader(worksheet.name)));
}
