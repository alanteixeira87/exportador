import { useRef } from "react";
import { Calendar } from "lucide-react";

// O <input type="date"> sempre mostra a data no idioma do navegador. Por isso a data é
// exibida aqui (mês/dia/ano) e o campo nativo, invisível, serve só para abrir o calendário.
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (iso: string) => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const [year, month, day] = value.split("-");
  const text = value ? `${month}/${day}/${year}` : "Selecione a data";

  return (
    <div className="campo">
      <span className="campo__rotulo">{label}</span>
      <div className="relative">
        <button
          type="button"
          className="input flex cursor-pointer items-center justify-between text-left"
          aria-label={`${label}: ${text}`}
          onClick={() => picker.current?.showPicker()}
        >
          {text}
          <Calendar size={18} aria-hidden="true" />
        </button>
        <input
          ref={picker}
          type="date"
          className="pointer-events-none absolute bottom-0 left-0 h-0 w-full opacity-0"
          tabIndex={-1}
          aria-hidden="true"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}
