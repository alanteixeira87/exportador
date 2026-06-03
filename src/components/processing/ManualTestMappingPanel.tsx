import { Save } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

export type ManualTestMappingValue = {
  planoDeTeste: string;
  testePrincipal: string;
};

type ManualTestMappingPanelProps = {
  tests: string[];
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
      <div className="flex flex-col gap-3 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-amber-100 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-semibold">Correção manual de testes sem De/Para</p>
          <p className="mt-1 text-sm text-amber-100/80">
            Preencha Plano de teste e Teste Principal para reprocessar esses registros.
          </p>
        </div>
        <Button onClick={onApply} disabled={completedCount === 0} variant="secondary">
          <Save className="mr-2 h-4 w-4" /> Aplicar correções
        </Button>
      </div>

      <div className="max-h-[420px] overflow-auto rounded-lg border border-slate-800 bg-slate-950">
        <table className="min-w-[900px] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-slate-900 text-slate-300">
            <tr>
              <th className="border-b border-slate-800 px-3 py-3 text-left font-semibold">Teste recebido</th>
              <th className="border-b border-slate-800 px-3 py-3 text-left font-semibold">Ticket para consulta</th>
              <th className="border-b border-slate-800 px-3 py-3 text-left font-semibold">Plano de teste</th>
              <th className="border-b border-slate-800 px-3 py-3 text-left font-semibold">Teste Principal</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((testName, index) => (
              <tr key={testName} className={index % 2 === 0 ? "bg-slate-950" : "bg-slate-900/70"}>
                <td className="max-w-[360px] border-b border-slate-800 px-3 py-3 text-slate-200">
                  <span className="block truncate" title={testName}>{testName}</span>
                </td>
                <td className="min-w-[260px] border-b border-slate-800 px-3 py-3">
                  <div className="flex gap-2">
                    <Input
                      value={lookupTickets[testName] ?? ""}
                      onChange={(event) => onLookupTicketChange(testName, event.target.value)}
                      placeholder="Ticket original"
                    />
                    <Button type="button" variant="secondary" onClick={() => onLookupTicket(testName)}>
                      Consultar
                    </Button>
                  </div>
                  {lookupMessages[testName] && <p className="mt-2 text-xs text-slate-400">{lookupMessages[testName]}</p>}
                </td>
                <td className="border-b border-slate-800 px-3 py-3">
                  <Input
                    value={values[testName]?.planoDeTeste ?? ""}
                    onChange={(event) => onChange(testName, "planoDeTeste", event.target.value)}
                    placeholder="Plano de teste"
                  />
                </td>
                <td className="border-b border-slate-800 px-3 py-3">
                  <Input
                    value={values[testName]?.testePrincipal ?? ""}
                    onChange={(event) => onChange(testName, "testePrincipal", event.target.value)}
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
