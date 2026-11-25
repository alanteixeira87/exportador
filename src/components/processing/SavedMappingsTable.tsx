import { Trash2 } from "lucide-react";
import { Button } from "../ui/Button";
import type { SavedTestMapping } from "../../lib/storage/testMappings";

export function SavedMappingsTable({ mappings, onRemove }: { mappings: SavedTestMapping[]; onRemove: (nomePlanilha: string) => void }) {
  if (mappings.length === 0) return <div className="vazio">Nenhum de-para salvo ainda.</div>;

  return (
    <div className="tabela-wrap tabela-wrap--rolagem">
      <table className="tabela tabela--topo min-w-[900px]">
        <thead>
          <tr>
            <th>Nome na planilha</th>
            <th>Nome no sistema</th>
            <th>Plano de teste</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {mappings.map((item) => (
            <tr key={item.nomePlanilha}>
              <td className="mono break-all">{item.nomePlanilha}</td>
              <td className="mono break-all">{item.testePrincipal}</td>
              <td>{item.planoDeTeste}</td>
              <td>
                <Button type="button" variant="secondary" className="btn--sm" onClick={() => onRemove(item.nomePlanilha)}>
                  <Trash2 size={16} /> Remover
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
