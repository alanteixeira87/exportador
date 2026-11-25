import { Save } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

export type ManualTestMappingValue = {
  planoDeTeste: string;
  testePrincipal: string;
};

type ManualTestMappingPanelProps = {
  tests: string[];
  knownTests: Map<string, string>;
  values: Record<string, ManualTestMappingValue>;
  lookupTickets: Record<string, string>;
  lookupMessages: Record<string, string>;
  onChange: (testName: string, field: keyof ManualTestMappingValue, value: string) => void;
  onLookupTicketChange: (testName: string, value: string) => void;
  onLookupTicket: (testName: string) => void;
  onApply: () => void;
};

export function ManualTestMappingPanel({
  tests,
  knownTests,
  values,
  lookupTickets,
  lookupMessages,
  onChange,
  onLookupTicketChange,
  onLookupTicket,
  onApply,
}: ManualTestMappingPanelProps) {
  if (tests.length === 0) {
    return null;
  }

  const completedCount = tests.filter((testName) => {
    const value = values[testName];
    return value?.planoDeTeste?.trim() && value?.testePrincipal?.trim();
  }).length;

  return (
    <div className="space-y-4">
      <div className="aviso aviso--alerta flex-col lg:flex-row lg:!items-center lg:justify-between">
        <div>
          <strong>Correção manual de testes sem De/Para</strong>
          <p className="mt-1">
            Escolha o Teste Principal (o plano é preenchido junto), confira no pop-up e salve.
          </p>
        </div>
        <Button onClick={onApply} disabled={completedCount === 0} variant="secondary">
          <Save size={16} /> Revisar e salvar
        </Button>
      </div>

      <datalist id="testes-conhecidos">
        {Array.from(knownTests.keys()).map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div className="tabela-wrap tabela-wrap--rolagem">
        <table className="tabela tabela--topo min-w-[900px]">
          <thead>
            <tr>
              <th>Teste recebido</th>
              <th>Ticket para consulta</th>
              <th>Plano de teste</th>
              <th>Teste Principal</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((testName) => (
              <tr key={testName}>
                <td className="max-w-[360px]">
                  <span className="block truncate" title={testName}>{testName}</span>
                </td>
                <td className="min-w-[260px]">
                  <div className="flex gap-2">
                    <Input
                    className="input--sm"
                      value={lookupTickets[testName] ?? ""}
                      onChange={(event) => onLookupTicketChange(testName, event.target.value)}
                      placeholder="Ticket original"
                    />
                    <Button type="button" variant="secondary" className="btn--sm" onClick={() => onLookupTicket(testName)}>
                      Consultar
                    </Button>
                  </div>
                  {lookupMessages[testName] && <p className="subtitulo">{lookupMessages[testName]}</p>}
                </td>
                <td>
                  <Input
                    className="input--sm"
                    value={values[testName]?.planoDeTeste ?? ""}
                    onChange={(event) => onChange(testName, "planoDeTeste", event.target.value)}
                    placeholder="Plano de teste"
                  />
                </td>
                <td>
                  <Input
                    className="input--sm"
                    value={values[testName]?.testePrincipal ?? ""}
                    list="testes-conhecidos"
                    onChange={(event) => {
                      onChange(testName, "testePrincipal", event.target.value);
                      const plano = knownTests.get(event.target.value);
                      if (plano) onChange(testName, "planoDeTeste", plano);
                    }}
                    placeholder="Teste Principal"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
