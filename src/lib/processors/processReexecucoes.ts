import { buildFormatMapping } from "../mappings/buildFormatMapping";
import { buildTestMapping } from "../mappings/buildTestMapping";
import { createComparableKey } from "../normalizers/createComparableKey";
import { normalizeText } from "../normalizers/normalizeText";
import { normalizeTicket } from "../normalizers/normalizeTicket";
import type { ImportacaoRow } from "../types/importacao";
import type { InconsistenciaRow, ProcessingConfig, ProcessingSummary } from "../types/processing";
import type { TicketOriginal, TicketReexecucao } from "../types/tickets";

const HEADERS = {
  ticket: "#",
  titulo: "titulo",
  descricao: "descricao",
  ticketPaiFvp: "numerodoticketgeradopelafvp",
  ticketPaiContestacao: "numerodoticketparacontestacao",
  dataSolicitacao: "datadesolicitacao",
  prazoSla: "prazodesla",
  moduloDoTesteExecutado: "modulodotesteexecutado",
  moduloTesteExecutado: "modulodetesteexecutado",
  authorizationServerId: "authorizationserverid",
  formaExecucao: "formadeexecucao",
  segmentoExecutado: "segmentoexecutado",
  sistemaOperacional: "sistemaoperacional",
};

function getHeaderValue(row: Record<string, string>, possibleHeaders: string[]): string {
  for (const header of possibleHeaders) {
    const value = normalizeText(row[header]);
    if (value) return value;
  }
  return "";
}

function createTicketOriginal(row: Record<string, string>): TicketOriginal {
  return {
    ticketPai: normalizeTicket(getHeaderValue(row, [HEADERS.ticket, "ticketpai", "ticket"])),
    titulo: getHeaderValue(row, [HEADERS.titulo, "titulodoticket"]),
    moduloTesteExecutado: getHeaderValue(row, [HEADERS.moduloTesteExecutado]),
    moduloDoTesteExecutado: getHeaderValue(row, [HEADERS.moduloDoTesteExecutado]),
    authorizationServerId: getHeaderValue(row, [HEADERS.authorizationServerId, "asid"]),
    formaExecucao: getHeaderValue(row, [HEADERS.formaExecucao]),
    segmentoExecutado: getHeaderValue(row, [HEADERS.segmentoExecutado, "segmento"]),
    sistemaOperacional: getHeaderValue(row, [HEADERS.sistemaOperacional]),
    prazoSla: getHeaderValue(row, [HEADERS.prazoSla, "prazosla"]),
  };
}

function createTicketReexecucao(row: Record<string, string>): TicketReexecucao {
  return {
    ticketFilho: normalizeTicket(getHeaderValue(row, [HEADERS.ticket, "ticketfilho"])),
    titulo: getHeaderValue(row, [HEADERS.titulo]),
    descricao: getHeaderValue(row, [HEADERS.descricao]),
    ticketPai: normalizeTicket(getHeaderValue(row, [HEADERS.ticketPaiFvp, "ticketpai", "ticket"])),
    ticketPaiContestacao: normalizeTicket(getHeaderValue(row, [HEADERS.ticketPaiContestacao])),
    dataSolicitacao: getHeaderValue(row, [HEADERS.dataSolicitacao]),
    slaReexecucao: getHeaderValue(row, [HEADERS.prazoSla, "prazosla"]),
  };
}

function resolveTicketPai(ticket: TicketReexecucao, originalsMap: Map<string, TicketOriginal>): string {
  const fvpTicket = normalizeTicket(ticket.ticketPai);
  const contestacaoTicket = normalizeTicket(ticket.ticketPaiContestacao);

  if (fvpTicket && originalsMap.has(fvpTicket)) return fvpTicket;
  if (contestacaoTicket && originalsMap.has(contestacaoTicket)) return contestacaoTicket;
  return fvpTicket || contestacaoTicket;
}

// o filho "bate" com o pai quando o número do pai aparece no título ou na descrição dele
function citesParent(ticket: TicketReexecucao, ticketPai: string): boolean {
  if (!/^\d+$/.test(ticketPai)) return false;
  return new RegExp(`(?<!\\d)${ticketPai}(?!\\d)`).test(`${ticket.titulo ?? ""} ${ticket.descricao ?? ""}`);
}

function buildOriginalMap(rows: Array<Record<string, string> | TicketOriginal>): Map<string, TicketOriginal> {
  const map = new Map<string, TicketOriginal>();

  rows.forEach((row) => {
    const original =
      "ticketPai" in row && typeof row.ticketPai === "string"
        ? (row as TicketOriginal)
        : createTicketOriginal(row as Record<string, string>);
    if (original.ticketPai) {
      map.set(original.ticketPai, original);
    }
  });

  return map;
}

function createIssue(
  rowKey: string,
  ticketFilho: string,
  ticketPai: string,
  campoComErro: string,
  valorRecebido: string,
  motivo: string,
  sugestao: string,
  severidade: InconsistenciaRow["severidade"],
): InconsistenciaRow {
  return { rowKey, ticketFilho, ticketPai, campoComErro, valorRecebido, motivo, sugestao, severidade };
}

