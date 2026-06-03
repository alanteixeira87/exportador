export type TicketReexecucao = {
  ticketFilho: string;
  titulo?: string;
  descricao?: string;
  ticketPai: string;
  ticketPaiContestacao?: string;
  dataSolicitacao?: string;
  slaReexecucao?: string;
};

export type TicketOriginal = {
  ticketPai: string;
  titulo?: string;
  moduloTesteExecutado?: string;
  moduloDoTesteExecutado?: string;
  authorizationServerId?: string;
  formaExecucao?: string;
  segmentoExecutado?: string;
  sistemaOperacional?: string;
  prazoSla?: string;
};
