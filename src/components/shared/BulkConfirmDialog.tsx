"use client";

import { useState, type ReactNode } from "react";
import { TriangleAlert, type LucideIcon } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Checkbox } from "@mestakara/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { Label } from "@mestakara/ui/label";
import { Spinner } from "@mestakara/ui/spinner";
import { Textarea } from "@mestakara/ui/textarea";

/** Satu kotak angka di atas, mis. { value: 2, label: "Pengajuan" } atau { value: "5 hari", label: "Hari Izin/Cuti" }. */
export interface BulkStat {
  value: ReactNode;
  label: string;
}

/** Satu dampak setelah aksi, mis. { icon: CalendarCheck, text: "Rekap Daftar Hadir terisi otomatis." }. */
export interface BulkImpact {
  icon: LucideIcon;
  text: ReactNode;
}

interface BulkConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  /** 2–4 kotak angka ringkas */
  stats: BulkStat[];
  /** Daftar rincian per baris yang dipilih (isi bebas, mis. nama + jenis + jumlah hari) */
  details?: ReactNode;
  /** Judul bagian dampak; bawaan "Dampak setelah disetujui" */
  impactTitle?: string;
  impacts?: BulkImpact[];
  /** Peringatan kuning, mis. "Kedua pengajuan punya lampiran..." */
  warning?: ReactNode;
  /** Tulisan centang wajib sebelum tombol aksi aktif; kosong = tanpa centang */
  checkLabel?: string;
  /** Tampilkan isian catatan (opsional) dengan petunjuk ini; kosong = tanpa catatan */
  notePlaceholder?: string;
  /** Judul isian catatan; bawaan "Catatan untuk Karyawan" */
  noteLabel?: string;
  /** Tulisan tombol aksi, mis. "Setujui 2 Pengajuan" */
  confirmLabel: string;
  confirmIcon?: LucideIcon;
  /** Dijalankan saat tombol aksi diklik, dengan isi catatan ("" bila kosong). Pop up tidak menutup sendiri. */
  onConfirm: (note: string) => void;
  /** true selama aksi sedang dikirim (tombol dikunci, ada spinner) */
  busy?: boolean;
}

/**
 * KONFIRMASI AKSI MASSAL dengan rekap singkat lebih dulu (desain v2, pola bersama B.6):
 *
 *   ┌ (ikon) Setujui 2 pengajuan terpilih? ──────────────── × ┐
 *   │ Periksa rekap singkat di bawah.                          │
 *   │ ┌ 2 ─────────┐ ┌ 2 ─────────┐ ┌ 5 hari ──────┐           │  stats
 *   │ │ Pengajuan  │ │ Karyawan   │ │ Hari Izin/Cuti│           │
 *   │ RINCIAN        (details)                                 │
 *   │ DAMPAK SETELAH DISETUJUI                                 │  impacts
 *   │ ⚠ Kedua pengajuan punya lampiran...                      │  warning
 *   │ ☑ Saya sudah memeriksa lampiran dan rincian di atas      │  checkLabel (wajib)
 *   │ Catatan untuk Karyawan [..........................]      │  notePlaceholder
 *   │ [Batal]                            [✓ Setujui 2 Pengajuan]│
 *   └──────────────────────────────────────────────────────────┘
 *
 * Setelah onConfirm selesai, tutup pop up dari luar lalu tampilkan hasilnya dengan showBulkResult (lib/bulk-result.ts).
 */
export function BulkConfirmDialog(props: BulkConfirmDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={(isOpen) => !isOpen && !props.busy && props.onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {/* Dibuat ulang setiap kali dibuka: centang & catatan selalu mulai kosong. */}
        {props.open && <BulkConfirmBody {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function BulkConfirmBody({
  onClose,
  icon: Icon,
  title,
  description,
  stats,
  details,
  impactTitle = "Dampak setelah disetujui",
  impacts,
  warning,
  checkLabel,
  notePlaceholder,
  noteLabel = "Catatan untuk Karyawan",
  confirmLabel,
  confirmIcon: ConfirmIcon,
  onConfirm,
  busy = false,
}: BulkConfirmDialogProps) {
  const [checked, setChecked] = useState(false);
  const [note, setNote] = useState("");
  const canConfirm = (!checkLabel || checked) && !busy;

  return (
    <>
      <DialogHeader className="flex-row items-start gap-3 text-left">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-fg-brand">
          <Icon className="size-5" />
        </span>
        <div className="flex flex-col gap-1">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-2 sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-0.5 rounded-md bg-subtle px-3 py-2.5">
            <span className="typo-h3 text-fg-brand tabular-nums">{stat.value}</span>
            <span className="typo-body-s text-fg-secondary">{stat.label}</span>
          </div>
        ))}
      </div>

      {details && (
        <section className="flex flex-col gap-2">
          <h3 className="typo-overline text-fg-tertiary">Rincian</h3>
          <div className="max-h-60 overflow-y-auto rounded-md border border-border">{details}</div>
        </section>
      )}

      {impacts && impacts.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="typo-overline text-fg-tertiary">{impactTitle}</h3>
          <ul className="flex flex-col gap-1.5">
            {impacts.map((impact, index) => (
              <li key={index} className="flex items-start gap-2 typo-body-s text-fg-secondary">
                <impact.icon className="mt-0.5 size-3.5 shrink-0 text-fg-brand" />
                <span>{impact.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {warning && (
        <div className="flex items-start gap-2 rounded-md bg-warning-subtle px-3 py-2.5 typo-body-s text-fg-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <div>{warning}</div>
        </div>
      )}

      {checkLabel && (
        <div className="flex items-start gap-2">
          <Checkbox
            id="bulk-confirm-check"
            checked={checked}
            onCheckedChange={(value) => setChecked(value === true)}
            disabled={busy}
          />
          <Label htmlFor="bulk-confirm-check" className="typo-body-m font-normal">
            {checkLabel}
          </Label>
        </div>
      )}

      {notePlaceholder && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="bulk-confirm-note">{noteLabel}</Label>
          <Textarea
            id="bulk-confirm-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={notePlaceholder}
            disabled={busy}
            rows={3}
          />
        </div>
      )}

      <DialogFooter className="sm:justify-between">
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button type="button" onClick={() => onConfirm(note.trim())} disabled={!canConfirm}>
          {busy ? <Spinner /> : ConfirmIcon && <ConfirmIcon />}
          {confirmLabel}
        </Button>
      </DialogFooter>
    </>
  );
}
