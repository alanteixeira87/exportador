import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "../../lib/ui/cn";

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }>(
  ({ className, variant = "primary", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          variant === "primary" && "bg-cyan-500 text-slate-950 hover:bg-cyan-400",
          variant === "secondary" && "bg-slate-800 text-slate-100 hover:bg-slate-700",
          variant === "ghost" && "bg-transparent text-slate-200 hover:bg-slate-800",
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
