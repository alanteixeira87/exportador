import type { Worksheet } from "exceljs";
import { normalizeHeader } from "../normalizers/normalizeHeader";

export type HeaderDetection = {
  rowNumber: number;
  headers: string[];
  matchedRequiredCount: number;
};

function getNormalizedHeaders(worksheet: Worksheet, rowNumber: number): string[] {
  const rawValues = worksheet.getRow(rowNumber).values as unknown[];
  const headers: string[] = [];

  for (let index = 1; index < rawValues.length; index += 1) {
    headers.push(normalizeHeader(rawValues[index]));
  }

  return headers;
}

export function detectHeaderRow(worksheet: Worksheet, expectedColumns: string[] = []): HeaderDetection | null {
  const expectedSet = new Set(expectedColumns.map(normalizeHeader).filter(Boolean));
  let bestMatch: HeaderDetection | null = null;
  const maxRows = Math.min(10, worksheet.rowCount);

  for (let rowNumber = 1; rowNumber <= maxRows; rowNumber += 1) {
    const headers = getNormalizedHeaders(worksheet, rowNumber);
    const nonEmptyHeaders = headers.filter(Boolean);
    if (nonEmptyHeaders.length === 0) continue;

    const rowHeaderSet = new Set(nonEmptyHeaders);
    const matchedRequiredCount = Array.from(expectedSet).filter((header) => rowHeaderSet.has(header)).length;
    const candidate = { rowNumber, headers, matchedRequiredCount };

    if (!bestMatch) {
      bestMatch = candidate;
      continue;
    }

    if (
      candidate.matchedRequiredCount > bestMatch.matchedRequiredCount ||
      (candidate.matchedRequiredCount === bestMatch.matchedRequiredCount &&
        nonEmptyHeaders.length > bestMatch.headers.filter(Boolean).length)
    ) {
      bestMatch = candidate;
    }
  }

  return bestMatch;
}
