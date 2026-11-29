import { UserCog } from "lucide-react";

/**
 * RINGKASAN AKUN di atas tabel Karyawan yang Dikelola:
 *
 *   (ikon) Dedi Kurniawan · 198806212012
 *          Admin Sub Unit · Agrowisata Gunung Mas · dedi.k@agrowisata.test
 */
export function AccountSummaryBar({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-fg-brand">
        <UserCog className="size-4.5" />
      </span>
      <div className="min-w-0">
        <p className="typo-label-m text-fg-heading">{title}</p>
        <p className="typo-body-s text-fg-secondary">{subtitle}</p>
      </div>
    </div>
  );
}

/** "Dedi Kurniawan" + NIK -> "Dedi Kurniawan · 198806212012" (tanpa NIK: nama saja). */
export function personTitle(name: string, nik: string | null | undefined): string {
  return nik ? `${name} · ${nik}` : name;
}
