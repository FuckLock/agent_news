import type { LucideIcon } from "lucide-react";

type EmptyStateProps = {
  actionHref?: string;
  actionLabel?: string;
  icon: LucideIcon;
  title: string;
  description: string;
};

export function EmptyState({
  actionHref,
  actionLabel,
  icon: Icon,
  title,
  description,
}: EmptyStateProps) {
  return (
    <section className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5 text-center">
      <Icon aria-hidden="true" className="size-6 text-[var(--gar-brand)]" />
      <div className="space-y-1">
        <h2 className="text-[15px] font-semibold text-[var(--gar-text-primary)]">
          {title}
        </h2>
        <p className="mx-auto max-w-64 text-xs leading-5 text-[var(--gar-text-secondary)]">
          {description}
        </p>
      </div>
      {actionHref && actionLabel ? (
        <a
          className="inline-flex h-9 items-center rounded-[6px] bg-[var(--gar-brand)] px-3 text-xs font-semibold text-white"
          href={actionHref}
        >
          {actionLabel}
        </a>
      ) : null}
    </section>
  );
}
