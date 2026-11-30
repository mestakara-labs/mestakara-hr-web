import { CalendarDays, FileSpreadsheet } from "lucide-react";

import type { FingerprintConversion } from "../domain/fingerprint-conversion";
import { categoryLabel, formatPeriodRange } from "../domain/fingerprint-rules";

/**
 * Bilah konteks di atas langkah 2 & 3:
 *
 *   📄 Finger Print Oktober 2026.xlsx      📅 Oktober 2026 (01–31 Okt) | Karyawan Casual · Semua subunit
 */
export function ConversionContextBar({ conversion }: { conversion: FingerprintConversion }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-subtle px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="flex min-w-0 items-center gap-2 typo-label-m text-fg-heading">
        <FileSpreadsheet className="size-4 shrink-0 text-fg-brand" />
        <span className="truncate">{conversion.file_name}</span>
      </span>
      <span className="flex flex-wrap items-center gap-2 typo-body-s text-fg-primary">
        <CalendarDays className="size-4 text-fg-secondary" />
        {formatPeriodRange(conversion.period)}
        <span className="h-4 w-px bg-border" />
        {categoryLabel(conversion.employee_category)} · {conversion.sub_unit?.name ?? "Semua subunit"}
      </span>
    </div>
  );
}
