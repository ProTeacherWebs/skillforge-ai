import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "accent" | "warm" | "success" | "danger" | "outline";
}

const badgeVariants: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-subtle text-ink border-transparent",
  accent: "bg-accent-soft text-accent border-transparent",
  warm: "bg-amber-500/12 text-warm border-transparent",
  success: "bg-emerald-500/12 text-success border-transparent",
  danger: "bg-red-500/12 text-danger border-transparent",
  outline: "bg-transparent text-muted border-line",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-medium",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}
