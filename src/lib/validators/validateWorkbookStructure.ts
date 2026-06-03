import type { Workbook } from "exceljs";
import { findWorksheet } from "../excel/findWorksheet";

export function validateWorkbookStructure(workbook: Workbook, requiredSheets: string[]): string[] {
  if (workbook.worksheets.length === 0) {
    return ["Erro estrutural: o arquivo está vazio."];
  }

  return requiredSheets.reduce<string[]>((messages, sheetName) => {
    if (!findWorksheet(workbook, sheetName)) {
      messages.push(`Erro estrutural: a aba "${sheetName}" não foi encontrada.`);
    }
    return messages;
  }, []);
}
