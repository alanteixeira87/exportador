import type { Worksheet } from "exceljs";
import { detectHeaderRow } from "../excel/detectHeaderRow";
import { normalizeHeader } from "../normalizers/normalizeHeader";

function getHeaderSet(worksheet: Worksheet, expectedColumns: string[]): Set<string> {
  const detectedHeader = detectHeaderRow(worksheet, expectedColumns);
  return new Set(detectedHeader?.headers.filter(Boolean) ?? []);
}

export function validateRequiredColumns(
  worksheet: Worksheet,
  requiredColumns: string[],
  desirableColumns: string[],
): { missingRequired: string[]; missingDesirable: string[] } {
  const headerSet = getHeaderSet(worksheet, [...requiredColumns, ...desirableColumns]);
  const missingRequired = requiredColumns.filter((column) => !headerSet.has(normalizeHeader(column)));
  const missingDesirable = desirableColumns.filter((column) => !headerSet.has(normalizeHeader(column)));
  return { missingRequired, missingDesirable };
}
