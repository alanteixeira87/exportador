import type { Workbook, Worksheet } from "exceljs";
import { createComparableKey } from "../normalizers/createComparableKey";
import { normalizeText } from "../normalizers/normalizeText";
import { normalizeTicket } from "../normalizers/normalizeTicket";
import type { SavedTestMapping } from "../storage/testMappings";
import { detectHeaderRow } from "./detectHeaderRow";
import { findWorksheet } from "./findWorksheet";
import { readWorkbookFromFile } from "./readWorkbookFromFile";
import { repairShiftedRow } from "./repairShiftedRow";

const REQUIRED = ["#", "Authorization Server ID", "Segmento executado"];

export type BaseUpdateSummary = {
  added: string[];
  updated: string[];
  unchanged: number;
  repairedInBase: number;
  repairedInUpdate: number;
  ignoredRows: number;
  totalAfter: number;
};

function readTable(worksheet: Worksheet) {
  const header = detectHeaderRow(worksheet, REQUIRED);
  if (!header || header.matchedRequiredCount < REQUIRED.length) {
    throw new Error(`A aba "${worksheet.name}" não tem as colunas ${REQUIRED.join(", ")}.`);
  }
  return header;
}

// células da linha a partir da coluna A, já sem o deslocamento
function readRow(worksheet: Worksheet, rowNumber: number, headers: string[]) {
  const values = worksheet.getRow(rowNumber).values as unknown[];
  const length = Math.max(headers.length, values.length - 1);
  return repairShiftedRow(
    headers,
    Array.from({ length }, (_, index) => values[index + 1] ?? null),
  );
}

function findOriginalsSheet(workbook: Workbook): Worksheet {
  const sheet =
    findWorksheet(workbook, "Tickets Originais") ??
    workbook.worksheets.find((item) => detectHeaderRow(item, REQUIRED)?.matchedRequiredCount === REQUIRED.length);
  if (!sheet) throw new Error(`O relatório novo não tem uma aba com as colunas ${REQUIRED.join(", ")}.`);
  return sheet;
}

export async function prepareBaseUpdate(baseFile: File, updateFile: File) {
  const base = await readWorkbookFromFile(baseFile);
  const baseSheet = findWorksheet(base, "Tickets Originais");
  if (!baseSheet) throw new Error('A Base principal não tem a aba "Tickets Originais".');
  const updateSheet = findOriginalsSheet(await readWorkbookFromFile(updateFile));

  const baseHeader = readTable(baseSheet);
  const updateHeader = readTable(updateSheet);
  const idColumn = baseHeader.headers.indexOf("#");
  const updateIdColumn = updateHeader.headers.indexOf("#");
  // as colunas são casadas pelo nome do cabeçalho, não pela posição
  const columns = baseHeader.headers
    .map((name, target) => ({ target, source: name ? updateHeader.headers.indexOf(name) : -1 }))
    .filter((column) => column.source >= 0 && column.target !== idColumn);

  const summary: BaseUpdateSummary = {
    added: [],
    updated: [],
    unchanged: 0,
    repairedInBase: 0,
    repairedInUpdate: 0,
    ignoredRows: 0,
    totalAfter: 0,
  };

  const rowById = new Map<string, number>();
  let lastRow = baseHeader.rowNumber;
  for (let rowNumber = baseHeader.rowNumber + 1; rowNumber <= baseSheet.rowCount; rowNumber += 1) {
    const { cells, repaired } = readRow(baseSheet, rowNumber, baseHeader.headers);
    const id = normalizeTicket(cells[idColumn]);
    if (!id) continue;

    if (repaired) {
      const row = baseSheet.getRow(rowNumber);
      // as duas últimas posições ficam vazias depois que a linha volta para o lugar
      for (let index = 0; index < cells.length + 2; index += 1) row.getCell(index + 1).value = (cells[index] ?? null) as never;
      summary.repairedInBase += 1;
    }
    rowById.set(id, rowNumber);
    lastRow = rowNumber;
  }

  const incoming = new Map<string, unknown[]>();
  for (let rowNumber = updateHeader.rowNumber + 1; rowNumber <= updateSheet.rowCount; rowNumber += 1) {
    const { cells, repaired } = readRow(updateSheet, rowNumber, updateHeader.headers);
    const id = normalizeTicket(cells[updateIdColumn]);
    if (!/^\d+$/.test(id)) {
      if (cells.some((cell) => normalizeText(cell))) summary.ignoredRows += 1;
      continue;
    }
    if (repaired) summary.repairedInUpdate += 1;
    incoming.set(id, cells);
  }
  if (incoming.size === 0) throw new Error("O relatório novo não tem nenhum ticket.");

  const template = baseSheet.getRow(lastRow);
  for (const [id, cells] of Array.from(incoming).sort(([a], [b]) => Number(a) - Number(b))) {
    const existing = rowById.get(id);

    if (existing) {
      const row = baseSheet.getRow(existing);
      let changed = false;
      for (const { source, target } of columns) {
        // campo vazio no relatório não apaga o que já está preenchido na base
        const next = normalizeText(cells[source]);
        if (next && next !== normalizeText(row.getCell(target + 1).value)) {
          row.getCell(target + 1).value = cells[source] as never;
          changed = true;
        }
      }
      if (changed) summary.updated.push(id);
      else summary.unchanged += 1;
      continue;
    }

    lastRow += 1;
    const row = baseSheet.getRow(lastRow);
    row.getCell(idColumn + 1).value = Number(id);
    for (const { source, target } of columns) row.getCell(target + 1).value = (cells[source] ?? null) as never;
    for (let index = 1; index <= baseHeader.headers.length; index += 1) row.getCell(index).style = template.getCell(index).style;
    summary.added.push(id);
  }

  summary.totalAfter = rowById.size + summary.added.length;
  if (baseSheet.autoFilter) {
    baseSheet.autoFilter = {
      from: { row: baseHeader.rowNumber, column: 1 },
      to: { row: lastRow, column: baseHeader.headers.length },
    };
  }

  const baseBuffer = await base.xlsx.writeBuffer();

  // gera o arquivo final; os de-paras salvos entram na aba De-para Teste quando pedidos
  const build = async (mappings: SavedTestMapping[]): Promise<ArrayBuffer> => {
    if (mappings.length === 0) return baseBuffer as ArrayBuffer;

    const output = await readWorkbookFromFile(new File([baseBuffer], baseFile.name));
    const sheet = findWorksheet(output, "De-para Teste");
    if (!sheet) throw new Error('A Base principal não tem a aba "De-para Teste".');

    const known = new Set<string>();
    sheet.eachRow((row) => known.add(createComparableKey(row.getCell(1).value)));
    mappings
      .filter((item) => !known.has(createComparableKey(item.nomePlanilha)))
      .forEach((item) => sheet.addRow([item.nomePlanilha, item.testePrincipal, item.planoDeTeste]));
    return (await output.xlsx.writeBuffer()) as ArrayBuffer;
  };

  return { summary, build };
}
