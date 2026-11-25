import type { SelectHTMLAttributes } from "react";
import { cn } from "../../lib/ui/cn";

export function Select({ options, placeholder, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { options: string[]; placeholder?: string }) {
  return (
    <select className={cn("select", props.value ? "ativo" : "", className)} aria-label={placeholder} {...props}>
      <option value="">{placeholder ?? "Selecione"}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
