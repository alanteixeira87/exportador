import { Button } from "../ui/Button";

export function UploadModeSelector({ mode, onChange }: { mode: "single" | "split"; onChange: (mode: "single" | "split") => void }) {
  return (
    <div className="opcoes">
      <Button type="button" variant={mode === "single" ? "primary" : "secondary"} aria-pressed={mode === "single"} onClick={() => onChange("single")}>
        Planilha única
      </Button>
      <Button type="button" variant={mode === "split" ? "primary" : "secondary"} aria-pressed={mode === "split"} onClick={() => onChange("split")}>
        Base principal + Reexecução
      </Button>
    </div>
  );
}
