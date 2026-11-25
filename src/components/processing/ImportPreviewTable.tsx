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

export function ImportPreviewTable({ rows }: { rows: ImportacaoRow[] }) {
  return (
    <div className="tabela-wrap tabela-wrap--rolagem">
      <table className="tabela min-w-[1180px]">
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
                Nenhum registro válido encontrado.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={`${row.serviceDesk}-${index}`}>
                <td>{row.testId}</td>
                <td className="mono max-w-[320px] truncate" title={row.chaveNativaMarca}>
                  {row.chaveNativaMarca}
                </td>
                <td>{row.ciclo}</td>
                <td>{row.grupo}</td>
                <td>{row.tipoTeste}</td>
                <td>{row.serviceDesk}</td>
                <td>{row.planoDeTeste}</td>
                <td>{row.testePrincipal}</td>
                <td>{row.testeSecundario}</td>
                <td>{row.wellKnown}</td>
                <td>{row.slaTeste}</td>
                <td>{row.cliente}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
