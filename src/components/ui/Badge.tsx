import type { ReactNode } from "react";

const severityStyles: Record<string, string> = {
  critico: "badge--FALHA",
  mapeamento: "badge--PENDENTE",
  obrigatorio: "badge--info",
  alerta: "badge--neutro",
};

export function Badge({ children, severity }: { children: ReactNode; severity: string }) {
  return <span className={`badge ${severityStyles[severity] ?? severityStyles.alerta}`}>{children}</span>;
}
