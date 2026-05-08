"use client";

import { Eye, EyeOff, KeyRound } from "lucide-react";

type CredentialFieldProps = {
  configured: boolean;
  label: string;
  maskedValue?: string;
  value: string;
  onChange: (value: string) => void;
};

export function CredentialField({
  configured,
  label,
  maskedValue,
  value,
  onChange,
}: CredentialFieldProps) {
  const inputType = value.length > 0 ? "password" : "text";

  return (
    <label className="grid gap-1.5 text-xs font-semibold text-[var(--gar-text-secondary)]">
      <span>{label}</span>
      <span className="flex min-h-10 items-center rounded-[6px] border border-[var(--gar-border)] bg-[var(--gar-surface)] px-3 focus-within:border-[var(--gar-brand)]">
        <KeyRound aria-hidden="true" className="mr-2 size-4 text-[var(--gar-text-muted)]" />
        <input
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--gar-text-primary)] outline-none placeholder:text-[var(--gar-text-muted)]"
          onChange={(event) => onChange(event.target.value)}
          placeholder={configured ? (maskedValue ?? "已配置") : "输入后保存"}
          type={inputType}
          value={value}
        />
        {configured ? (
          value ? (
            <EyeOff aria-hidden="true" className="ml-2 size-4 text-[var(--gar-text-muted)]" />
          ) : (
            <Eye aria-hidden="true" className="ml-2 size-4 text-[var(--gar-text-muted)]" />
          )
        ) : null}
      </span>
    </label>
  );
}
