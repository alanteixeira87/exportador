import type { Worksheet } from "exceljs";
import { normalizeText } from "../normalizers/normalizeText";
import { detectHeaderRow } from "./detectHeaderRow";
import { repairShiftedRow } from "./repairShiftedRow";

export function worksheetToJson(worksheet: Worksheet, expectedColumns: string[] = []): Array<Record<string, string>> {
  const detectedHeader = detectHeaderRow(worksheet, expectedColumns);
  if (!detectedHeader) return [];

  const rows: Array<Record<string, string>> = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber <= detectedHeader.rowNumber) return;

    const rawValues = row.values as unknown[];
    const rowValues = repairShiftedRow(
      detectedHeader.headers,
      Array.from({ length: Math.max(detectedHeader.headers.length, rawValues.length - 1) }, (_, index) => rawValues[index + 1]),
    ).cells;
    const record: Record<string, string> = {};
    let hasValue = false;

    for (let index = 1; index <= detectedHeader.headers.length; index += 1) {
      const header = detectedHeader.headers[index - 1];
      if (!header) continue;

      const text = normalizeText(rowValues[index - 1]);
      record[header] = text;
      if (text !== "") hasValue = true;
    }

    if (hasValue) {
      rows.push(record);
    }
  });

  return rows;
}
