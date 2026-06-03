import { Input } from "../ui/Input";
import type { ProcessingConfig } from "../../lib/types/processing";

export function ImportConfigCard({ config, onConfigChange }: { config: ProcessingConfig; onConfigChange: (key: keyof ProcessingConfig, value: string) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-300">Ciclo</label>
        <Input value={config.ciclo} onChange={(event) => onConfigChange("ciclo", event.target.value)} placeholder="16" />
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-300">Grupo</label>
        <Input value={config.grupo} onChange={(event) => onConfigChange("grupo", event.target.value)} placeholder="Reteste" />
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-300">Well-known</label>
        <Input value={config.wellKnown} onChange={(event) => onConfigChange("wellKnown", event.target.value)} placeholder="Well-known1" />
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-300">SLA teste</label>
        <Input value={config.slaTeste} onChange={(event) => onConfigChange("slaTeste", event.target.value)} placeholder="46087" />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <label className="block text-sm font-medium text-slate-300">Cliente</label>
        <Input value={config.cliente} disabled />
      </div>
    </div>
  );
}
