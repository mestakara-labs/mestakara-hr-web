"use client";

import { Unlink, UserSearch } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@mestakara/ui/sheet";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import { MATCH_METHOD_INFO, type BadgeTone } from "../domain/fingerprint-rules";
import type { MachineIdMapping, MappingHistoryAction } from "../domain/machine-id-mapping";

import { formatShortDateTime } from "./TwoLine";

const ACTION_INFO: Record<MappingHistoryAction, { label: string; tone: BadgeTone }> = {
  created: { label: "Dibuat", tone: "success" },
  changed: { label: "Diubah", tone: "info" },
  ignored: { label: "Diabaikan", tone: "neutral" },
  released: { label: "Dilepas", tone: "warning" },
};

interface MappingHistorySheetProps {
  /** Pemetaan yang dibuka; null = tertutup */
  mappingId: string | null;
  onClose: () => void;
  onEdit: (mapping: MachineIdMapping) => void;
  onRelease: (mapping: MachineIdMapping) => void;
}

/**
 * Panel samping RIWAYAT PEMETAAN ID MESIN (klik ID di tab Pemetaan ID Mesin):
 *
 *   Riwayat Pemetaan ID Mesin 1514
 *   Nama di mesin  HERI KASRI          Dipetakan ke  Heri Kasrian · No. Reg 1541
 *   Cara cocok     Manual · dipilih    Dipakai pada  1 konversi
 *   Jejak Perubahan
 *   ┌ Dipetakan ke Heri Kasrian (1541)                     [Dibuat] ┐
 *   │ Dari langkah Cocokkan Karyawan · konversi Okt 2026            │
 *   └ 30 Nov 2026 13.46 · Rina Admin                                ┘
 *                                   [Lepas Pasangan] [Ubah Karyawan]
 */
export function MappingHistorySheet({ mappingId, onClose, onEdit, onRelease }: MappingHistorySheetProps) {
  return (
    <Sheet open={mappingId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        {mappingId !== null && (
          <HistoryContent key={mappingId} mappingId={mappingId} onEdit={onEdit} onRelease={onRelease} />
        )}
      </SheetContent>
    </Sheet>
  );
}

function HistoryContent({ mappingId, onEdit, onRelease }: Omit<MappingHistorySheetProps, "mappingId" | "onClose"> & { mappingId: string }) {
  const { data, loading, error } = useLoad(() => konversiFingerPrintModule.mappings.history(mappingId), [mappingId]);
  const mapping = data?.mapping;

  return (
    <>
      <SheetHeader>
        <SheetTitle>Riwayat Pemetaan ID Mesin {mapping?.machine_id ?? ""}</SheetTitle>
        <SheetDescription>Perubahan pemetaan berlaku untuk konversi berikutnya.</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-5 px-4 pb-4">
        {loading && <PageLoading />}
        {error && <PageError message={error} />}
        {data && mapping && (
          <>
            <dl className="grid grid-cols-2 gap-3 typo-body-s">
              <Info label="Nama di mesin" value={mapping.machine_name} />
              <Info
                label="Dipetakan ke"
                value={mapping.employee ? `${mapping.employee.name} · No. Reg ${mapping.employee.registration_number}` : "Diabaikan"}
              />
              <Info label="Cara cocok" value={mapping.match_method ? MATCH_METHOD_INFO[mapping.match_method].label : "Otomatis"} />
              <Info label="Dipakai pada konversi" value={`${data.used_count} kali`} />
            </dl>

            <div className="flex flex-col gap-2">
              <h3 className="typo-h6 text-fg-heading">Jejak Perubahan</h3>
              <ol className="flex flex-col gap-2">
                {data.entries.map((entry) => (
                  <li key={entry.id} className="flex flex-col gap-1 rounded-lg border border-border p-3 typo-body-s">
                    <div className="flex items-start justify-between gap-2">
                      <p className="typo-label-m text-fg-heading">{entry.description}</p>
                      <Badge variant={ACTION_INFO[entry.action].tone}>{ACTION_INFO[entry.action].label}</Badge>
                    </div>
                    <p className="text-fg-secondary">
                      {entry.origin ? `Dari langkah Cocokkan Karyawan · ${entry.origin.label}` : "Diubah di tab Pemetaan ID Mesin"}
                    </p>
                    <p className="text-fg-tertiary">
                      {formatShortDateTime(entry.created_at)}
                      {entry.actor && ` · ${entry.actor.name}`}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}
      </div>

      {mapping && (
        <SheetFooter className="flex-row justify-end">
          <Button variant="outline" onClick={() => onRelease(mapping)}>
            <Unlink />
            {mapping.match_method === "ignored" ? "Pakai Lagi ID Ini" : "Lepas Pasangan"}
          </Button>
          <Button variant="outline" onClick={() => onEdit(mapping)}>
            <UserSearch />
            Ubah Karyawan
          </Button>
        </SheetFooter>
      )}
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-fg-tertiary">{label}</dt>
      <dd className="typo-label-m text-fg-heading">{value}</dd>
    </div>
  );
}
