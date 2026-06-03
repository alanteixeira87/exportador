import type { ImportacaoRow } from "../../lib/types/importacao";

const headers = [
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

const cellClass = "border-b border-slate-800 px-3 py-3 text-slate-200";

export function ImportPreviewTable({ rows }: { rows: ImportacaoRow[] }) {
  return (
    <div className="max-h-[560px] overflow-auto rounded-lg border border-slate-800 bg-slate-950/90">
      <table className="min-w-[1180px] border-collapse text-sm">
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
                Nenhum registro válido encontrado.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={`${row.serviceDesk}-${index}`} className={index % 2 === 0 ? "bg-slate-950" : "bg-slate-900/70"}>
                <td className={cellClass}>{row.testId}</td>
                <td className="max-w-[320px] truncate border-b border-slate-800 px-3 py-3 font-mono text-xs text-slate-200" title={row.chaveNativaMarca}>
                  {row.chaveNativaMarca}
                </td>
                <td className={cellClass}>{row.ciclo}</td>
                <td className={cellClass}>{row.grupo}</td>
                <td className={cellClass}>{row.tipoTeste}</td>
                <td className={cellClass}>{row.serviceDesk}</td>
                <td className={cellClass}>{row.planoDeTeste}</td>
                <td className={cellClass}>{row.testePrincipal}</td>
                <td className={cellClass}>{row.testeSecundario}</td>
                <td className={cellClass}>{row.wellKnown}</td>
                <td className={cellClass}>{row.slaTeste}</td>
                <td className={cellClass}>{row.cliente}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
