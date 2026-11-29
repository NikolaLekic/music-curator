import type { ReactNode } from "react";

type BadgeVariant = "default" | "accent" | "warning";

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
}

const variantToClassName: Record<BadgeVariant, string> = {
  default: "badge",
  accent: "badge badge-accent",
  warning: "badge badge-warning",
};

export function Badge({ children, variant = "default" }: BadgeProps) {
  return <span className={variantToClassName[variant]}>{children}</span>;
}
