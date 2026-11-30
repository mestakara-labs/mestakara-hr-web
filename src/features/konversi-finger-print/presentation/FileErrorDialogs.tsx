"use client";

import { FileX, RefreshCw, TriangleAlert, Upload } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mestakara/ui/dialog";

import { formatPeriod, formatPeriodRange } from "../domain/fingerprint-rules";

import { SampleDownloadButton } from "./SampleDownloadButton";

interface PeriodMismatchDialogProps {
  /** Periode di file, "YYYY-MM"; null = tertutup */
  filePeriod: string | null;
  /** Periode terpilih, "YYYY-MM" */
  selectedPeriod: string;
  /** Pesan dari server (berisi rentang tanggal di file) */
  message: string;
  onChangeFile: () => void;
  onUseFilePeriod: (period: string) => void;
}

/**
 * Pop up PERIODE DI FILE BERBEDA (setelah file dibaca):
 *
 *   ⚠ Periode di File Berbeda
 *   Periode terpilih   Oktober 2026 (01–31 Okt)
 *   Periode di file    September 2026
 *                              [Ganti File] [Pakai Periode September 2026]
 */
export function PeriodMismatchDialog({ filePeriod, selectedPeriod, message, onChangeFile, onUseFilePeriod }: PeriodMismatchDialogProps) {
  return (
    <Dialog open={filePeriod !== null} onOpenChange={(open) => !open && onChangeFile()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleAlert className="size-5 text-fg-warning" />
            Periode di File Berbeda
          </DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>

        {filePeriod && (
          <dl className="flex flex-col gap-2 rounded-xl bg-subtle p-4 typo-body-m">
            <div className="flex justify-between gap-3">
              <dt className="text-fg-secondary">Periode terpilih</dt>
              <dd className="typo-label-m text-fg-heading">{formatPeriodRange(selectedPeriod)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fg-secondary">Periode di file</dt>
              <dd className="typo-label-m text-fg-warning">{formatPeriod(filePeriod)}</dd>
            </div>
          </dl>
        )}
        <p className="typo-body-s text-fg-secondary">
          Rentang tanggal di file harus berada di dalam periode terpilih. Pilih file lain, atau pindah ke periode yang sesuai
          dengan file.
        </p>

        <DialogFooter>
          <Button variant="outline" onClick={onChangeFile}>
            <RefreshCw />
            Ganti File
          </Button>
          {filePeriod && <Button onClick={() => onUseFilePeriod(filePeriod)}>Pakai Periode {formatPeriod(filePeriod)}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface FileNotRecognizedDialogProps {
  open: boolean;
  message: string;
  onPickOther: () => void;
}

/**
 * Pop up FILE TIDAK DIKENALI: isi file bukan laporan "Daftar Catatan" dari mesin, atau lebih dari satu sheet.
 */
export function FileNotRecognizedDialog({ open, message, onPickOther }: FileNotRecognizedDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onPickOther()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileX className="size-5 text-fg-danger" />
            File Tidak Dikenali
          </DialogTitle>
          <DialogDescription>File ini tidak bisa dikonversi.</DialogDescription>
        </DialogHeader>

        <Alert variant="danger">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
        <div className="flex flex-col gap-1.5 typo-body-s text-fg-secondary">
          <p className="typo-label-m text-fg-heading">Yang bisa dilakukan</p>
          <p>1. Ekspor ulang dari mesin/aplikasi finger print memakai laporan &quot;Daftar Catatan&quot; (bukan log mentah).</p>
          <p>2. Pastikan file hanya berisi satu sheet, yaitu laporan finger print tersebut.</p>
          <p>3. Unduh contoh file untuk melihat susunan yang dibaca sistem.</p>
        </div>

        <DialogFooter>
          <SampleDownloadButton />
          <Button onClick={onPickOther}>
            <Upload />
            Pilih File Lain
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
