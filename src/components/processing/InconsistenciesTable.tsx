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
        <div className="aviso flex-col sm:flex-row sm:!items-center sm:justify-between">
          <div>
            <strong>Correção de tickets</strong>
            <p className="mt-1">
              Ajuste Ticket Filho ou Ticket Pai e aplique para buscar novamente na base e resolver o teste correspondente.
            </p>
          </div>
          <Button type="button" onClick={onApplyCorrections} variant="secondary">
            <RefreshCw size={16} /> Aplicar correções
          </Button>
        </div>
      )}

      <div className="tabela-wrap tabela-wrap--rolagem">
        <table className="tabela tabela--topo min-w-[1320px]">
          <thead>
            <tr>
              {headers.map((header) => (
                <th key={header}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={headers.length} className="vazio">
                  Nenhuma inconsistência encontrada.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                const rowKey = row.rowKey ?? `${row.ticketFilho ?? "unknown"}-${index}`;
                const correction = corrections[rowKey] ?? {};

                return (
                  <tr key={`${rowKey}-${index}`}>
                    <td className="min-w-[160px]">
                      {onCorrectionChange && row.rowKey ? (
                        <Input
                          className="input--sm"
                          value={correction.ticketFilho ?? row.ticketFilho ?? ""}
                          onChange={(event) => onCorrectionChange(row.rowKey!, "ticketFilho", event.target.value)}
                          placeholder="Ticket filho"
                        />
                      ) : (
                        <span>{row.ticketFilho ?? "-"}</span>
                      )}
                    </td>
                    <td className="min-w-[160px]">
                      {onCorrectionChange && row.rowKey ? (
                        <Input
                          className="input--sm"
                          value={correction.ticketPai ?? row.ticketPai ?? ""}
                          onChange={(event) => onCorrectionChange(row.rowKey!, "ticketPai", event.target.value)}
                          placeholder="Ticket pai"
                        />
                      ) : (
                        <span>{row.ticketPai ?? "-"}</span>
                      )}
                    </td>
                    <td>{row.campoComErro}</td>
                    <td className="max-w-[180px] truncate" title={row.valorRecebido ?? "-"}>
                      {row.valorRecebido ?? "-"}
                    </td>
                    <td className="max-w-[280px]">{row.motivo}</td>
                    <td className="max-w-[280px]">{row.sugestao}</td>
                    <td>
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
