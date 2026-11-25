// O Excel guarda datas como o número de dias desde 30/12/1899.
const EXCEL_EPOCH = Date.UTC(1899, 11, 30);
const DAY_MS = 86_400_000;
const FIRST_ACCEPTED_SERIAL = 36526; // 01/01/2000

export function isoToExcelSerial(iso: string): string {
  const time = Date.parse(iso); // "AAAA-MM-DD" é lido como UTC
  return Number.isNaN(time) ? "" : String(Math.round((time - EXCEL_EPOCH) / DAY_MS));
}

export function excelSerialToIso(serial: string): string {
  if (!/^-?\d+$/.test(serial)) return "";
  const date = new Date(EXCEL_EPOCH + Number(serial) * DAY_MS);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function isValidSla(serial: string): boolean {
  return /^\d+$/.test(serial) && Number(serial) >= FIRST_ACCEPTED_SERIAL;
}

// data de hoje no fuso do computador (toISOString usaria UTC e viraria o dia à noite)
export function todayExcelSerial(): string {
  const now = new Date();
  return String((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - EXCEL_EPOCH) / DAY_MS);
}
