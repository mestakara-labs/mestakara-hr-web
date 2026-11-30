"use client";

import Link from "next/link";
import { ArrowRight, CircleCheck, Eye, FingerprintPattern, Link2, UserX, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { cn } from "cn";

import { PageError } from "@/components/shared/PageState";

import type { FingerprintConversion } from "../domain/fingerprint-conversion";
import { CONVERSION_WIZARD_URL, categoryLabel, formatCount, formatPeriod, mappingTabUrl } from "../domain/fingerprint-rules";

import { ResultDownloadButtons } from "./ResultDownloadButtons";
import { formatShortDateTime } from "./TwoLine";

/** Unggah Absensi membuka tab kategori yang sama (?kategori=casual|daily-worker). */
const ATTENDANCE_URL: Record<FingerprintConversion["employee_category"], string> = {
  casual: "/dashboard/unggah-absensi?kategori=casual",
  daily_worker: "/dashboard/unggah-absensi?kategori=daily-worker",
  // Semua karyawan: buka tab Casual dulu (tab Daily Worker ada di sebelahnya).
  all: "/dashboard/unggah-absensi?kategori=casual",
};

/**
 * LANGKAH 4: SELESAI (setelah diterapkan).
 *
 *   (✓) Daftar Hadir Karyawan Casual Oktober 2026 sudah diperbarui
 *       223 karyawan · 4.906 hari K bersumber Finger Print. Diterapkan ... oleh Rina Admin.
 *       [Konversi File Lain] [Unduh Hasil Excel] [Buka Unggah Absensi →]
 *   Karyawan terisi | Hari K dari mesin | Tidak ditimpa (mobile/manual) | Data lama yang digantikan
 *   Perlu Ditindaklanjuti
 *   - 54 ID mesin tidak dikenal  [Cocokkan]
 *   - 19 karyawan tanpa data sama sekali
 */
export function DoneStep({ conversion, onShowPreview }: { conversion: FingerprintConversion; onShowPreview: () => void }) {
  const result = conversion.apply_result;
  if (!result) return <PageError message="Hasil penerapan belum tersedia. Muat ulang halaman." />;

  const title = `Daftar Hadir ${categoryLabel(conversion.employee_category)} ${formatPeriod(conversion.period)} sudah diperbarui`;

  return (
    <>
      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-success-subtle">
              <CircleCheck className="size-7 text-fg-success" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 className="typo-h4 text-fg-heading">{title}</h2>
              <p className="typo-body-m text-fg-secondary">
                {formatCount(result.employees_filled)} karyawan · {formatCount(result.k_days)} hari K bersumber Finger Print.
                Diterapkan {formatShortDateTime(result.applied_at)}
                {result.applied_by && ` oleh ${result.applied_by.name}`} dan tercatat di Log Audit.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link href={CONVERSION_WIZARD_URL}>
                  <FingerprintPattern />
                  Konversi File Lain
                </Link>
              </Button>
              <ResultDownloadButtons conversion={conversion} label="Unduh Hasil Excel" />
              <Button asChild>
                <Link href={ATTENDANCE_URL[conversion.employee_category]}>
                  Buka Unggah Absensi
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>

          <dl className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Karyawan terisi" value={`${formatCount(result.employees_filled)} dari ${formatCount(result.active_employees)}`} />
            <Stat label="Hari K dari mesin" value={formatCount(result.k_days)} />
            <Stat
              label="Tidak ditimpa (mobile/manual)"
              value={`${formatCount(result.kept_days)} tanggal · ${formatCount(result.conflict_count)} konflik`}
            />
            <Stat
              label="Data lama yang digantikan"
              value={result.superseded_conversions.map((item) => item.file_name).join(", ") || "Tidak ada"}
            />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Perlu Ditindaklanjuti</CardTitle>
          <CardDescription>Bisa dikerjakan sekarang atau nanti dari Riwayat Konversi.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {result.unknown_id_count === 0 && result.without_data_count === 0 && (
            <p className="typo-body-s text-fg-secondary">Tidak ada yang perlu ditindaklanjuti.</p>
          )}
          {result.unknown_id_count > 0 && (
            <Todo
              icon={UserX}
              tone="danger"
              title={`${formatCount(result.unknown_id_count)} ID mesin tidak dikenal`}
              description="Scan-nya belum masuk Daftar Hadir. Cocokkan lewat konversi file yang sama (langkah Cocokkan Karyawan), lalu terapkan ulang. Pasangan yang disimpan tercatat di Pemetaan ID Mesin."
              action={
                <Button variant="outline" size="sm" asChild>
                  <Link href={mappingTabUrl()}>
                    <Link2 />
                    Pemetaan ID Mesin
                  </Link>
                </Button>
              }
            />
          )}
          {result.without_data_count > 0 && (
            <Todo
              icon={Users}
              tone="neutral"
              title={`${formatCount(result.without_data_count)} karyawan tanpa data sama sekali`}
              description="Tidak ada di mesin maupun aplikasi mobile. Daftar Hadir mereka kosong; isi lewat Koreksi Manual di Unggah Absensi bila perlu."
            />
          )}
          <Button variant="ghost" size="sm" className="self-start" onClick={onShowPreview}>
            <Eye />
            Lihat Pratinjau Hasil
          </Button>
        </CardContent>
      </Card>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="typo-body-s text-fg-tertiary">{label}</dt>
      <dd className="typo-label-m text-fg-heading">{value}</dd>
    </div>
  );
}

function Todo({
  icon: Icon,
  tone,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  tone: "danger" | "neutral";
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          tone === "danger" ? "bg-danger-subtle text-fg-danger" : "bg-muted text-fg-secondary",
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="typo-label-m text-fg-heading">{title}</p>
        <p className="typo-body-s text-fg-secondary">{description}</p>
      </div>
      {action}
    </div>
  );
}
