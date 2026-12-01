"use client";

import { useState } from "react";
import { Check, FingerprintPattern } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { Checkbox } from "@mestakara/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mestakara/ui/dialog";

import type { FingerprintConversion, PreviewSummary } from "../domain/fingerprint-conversion";
import { categoryLabel, formatCount, formatPeriod } from "../domain/fingerprint-rules";

interface ApplyConfirmDialogProps {
  open: boolean;
  conversion: FingerprintConversion;
  summary: PreviewSummary;
  /** ID mesin yang belum dicocokkan (scan-nya tidak ikut) */
  unresolvedIds: number;
  applying: boolean;
  onApply: () => void;
  onClose: () => void;
}

/**
 * Pop up TERAPKAN KE DAFTAR HADIR (tombol di langkah 3):
 *
 *   Terapkan ke Daftar Hadir Oktober 2026?
 *   ┌ Karyawan terisi            223 karyawan ┐
 *   │ Hari kerja (K) dari mesin  4.906 hari   │
 *   │ ID belum dicocokkan        54 ID        │
 *   └──────────────────────────────────────────┘
 *   ⚠ Dampak: tanggal yang ada scan menjadi K, termasuk 14 tanggal yang sebelumnya dari pengajuan / mobile /
 *     koreksi manual (data lama jadi referensi).
 *   [✓] Saya sudah memeriksa pratinjau dan hasil pencocokan karyawan.
 */
export function ApplyConfirmDialog(props: ApplyConfirmDialogProps) {
  const { open, applying, onClose } = props;
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !applying && onClose()}>
      <DialogContent className="sm:max-w-lg">{open && <ApplyContent {...props} />}</DialogContent>
    </Dialog>
  );
}

function ApplyContent({ conversion, summary, unresolvedIds, applying, onApply, onClose }: ApplyConfirmDialogProps) {
  const [checked, setChecked] = useState(false);

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <FingerprintPattern className="size-5 text-fg-brand" />
          Terapkan ke Daftar Hadir {formatPeriod(conversion.period)}?
        </DialogTitle>
        <DialogDescription>
          {categoryLabel(conversion.employee_category)} · {conversion.sub_unit?.name ?? "Semua subunit"}
        </DialogDescription>
      </DialogHeader>

      <dl className="flex flex-col gap-2 rounded-xl bg-subtle p-4 typo-body-m">
        <SummaryRow label={`${categoryLabel(conversion.employee_category)} terisi`} value={`${formatCount(summary.employees_filled)} karyawan`} />
        <SummaryRow label="Hari kerja (K) dari mesin" value={`${formatCount(summary.k_days)} hari`} />
        {summary.carried_over_scans > 0 && (
          <SummaryRow label="Scan dini hari ikut hari sebelumnya" value={formatCount(summary.carried_over_scans)} />
        )}
        <SummaryRow label="ID belum dicocokkan (tidak ikut)" value={`${formatCount(unresolvedIds)} ID`} tone={unresolvedIds > 0 ? "danger" : undefined} />
      </dl>

      <Alert variant="warning">
        <AlertTitle>Dampak ke data yang sudah ada</AlertTitle>
        <AlertDescription>
          Pada rentang tanggal di file, tanggal yang ada scan menjadi K menggantikan data sebelumnya dari sumber apa pun,
          termasuk {formatCount(summary.conflict_count)} tanggal dari pengajuan, aplikasi mobile, atau koreksi manual (data
          lama tetap disimpan sebagai referensi). Tanggal tanpa scan tetap memakai kode Unggah Excel selain K (I, S, C, DW,
          L) serta data mobile, pengajuan & koreksi manual; bila tidak ada, menjadi L saat Jadwal Kerja libur atau
          dikosongkan. Konversi yang diterapkan sebelumnya untuk periode & kelompok ini menjadi Tergantikan.
          {summary.k_over_limit > 0 && ` ${formatCount(summary.k_over_limit)} hari K melebihi batas hari karyawan Casual (peringatan saja).`}
        </AlertDescription>
      </Alert>

      <label className="flex items-start gap-2 typo-body-m text-fg-primary">
        <Checkbox checked={checked} onCheckedChange={(value) => setChecked(value === true)} className="mt-0.5" />
        Saya sudah memeriksa pratinjau dan hasil pencocokan karyawan.
      </label>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={applying}>
          Batal
        </Button>
        <Button onClick={onApply} disabled={!checked || applying}>
          <Check />
          {applying ? "Menerapkan..." : "Terapkan"}
        </Button>
      </DialogFooter>
    </>
  );
}

function SummaryRow({ label, value, tone }: { label: string; value: string; tone?: "danger" }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-fg-secondary">{label}</dt>
      <dd className={tone === "danger" ? "typo-label-m text-fg-danger" : "typo-label-m text-fg-heading"}>{value}</dd>
    </div>
  );
}
