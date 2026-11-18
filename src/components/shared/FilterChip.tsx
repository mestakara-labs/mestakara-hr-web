import type { ReactNode } from "react";
import { cn } from "cn";

/**
 * TOMBOL SARINGAN CEPAT berbentuk pil, mis. (Semua) (Di luar area) (Offline).
 * `active` = sedang dipilih (aria-pressed), jadi pembaca layar tahu statusnya.
 */
export function FilterChip({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-full border px-3 py-1 typo-label-m disabled:opacity-50",
        active ? "border-brand bg-brand-subtle text-fg-brand" : "border-border text-fg-secondary hover:bg-subtle",
      )}
    >
      {children}
    </button>
  );
}
