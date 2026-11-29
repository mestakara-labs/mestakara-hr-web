"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Checkbox } from "@mestakara/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@mestakara/ui/radio-group";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";

import { ApiError } from "@/lib/http-client";

import type { OvertimeRecapQuery, RecapExportFormat, RecapExportLayout } from "../domain/overtime-recap";
import { rekapLemburModule } from "../rekap-lembur.factory";

interface ExportRecapDialogProps {
  /** Format awal (tombol yang diklik); null = tertutup */
  initialFormat: RecapExportFormat | null;
  query: OvertimeRecapQuery | null;
  /** Mis. "Periode 1–22 Nov 2026 · semua subunit · 11 karyawan" */
  description: string;
  onClose: () => void;
}

const LAYOUTS: { value: RecapExportLayout; label: string; hint: string }[] = [
  { value: "per_employee", label: "Rekap per karyawan", hint: "Satu baris per karyawan, sama dengan tabel di halaman." },
  { value: "per_date", label: "Rincian per tanggal", hint: "Satu baris per lembur, lengkap dengan jam diajukan, jam disetujui, dan perhitungan biaya." },
];

/**
 * DIALOG EKSPOR REKAP LEMBUR (desain v2):
 *
 *   Format    (•) Excel (.xlsx)  ( ) PDF
 *   Isi Berkas (•) Rekap per karyawan  ( ) Rincian per tanggal
 *   ☑ Sertakan ringkasan per subunit dan per status karyawan
 *   [Batal]                                                   [⤓ Ekspor]
 *
 * Saringan & urutan sama dengan tabel di halaman. Berkas disusun backend.
 */
export function ExportRecapDialog({ initialFormat, query, description, onClose }: ExportRecapDialogProps) {
  return (
    <Dialog open={initialFormat !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {initialFormat && <ExportBody key={initialFormat} initialFormat={initialFormat} query={query} description={description} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function ExportBody({ initialFormat, query, description, onClose }: Omit<ExportRecapDialogProps, "initialFormat"> & { initialFormat: RecapExportFormat }) {
  const [format, setFormat] = useState<RecapExportFormat>(initialFormat);
  const [layout, setLayout] = useState<RecapExportLayout>("per_employee");
  const [includeSummary, setIncludeSummary] = useState(true);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!query) return;
    setBusy(true);
    try {
      const fileName = await rekapLemburModule.repository.exportRecap(
        query,
        { format, layout, include_summary: includeSummary },
        `Rekap Lembur ${query.date_from} sd ${query.date_to}.${format}`,
      );
      toast.success("Ekspor berhasil", { description: fileName });
      onClose();
    } catch (error) {
      toast.error("Ekspor gagal", { description: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success-subtle text-fg-success">
            <Download className="size-5" />
          </span>
          <div>
            <DialogTitle>Ekspor Rekap Lembur</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="typo-label-m text-fg-heading">Format</p>
          <RadioGroup value={format} onValueChange={(value) => setFormat(value as RecapExportFormat)} className="flex gap-6" aria-label="Format">
            {(["xlsx", "pdf"] as const).map((value) => (
              <label key={value} htmlFor={`format-${value}`} className="flex cursor-pointer items-center gap-2 typo-body-m">
                <RadioGroupItem id={`format-${value}`} value={value} />
                {value === "xlsx" ? "Excel (.xlsx)" : "PDF"}
              </label>
            ))}
          </RadioGroup>
        </div>

        <div className="flex flex-col gap-2">
          <p className="typo-label-m text-fg-heading">Isi Berkas</p>
          <RadioGroup value={layout} onValueChange={(value) => setLayout(value as RecapExportLayout)} className="flex flex-col gap-3" aria-label="Isi berkas">
            {LAYOUTS.map((item) => (
              <label key={item.value} htmlFor={`layout-${item.value}`} className="flex cursor-pointer items-start gap-2">
                <RadioGroupItem id={`layout-${item.value}`} value={item.value} className="mt-0.5" />
                <span>
                  <span className="block typo-body-m text-fg-primary">{item.label}</span>
                  <span className="block typo-body-s text-fg-tertiary">{item.hint}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </div>

        <label htmlFor="include-summary" className="flex cursor-pointer items-center gap-2 typo-body-m">
          <Checkbox id="include-summary" checked={includeSummary} onCheckedChange={(checked) => setIncludeSummary(checked === true)} />
          Sertakan ringkasan per subunit dan per status karyawan
        </label>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button onClick={submit} disabled={busy || !query}>
          {busy ? <Spinner /> : <Download />}
          Ekspor
        </Button>
      </DialogFooter>
    </>
  );
}
