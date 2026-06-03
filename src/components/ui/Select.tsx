import type { SelectHTMLAttributes } from "react";
import { cn } from "../../lib/ui/cn";

export function Select({ options, placeholder, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { options: string[]; placeholder?: string }) {
  return (
    <select
      className={cn(
        "w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none transition-colors focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20",
        className,
      )}
      {...props}
    >
      <option value="">{placeholder ?? "Selecione"}</option>
      {options.map((option) => (
        <option key={option} value={option} className="bg-slate-950 text-slate-200">
          {option}
        </option>
      ))}
    </select>
  );
}
