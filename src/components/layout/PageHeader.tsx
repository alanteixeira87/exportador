export function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-card">
      <h1 className="text-3xl font-semibold text-white">{title}</h1>
      <p className="mt-3 text-slate-400">{subtitle}</p>
    </div>
  );
}
