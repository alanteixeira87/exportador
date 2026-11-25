import type { ReactNode } from "react";

export function Card({ title, eyebrow, subtitle, children }: { title: string; eyebrow?: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="card">
      <div className="card__topo">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2 className="titulo-secao">{title}</h2>
          {subtitle && <p className="subtitulo">{subtitle}</p>}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}
