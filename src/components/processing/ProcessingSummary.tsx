import { Badge } from "../ui/Badge";
import type { ProcessingSummary as SummaryType } from "../../lib/types/processing";

const summaryLabels: Record<keyof SummaryType, string> = {
  totalLinhasLidasReexecucao: "Linhas lidas em Tickets Reexecucao",
  totalLinhasVaziasIgnoradas: "Linhas vazias ignoradas",
  totalTicketsFilhosProcessados: "Tickets filhos processados",
  totalTicketsFilhos: "Tickets filhos lidos",
  totalValidos: "Registros válidos",
  totalInconsistencias: "Inconsistências geradas",
  totalCriticas: "Inconsistências críticas",
  totalMapeamento: "Inconsistências de mapeamento",
  totalObrigatorias: "Inconsistências obrigatórias",
  totalSemTicketPai: "Tickets sem pai",
  totalTicketPaiNaoEncontrado: "Ticket pai não encontrado",
  totalTesteSemDePara: "Testes sem De/Para",
  totalFormatoSemDePara: "Formatos sem De/Para",
  totalAsIdVazio: "AS_ID vazios",
  totalSegmentoVazio: "Segmentos vazios",
};

export function ProcessingSummary({ summary }: { summary: SummaryType }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {Object.entries(summary).map(([key, value]) => (
        <div key={key} className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-sm text-slate-400">{summaryLabels[key as keyof SummaryType]}</p>
          <div className="mt-2 flex items-center justify-between gap-4">
            <span className="text-xl font-semibold text-white">{value}</span>
            <Badge severity={value > 0 ? "critico" : "alerta"}>{value > 0 ? "Ativo" : "Limpo"}</Badge>
          </div>
        </div>
      ))}
    </div>
  );
}
