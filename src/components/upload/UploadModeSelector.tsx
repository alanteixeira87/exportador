import { Button } from "../ui/Button";

export function UploadModeSelector({ mode, onChange }: { mode: "single" | "split"; onChange: (mode: "single" | "split") => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Button type="button" variant={mode === "single" ? "primary" : "secondary"} onClick={() => onChange("single")}>
        Planilha única
      </Button>
      <Button type="button" variant={mode === "split" ? "primary" : "secondary"} onClick={() => onChange("split")}>
        Base principal + Reexecução
      </Button>
    </div>
  );
}
