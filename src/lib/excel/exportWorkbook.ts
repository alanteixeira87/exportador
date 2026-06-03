import ExcelJS from "exceljs";
import type { ImportacaoRow } from "../types/importacao";
import type { InconsistenciaRow } from "../types/processing";

const importHeaders = [
  "Test_ID",
  "Chave Nativa Marca",
  "Ciclo",
  "Grupo",
  "Tipo Teste",
  "Service Desk",
  "Plano de teste",
  "Teste Principal",
  "Teste Secundário",
  "Well-known",
  "SLA teste",
  "Cliente",
];

const inconsistencyHeaders = [
  "Ticket Filho",
  "Ticket Pai",
  "Campo com erro",
  "Valor recebido",
  "Motivo da inconsistência",
  "Sugestão de correção",
  "Severidade",
];

function setWorksheetHeaders(worksheet: ExcelJS.Worksheet, headers: string[]) {
  worksheet.addRow(headers);
  worksheet.getRow(1).font = { bold: true };
  worksheet.autoFilter = { from: "A1", to: `${String.fromCharCode(64 + headers.length)}1` };
  worksheet.views = [{ state: "frozen", ySplit: 1 }];
  worksheet.columns = headers.map((header) => ({ header, width: Math.max(18, header.length + 6) }));
}

export async function exportFinalWorkbook(rows: ImportacaoRow[], inconsistencies: InconsistenciaRow[]) {
  const workbook = new ExcelJS.Workbook();
  const importSheet = workbook.addWorksheet("Importacao");
  setWorksheetHeaders(importSheet, importHeaders);

  rows.forEach((row) => {
    importSheet.addRow([
      row.testId,
      row.chaveNativaMarca,
      row.ciclo,
      row.grupo,
      row.tipoTeste,
      row.serviceDesk,
      row.planoDeTeste,
      row.testePrincipal,
      row.testeSecundario,
      row.wellKnown,
      row.slaTeste,
      row.cliente,
    ]);
  });

  const inconsistencySheet = workbook.addWorksheet("Inconsistencias");
  setWorksheetHeaders(inconsistencySheet, inconsistencyHeaders);

  inconsistencies.forEach((row) => {
    inconsistencySheet.addRow([
      row.ticketFilho ?? "",
      row.ticketPai ?? "",
      row.campoComErro,
      row.valorRecebido ?? "",
      row.motivo,
      row.sugestao,
      row.severidade,
    ]);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "importacao-reexecucoes-processada.xlsx";
  anchor.click();
  URL.revokeObjectURL(url);
}
