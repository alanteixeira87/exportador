import { excelSerialToIso } from "../excel/excelDate";
import type { ImportacaoRow } from "../types/importacao";

// Ajuste aqui se o sistema que recebe o arquivo pedir outro separador.
const SEPARATOR = ";";

const columns: Array<[header: string, field: keyof ImportacaoRow]> = [
  ["Test_ID", "testId"],
  ["Chave Nativa Marca", "chaveNativaMarca"],
  ["Ciclo", "ciclo"],
  ["Grupo", "grupo"],
  ["Tipo Teste", "tipoTeste"],
  ["Service Desk", "serviceDesk"],
  ["Plano de teste", "planoDeTeste"],
  ["Teste Principal", "testePrincipal"],
  ["Teste Secundário", "testeSecundario"],
  ["Well-known", "wellKnown"],
  ["SLA teste", "slaTeste"],
  ["Cliente", "cliente"],
];

function escapeCell(value: string): string {
  return value.includes(SEPARATOR) || /["\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

// no CSV o SLA vai como data mês/dia/ano, e não como o número interno do Excel
function formatSla(serial: string): string {
  const [year, month, day] = excelSerialToIso(serial).split("-");
  return day ? `${month}/${day}/${year}` : serial;
}

export function buildCsv(rows: ImportacaoRow[]): string {
  const lines = [
    columns.map(([header]) => header),
    ...rows.map((row) => columns.map(([, field]) => (field === "slaTeste" ? formatSla(row[field]) : row[field]))),
  ];
  return lines.map((line) => line.map(escapeCell).join(SEPARATOR)).join("\r\n") + "\r\n";
}

export function exportCsv(rows: ImportacaoRow[]) {
  // o BOM no início faz o Excel reconhecer os acentos (UTF-8)
  const blob = new Blob(["\uFEFF", buildCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "importacao-reexecucoes-processada.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}
