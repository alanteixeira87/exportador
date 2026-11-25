import { AlertTriangle, DatabaseZap, FileSpreadsheet, TableProperties, Wrench } from "lucide-react";

export type View = "atualizar" | "arquivos" | "importacao" | "correcao" | "inconsistencias";

export const VIEW_TITLES: Record<View, string> = {
  atualizar: "Atualizar base",
  arquivos: "Arquivos e configuração",
  importacao: "Prévia da importação",
  correcao: "Correção manual",
  inconsistencias: "Inconsistências",
};

const MENU = [
  { secao: "Base", itens: [{ view: "atualizar", Icon: DatabaseZap }] },
  { secao: "Importação", itens: [{ view: "arquivos", Icon: FileSpreadsheet }] },
  {
    secao: "Revisão",
    itens: [
      { view: "importacao", Icon: TableProperties },
      { view: "correcao", Icon: Wrench },
      { view: "inconsistencias", Icon: AlertTriangle },
    ],
  },
] as const;

type SidebarProps = {
  view: View;
  open: boolean;
  collapsed: boolean;
  counts: Partial<Record<View, number>>;
  onSelect: (view: View) => void;
  onClose: () => void;
};

export function Sidebar({ view, open, collapsed, counts, onSelect, onClose }: SidebarProps) {
  return (
    <>
      <div className={`sidebar__fundo ${open ? "aberta" : ""}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? "aberta" : ""} ${collapsed ? "recolhida" : ""}`} aria-label="Menu principal">
        <div className="sidebar__marca">
          <div className="sidebar__logo" aria-hidden="true">D</div>
          <div className="sidebar__textos">
            <div className="sidebar__nome">dashboardsig</div>
            <div className="sidebar__sub">Reexecuções</div>
          </div>
        </div>
        <nav className="sidebar__nav">
          {MENU.map((section) => (
            <div key={section.secao}>
              <div className="sidebar__secao">{section.secao}</div>
              {section.itens.map(({ view: itemView, Icon }) => (
                <button
                  key={itemView}
                  type="button"
                  className={`sidebar__item ${view === itemView ? "ativo" : ""}`}
                  aria-current={view === itemView ? "page" : undefined}
                  title={collapsed ? VIEW_TITLES[itemView] : undefined}
                  onClick={() => {
                    onSelect(itemView);
                    onClose();
                  }}
                >
                  <span className="sidebar__icone" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <span className="sidebar__rotulo">{VIEW_TITLES[itemView]}</span>
                  {!!counts[itemView] && <span className="sidebar__novo">{counts[itemView]}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
