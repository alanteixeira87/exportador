import type { ReactNode } from "react";

const severityStyles: Record<string, string> = {
  critico: "bg-rose-500/15 text-rose-200",
  mapeamento: "bg-amber-500/15 text-amber-200",
  obrigatorio: "bg-sky-500/15 text-sky-200",
  alerta: "bg-slate-600/15 text-slate-200",
};

export function Badge({ children, severity }: { children: ReactNode; severity: string }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${severityStyles[severity] ?? severityStyles.alerta}`}>
      {children}
    </span>
  );
}
