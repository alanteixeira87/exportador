import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "../../lib/ui/cn";

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }>(
  ({ className, variant = "primary", ...props }, ref) => {
    return <button ref={ref} className={cn("btn", variant === "primary" && "btn--primario", className)} {...props} />;
  },
);
Button.displayName = "Button";
