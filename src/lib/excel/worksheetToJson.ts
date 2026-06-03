import type { Worksheet } from "exceljs";
import { normalizeText } from "../normalizers/normalizeText";
import { detectHeaderRow } from "./detectHeaderRow";

export function worksheetToJson(worksheet: Worksheet, expectedColumns: string[] = []): Array<Record<string, string>> {
  const detectedHeader = detectHeaderRow(worksheet, expectedColumns);
  if (!detectedHeader) return [];

  const rows: Array<Record<string, string>> = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber <= detectedHeader.rowNumber) return;

    const rowValues = row.values as unknown[];
    const record: Record<string, string> = {};
    let hasValue = false;

    for (let index = 1; index <= detectedHeader.headers.length; index += 1) {
      const header = detectedHeader.headers[index - 1];
      if (!header) continue;

      const text = normalizeText(rowValues[index]);
      record[header] = text;
      if (text !== "") hasValue = true;
    }

    if (hasValue) {
      rows.push(record);
    }
  });

  return rows;
}
