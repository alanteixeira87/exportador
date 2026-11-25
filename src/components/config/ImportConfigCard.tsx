import { excelSerialToIso, isoToExcelSerial } from "../../lib/excel/excelDate";
import { DateField } from "../ui/DateField";
import { Input } from "../ui/Input";
import type { ProcessingConfig } from "../../lib/types/processing";

const FIELDS: Array<{ key: Exclude<keyof ProcessingConfig, "cliente" | "slaTeste">; label: string; placeholder: string }> = [
  { key: "ciclo", label: "Ciclo", placeholder: "16" },
  { key: "grupo", label: "Grupo", placeholder: "Reteste" },
  { key: "wellKnown", label: "Well-known", placeholder: "Well-known1" },
];

export function ImportConfigCard({ config, onConfigChange }: { config: ProcessingConfig; onConfigChange: (key: keyof ProcessingConfig, value: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {FIELDS.map((field) => (
        <label key={field.key} className="campo">
          <span className="campo__rotulo">{field.label}</span>
          <Input value={config[field.key]} onChange={(event) => onConfigChange(field.key, event.target.value)} placeholder={field.placeholder} />
        </label>
      ))}
      <DateField
        label="SLA teste *"
        value={excelSerialToIso(config.slaTeste)}
        onChange={(iso) => onConfigChange("slaTeste", isoToExcelSerial(iso))}
      />
      <label className="campo sm:col-span-2">
        <span className="campo__rotulo">Cliente</span>
        <Input value={config.cliente} disabled />
      </label>
    </div>
  );
}
