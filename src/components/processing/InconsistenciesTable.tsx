import { RefreshCw } from "lucide-react";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import type { InconsistenciaRow } from "../../lib/types/processing";

export type TicketCorrectionValue = {
  ticketFilho?: string;
  ticketPai?: string;
};

const headers = [
  "Ticket Filho",
  "Ticket Pai",
  "Campo com erro",
  "Valor recebido",
  "Motivo da inconsistência",
  "Sugestão de correção",
  "Severidade",
];

const cellClass = "border-b border-slate-800 px-3 py-3 align-top text-slate-200";

type InconsistenciesTableProps = {
  rows: InconsistenciaRow[];
  corrections?: Record<string, TicketCorrectionValue>;
  onCorrectionChange?: (rowKey: string, field: keyof TicketCorrectionValue, value: string) => void;
  onApplyCorrections?: () => void;
};

export function InconsistenciesTable({
  rows,
  corrections = {},
  onCorrectionChange,
  onApplyCorrections,
}: InconsistenciesTableProps) {
  const hasEditableRows = rows.some((row) => row.rowKey);

  return (
    <div className="space-y-3">
      {hasEditableRows && onApplyCorrections && (
        <div className="flex flex-col gap-3 rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-4 text-cyan-100 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Correção de tickets</p>
            <p className="mt-1 text-sm text-cyan-100/80">
              Ajuste Ticket Filho ou Ticket Pai e aplique para buscar novamente na base e resolver o teste correspondente.
            </p>
          </div>
          <Button type="button" onClick={onApplyCorrections} variant="secondary">
            <RefreshCw className="mr-2 h-4 w-4" /> Aplicar correções
          </Button>
        </div>
      )}

      <div className="max-h-[560px] overflow-auto rounded-lg border border-slate-800 bg-slate-950/90">
        <table className="min-w-[1320px] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-slate-900 text-slate-300">
            <tr>
              {headers.map((header) => (
                <th key={header} className="border-b border-slate-800 px-3 py-3 text-left font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={headers.length} className="px-3 py-8 text-center text-slate-400">
                  Nenhuma inconsistência encontrada.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                const rowKey = row.rowKey ?? `${row.ticketFilho ?? "unknown"}-${index}`;
                const correction = corrections[rowKey] ?? {};

                return (
                  <tr key={`${rowKey}-${index}`} className={index % 2 === 0 ? "bg-slate-950" : "bg-slate-900/70"}>
                    <td className="min-w-[160px] border-b border-slate-800 px-3 py-3 align-top">
                      {onCorrectionChange && row.rowKey ? (
                        <Input
                          value={correction.ticketFilho ?? row.ticketFilho ?? ""}
                          onChange={(event) => onCorrectionChange(row.rowKey!, "ticketFilho", event.target.value)}
                          placeholder="Ticket filho"
                        />
                      ) : (
                        <span className="text-slate-200">{row.ticketFilho ?? "-"}</span>
                      )}
                    </td>
                    <td className="min-w-[160px] border-b border-slate-800 px-3 py-3 align-top">
                      {onCorrectionChange && row.rowKey ? (
                        <Input
                          value={correction.ticketPai ?? row.ticketPai ?? ""}
                          onChange={(event) => onCorrectionChange(row.rowKey!, "ticketPai", event.target.value)}
                          placeholder="Ticket pai"
                        />
                      ) : (
                        <span className="text-slate-200">{row.ticketPai ?? "-"}</span>
                      )}
                    </td>
                    <td className={cellClass}>{row.campoComErro}</td>
                    <td className="max-w-[180px] truncate border-b border-slate-800 px-3 py-3 align-top text-slate-200" title={row.valorRecebido ?? "-"}>
                      {row.valorRecebido ?? "-"}
                    </td>
                    <td className="max-w-[280px] border-b border-slate-800 px-3 py-3 align-top text-slate-200">{row.motivo}</td>
                    <td className="max-w-[280px] border-b border-slate-800 px-3 py-3 align-top text-slate-200">{row.sugestao}</td>
                    <td className={cellClass}>
                      <Badge severity={row.severidade}>{row.severidade}</Badge>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
