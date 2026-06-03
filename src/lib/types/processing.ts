export type InconsistenciaRow = {
  rowKey?: string;
  ticketFilho?: string;
  ticketPai?: string;
  campoComErro: string;
  valorRecebido?: string;
  motivo: string;
  sugestao: string;
  severidade: "critico" | "mapeamento" | "obrigatorio" | "alerta";
};

export type ProcessingConfig = {
  ciclo: string;
  grupo: string;
  wellKnown: string;
  slaTeste: string;
  cliente: "1";
};

export type ProcessingSummary = {
  totalLinhasLidasReexecucao: number;
  totalLinhasVaziasIgnoradas: number;
  totalTicketsFilhosProcessados: number;
  totalTicketsFilhos: number;
  totalValidos: number;
  totalInconsistencias: number;
  totalCriticas: number;
  totalMapeamento: number;
  totalObrigatorias: number;
  totalSemTicketPai: number;
  totalTicketPaiNaoEncontrado: number;
  totalTesteSemDePara: number;
  totalFormatoSemDePara: number;
  totalAsIdVazio: number;
  totalSegmentoVazio: number;
};
