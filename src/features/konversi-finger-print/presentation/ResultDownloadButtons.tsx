"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import type { FingerprintConversion } from "../domain/fingerprint-conversion";
import { exportTargetsOf, formatPeriod } from "../domain/fingerprint-rules";

import { errorMessageOf } from "./conversion-error";

type ExportTarget = ReturnType<typeof exportTargetsOf>[number];

/**
 * Unduh file sambil menampilkan toast "Mengunduh ..." yang berganti menjadi berhasil / gagal.
 * Dipakai dari menu ⋮ (menu langsung tertutup, jadi tanda memuat ada di toast).
 *
 *   await downloadWithToast("Hasil Excel Karyawan Casual", () => repository.downloadResult(...));
 */
export async function downloadWithToast(label: string, run: () => Promise<string>) {
  const toastId = toast.loading(`Mengunduh ${label}...`);
  try {
    toast.success(`${await run()} berhasil diunduh`, { id: toastId });
  } catch (error) {
    toast.error(errorMessageOf(error), { id: toastId });
  }
}

/** Unduh hasil Excel satu kategori; nama file cadangan bila server tidak mengirim nama. */
function downloadResult(conversion: FingerprintConversion, target: ExportTarget) {
  return konversiFingerPrintModule.conversions.downloadResult(
    conversion.id,
    `Daftar Hadir Finger Print ${target.label} - ${formatPeriod(conversion.period)}.xlsx`,
    target.param,
  );
}

/** Unduh hasil Excel dari menu ⋮ Riwayat Konversi (tanda memuat lewat toast). */
export function downloadResultFile(conversion: FingerprintConversion, target: ExportTarget) {
  return downloadWithToast(`hasil Excel ${target.label}`, () => downloadResult(conversion, target));
}

/**
 * Tombol UNDUH HASIL EXCEL (template Daftar Hadir), satu file per kategori supaya bisa diunggah ulang:
 *
 *   Karyawan Casual / Daily Worker  -> [⤓ Unduh Excel (Template Daftar Hadir)]
 *   Semua karyawan                  -> [⤓ Unduh Excel Karyawan Casual] [⤓ Unduh Excel Daily Worker]
 *   Sedang mengunduh                -> [◌ Mengunduh...]  (tombol lain ikut nonaktif sampai selesai)
 */
export function ResultDownloadButtons({
  conversion,
  label = "Unduh Excel (Template Daftar Hadir)",
}: {
  conversion: FingerprintConversion;
  label?: string;
}) {
  const targets = exportTargetsOf(conversion.employee_category);
  /** Label tombol yang sedang mengunduh; null = tidak ada */
  const [downloading, setDownloading] = useState<string | null>(null);

  async function download(target: ExportTarget) {
    setDownloading(target.label);
    try {
      toast.success(`${await downloadResult(conversion, target)} berhasil diunduh`);
    } catch (error) {
      toast.error(errorMessageOf(error));
    } finally {
      setDownloading(null);
    }
  }

  return (
    <>
      {targets.map((target) => {
        const isBusy = downloading === target.label;
        return (
          <Button key={target.label} variant="outline" onClick={() => download(target)} disabled={downloading !== null}>
            {isBusy ? <Spinner /> : <Download />}
            {isBusy ? "Mengunduh..." : targets.length > 1 ? `Unduh Excel ${target.label}` : label}
          </Button>
        );
      })}
    </>
  );
}
