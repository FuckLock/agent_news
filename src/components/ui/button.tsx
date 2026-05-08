import type { LucideIcon } from "lucide-react";

type ButtonProps = {
  children: React.ReactNode;
  icon?: LucideIcon;
  title: string;
  variant?: "primary" | "secondary" | "ghost";
};

const variantClassName: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-[var(--gar-brand)] text-white",
  secondary:
    "border border-[var(--gar-border)] bg-[var(--gar-surface)] text-[var(--gar-text-primary)]",
  ghost: "text-[var(--gar-text-secondary)] hover:bg-[var(--gar-surface-alt)]",
};

export function Button({
  children,
  icon: Icon,
  title,
  variant = "secondary",
}: ButtonProps) {
  return (
    <button
      className={[
        "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[6px] px-4 text-[13px] font-semibold",
        "transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gar-brand)]",
        variantClassName[variant],
      ].join(" ")}
      title={title}
      type="button"
    >
      {Icon ? <Icon aria-hidden="true" className="size-4" /> : null}
      <span>{children}</span>
    </button>
  );
}