function countIssue(summary: ProcessingSummary, issue: InconsistenciaRow) {
  if (issue.severidade === "critico") summary.totalCriticas += 1;
  if (issue.severidade === "mapeamento") summary.totalMapeamento += 1;
  if (issue.severidade === "obrigatorio") summary.totalObrigatorias += 1;
}

export function processReexecucoes(input: {
  ticketsReexecucao: TicketReexecucao[] | Array<Record<string, string>>;
  ticketsOriginais: TicketOriginal[] | Array<Record<string, string>>;
  deParaTeste: Array<Record<string, string>>;
  deParaFormato: Array<Record<string, string>>;
  config: ProcessingConfig;
  manualTestMappings?: Record<string, { planoDeTeste: string; testePrincipal: string }>;
  manualTicketCorrections?: Record<string, { ticketFilho?: string; ticketPai?: string }>;
  ignoreDeviceProblems?: boolean;
}): {
  validRows: ImportacaoRow[];
  inconsistencies: InconsistenciaRow[];
  summary: ProcessingSummary;
  deviceIgnored: string[];
} {
  const originalsMap = buildOriginalMap(input.ticketsOriginais);
  const testMapping = buildTestMapping(input.deParaTeste);

  Object.entries(input.manualTestMappings ?? {}).forEach(([key, value]) => {
    const comparableKey = createComparableKey(key);
    if (!comparableKey) return;
    testMapping.set(comparableKey, {
      planoDeTeste: normalizeText(value.planoDeTeste),
      testePrincipal: normalizeText(value.testePrincipal),
    });
  });

  const formatMapping = buildFormatMapping(input.deParaFormato);
  const validRows: ImportacaoRow[] = [];
  const inconsistencies: InconsistenciaRow[] = [];
  const deviceIgnored: string[] = [];
  const summary: ProcessingSummary = {
    totalLinhasLidasReexecucao: input.ticketsReexecucao.length,
    totalLinhasVaziasIgnoradas: 0,
    totalTicketsFilhosProcessados: 0,
    totalTicketsFilhos: 0,
    totalValidos: 0,
    totalInconsistencias: 0,
    totalCriticas: 0,
    totalMapeamento: 0,
    totalObrigatorias: 0,
    totalSemTicketPai: 0,
    totalTicketPaiNaoEncontrado: 0,
    totalTesteSemDePara: 0,
    totalFormatoSemDePara: 0,
    totalAsIdVazio: 0,
    totalSegmentoVazio: 0,
  };

  input.ticketsReexecucao.forEach((ticketRow, rowIndex) => {
    const rowKey = `reexec-${rowIndex}`;
    const ticket =
      "ticketFilho" in ticketRow && typeof ticketRow.ticketFilho === "string"
        ? (ticketRow as TicketReexecucao)
        : createTicketReexecucao(ticketRow as Record<string, string>);
    const correction = input.manualTicketCorrections?.[rowKey];
    const correctedTicket: TicketReexecucao = {
      ...ticket,
      ticketFilho: correction?.ticketFilho !== undefined ? correction.ticketFilho : ticket.ticketFilho,
      ticketPai: correction?.ticketPai !== undefined ? correction.ticketPai : ticket.ticketPai,
    };

    if (!Object.values(correctedTicket).some((value) => normalizeText(value))) {
      summary.totalLinhasVaziasIgnoradas += 1;
      return;
    }

    summary.totalTicketsFilhos += 1;
    summary.totalTicketsFilhosProcessados += 1;

    const ticketFilho = normalizeTicket(correctedTicket.ticketFilho);
    const ticketPai = resolveTicketPai(correctedTicket, originalsMap);
    const rowIssues: InconsistenciaRow[] = [];

    if (!ticketFilho) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "#",
          correctedTicket.ticketFilho ?? "",
          "Ticket filho não informado.",
          "Verificar a coluna # da aba Tickets Reexecucao.",
          "critico",
        ),
      );
    }

    if (!ticketPai) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Número do ticket gerado pela FVP",
          correctedTicket.ticketPai ?? "",
          "Ticket de reexecução não possui ticket original vinculado.",
          "Verificar se o ticket filho possui referência ao ticket gerado pela FVP.",
          "critico",
        ),
      );
      summary.totalSemTicketPai += 1;
    }

    const original = ticketPai ? originalsMap.get(ticketPai) : undefined;

    if (ticketPai && !original) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Ticket Pai",
          ticketPai,
          "Ticket original não localizado na base principal.",
          "Verificar se a base de tickets originais está atualizada.",
          "critico",
        ),
      );
      summary.totalTicketPaiNaoEncontrado += 1;
    }

    if (!original) {
      rowIssues.forEach((issue) => countIssue(summary, issue));
      inconsistencies.push(...rowIssues);
      return;
    }

    const nomeTesteOriginal =
      normalizeText(original.moduloDoTesteExecutado) || normalizeText(original.moduloTesteExecutado);

    if (!nomeTesteOriginal) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Módulo do teste executado",
          "",
          "Nome do teste não encontrado no ticket original.",
          "Verificar o preenchimento dos campos de módulo de teste no ticket original.",
          "obrigatorio",
        ),
      );
    }

    const testeMapeado = nomeTesteOriginal ? testMapping.get(createComparableKey(nomeTesteOriginal)) : undefined;

    if (nomeTesteOriginal && !testeMapeado) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Teste",
          nomeTesteOriginal,
          "Teste não possui mapeamento na aba De-para Teste.",
          "Adicionar o teste na tabela De-para Teste com o nome padronizado e o plano correspondente.",
          "mapeamento",
        ),
      );
      summary.totalTesteSemDePara += 1;
    }

    const authorizationServerId = normalizeText(original.authorizationServerId);
    const segmentoExecutado = normalizeText(original.segmentoExecutado);

    if (!authorizationServerId) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Authorization Server ID",
          original.authorizationServerId ?? "",
          "Authorization Server ID não encontrado no ticket original.",
          "Verificar o preenchimento do AS_ID no ticket original.",
          "obrigatorio",
        ),
      );
      summary.totalAsIdVazio += 1;
    }

    if (!segmentoExecutado) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Segmento executado",
          original.segmentoExecutado ?? "",
          "Segmento PF/PJ não encontrado no ticket original.",
          "Verificar se o ticket original possui segmento executado preenchido.",
          "obrigatorio",
        ),
      );
      summary.totalSegmentoVazio += 1;
    }

    const sistemaOperacional = normalizeText(original.sistemaOperacional);
    const formaExecucao = normalizeText(original.formaExecucao);
    const findFormat = (value: string) => {
      const key = createComparableKey(value);
      return formatMapping.get(key) ?? (key === "mobilebrowser" ? { valorNormalizado: "App" } : undefined);
    };
    const valorBaseTipoTeste = sistemaOperacional || formaExecucao || "App";
    let formatoMapeado = findFormat(valorBaseTipoTeste);
    const deviceProblem = (!sistemaOperacional && !formaExecucao) || !formatoMapeado;
    const ignoreDevice = Boolean(input.ignoreDeviceProblems) && deviceProblem;
    const parentConfirmed = ignoreDevice && citesParent(correctedTicket, ticketPai);

    if (ignoreDevice && parentConfirmed) {
      formatoMapeado = (formaExecucao && findFormat(formaExecucao)) || { valorNormalizado: "App" };
    } else if (ignoreDevice) {
      formatoMapeado = undefined;
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Ticket Pai",
          ticketPai,
          "Dispositivo ausente ou inválido e o número do ticket pai não aparece no título nem na descrição do filho.",
          "Conferir se o ticket pai informado é o correto.",
          "critico",
        ),
      );
    } else if (!formatoMapeado) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Formato",
          valorBaseTipoTeste,
          "Formato de execução não possui mapeamento na aba De-para Formato.",
          "Adicionar o formato na tabela De-para Formato ou, se for erro de digitação, marcar a opção de ignorar o dispositivo.",
          "mapeamento",
        ),
      );
      summary.totalFormatoSemDePara += 1;
    }

    if (testeMapeado && !normalizeText(testeMapeado.planoDeTeste)) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Plano de teste",
          testeMapeado.planoDeTeste,
          "Plano de teste não identificado.",
          "Verificar o preenchimento do plano de teste na aba De-para Teste.",
          "obrigatorio",
        ),
      );
    }

    if (testeMapeado && !normalizeText(testeMapeado.testePrincipal)) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Teste Principal",
          testeMapeado.testePrincipal,
          "Teste Principal não identificado.",
          "Verificar o preenchimento do nome atualizado na aba De-para Teste.",
          "obrigatorio",
        ),
      );
    }

    if (formatoMapeado && !normalizeText(formatoMapeado.valorNormalizado)) {
      rowIssues.push(
        createIssue(
          rowKey,
          ticketFilho,
          ticketPai,
          "Tipo Teste",
          formatoMapeado.valorNormalizado,
          "Tipo Teste não identificado.",
          "Verificar o valor final na aba De-para Formato.",
          "obrigatorio",
        ),
      );
    }

    if (rowIssues.length > 0) {
      rowIssues.forEach((issue) => countIssue(summary, issue));
      inconsistencies.push(...rowIssues);
      return;
    }

    if (parentConfirmed) deviceIgnored.push(ticketFilho);

    validRows.push({
      testId: "",
      chaveNativaMarca: `${authorizationServerId}-${segmentoExecutado}`,
      ciclo: input.config.ciclo,
      grupo: input.config.grupo,
      tipoTeste: formatoMapeado!.valorNormalizado,
      serviceDesk: ticketFilho,
      planoDeTeste: testeMapeado!.planoDeTeste,
      testePrincipal: testeMapeado!.testePrincipal,
      testeSecundario: "",
      wellKnown: input.config.wellKnown,
      slaTeste: input.config.slaTeste,
      cliente: "1",
    });
  });

  summary.totalValidos = validRows.length;
  summary.totalInconsistencias = inconsistencies.length;

  return { validRows, inconsistencies, summary, deviceIgnored };
}
