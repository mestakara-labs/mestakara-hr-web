"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Ban, Link2, Save, TriangleAlert, Undo2, UserCheck, UserX } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { toast } from "@mestakara/ui/sonner";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { SummaryCard, SummaryCardGrid } from "@/components/shared/SummaryCard";
import { useLoad } from "@/hooks/useLoad";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import type { FingerprintConversion } from "../domain/fingerprint-conversion";
import {
  describePending,
  formatCount,
  mappingTabUrl,
  matchGroupOf,
  sortMatchRows,
  toMappingItems,
  type PendingMappings,
} from "../domain/fingerprint-rules";

import { errorMessageOf } from "./conversion-error";
import { ConversionContextBar } from "./ConversionContextBar";
import { MatchTable, type MatchRowHandlers, type MatchTableRow } from "./MatchTable";
import { PickEmployeeDialog, type EmployeePick } from "./PickEmployeeDialog";
import { SaveMappingDialog } from "./SaveMappingDialog";
import { StepFooter } from "./StepFooter";

interface MatchStepProps {
  conversion: FingerprintConversion;
  readOnly: boolean;
  onBack: () => void;
  onNext: () => void;
  /** Pemetaan tersimpan -> detail konversi dimuat ulang (jumlah "perlu tindakan" berubah) */
  onMappingsSaved: () => void;
}

/**
 * LANGKAH 2: COCOKKAN KARYAWAN.
 *
 *   📄 Finger Print Oktober 2026.xlsx                 Oktober 2026 | Karyawan Casual · Semua subunit
 *   [Cocok Otomatis 214] [Nama Berbeda 9] [ID Tidak Dikenal 54] [Dilewati 215]
 *   ⚠ 63 ID belum beres: scan dari ID itu tidak ikut dikonversi (boleh dilanjutkan)
 *   (tanpa pil saringan: semua ID tampil; yang perlu tindakan di atas, saring lewat corong kolom Hasil Pencocokan)
 *   ┌ 🔗 3 pemetaan manual belum disimpan            [Batalkan Pilihan] [Simpan Pemetaan (3)] ┐  ← bila ada pilihan
 *   ID Mesin | Nama di Mesin | Karyawan di Sistem | ... | Hasil Pencocokan | Aksi
 *   ℹ Karyawan tanpa data finger print: 96 punya absen mobile, 19 tanpa data
 *   [← Kembali]                                                          [Lanjut ke Pratinjau →]
 *
 * PENTING: pilihan Benar / Ganti / Pilih / Abaikan BELUM disimpan (status "Belum disimpan" + Urungkan) sampai
 * admin menekan Simpan Pemetaan dan mencentang konfirmasi. Setelah disimpan, pasangan itu masuk ke tab
 * Pemetaan ID Mesin dan dipakai otomatis (juga untuk konversi ini: hasil pencocokan dimuat ulang).
 */
export function MatchStep({ conversion, readOnly, onBack, onNext, onMappingsSaved }: MatchStepProps) {
  const router = useRouter();
  const { data, loading, error, reload } = useLoad(
    () => konversiFingerPrintModule.conversions.matches(conversion.id),
    [conversion.id],
  );
  const [pending, setPending] = useState<PendingMappings>({});
  const [pickTarget, setPickTarget] = useState<MatchTableRow | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const pendingItems = Object.values(pending);
  const allRows = useMemo<MatchTableRow[]>(
    () => sortMatchRows(data?.rows ?? []).map((row) => ({ ...row, pending: pending[row.machine_id] ?? null })),
    [data, pending],
  );
  // "Belum beres" = perlu tindakan dan belum ada pilihan.
  const unresolved = allRows.filter((row) => !row.pending && matchGroupOf(row, pending) === "action").length;

  function choose(row: MatchTableRow, choice: Omit<PendingMappings[string], "machine_id" | "machine_name">) {
    setPending((current) => ({
      ...current,
      [row.machine_id]: { machine_id: row.machine_id, machine_name: row.machine_name, ...choice },
    }));
  }

  const handlers: MatchRowHandlers = {
    onConfirm: (row) => choose(row, { employee: row.employee, method: "manual_name_confirmed" }),
    onPick: (row) => setPickTarget(row),
    onIgnore: (row) => choose(row, { employee: null, method: "ignored" }),
    onUndo: (row) =>
      setPending((current) => {
        const next = { ...current };
        delete next[row.machine_id];
        return next;
      }),
  };

  function applyPick(pick: EmployeePick) {
    if (!pickTarget) return;
    choose(
      pickTarget,
      pick.kind === "ignore" ? { employee: null, method: "ignored" } : { employee: pick.employee, method: "manual_picked" },
    );
    setPickTarget(null);
  }

  async function saveMappings() {
    setSaving(true);
    try {
      const count = pendingItems.length;
      const response = await konversiFingerPrintModule.mappings.saveMany({
        conversion_id: conversion.id,
        items: toMappingItems(pending),
      });
      setSaveOpen(false);
      setPending({});
      const used = pendingItems.filter((item) => item.employee).map((item) => item.machine_id);
      toast.success(`${count} pemetaan tersimpan di Pemetaan ID Mesin`, {
        description: used.length > 0 ? `Scan dari ID ${used.join(", ")} ikut dikonversi.` : response.message,
        action: { label: "Lihat", onClick: () => router.push(mappingTabUrl({ count, conversionId: conversion.id })) },
      });
      reload();
      onMappingsSaved();
    } catch (saveError) {
      toast.error(errorMessageOf(saveError));
    } finally {
      setSaving(false);
    }
  }

  const summary = data?.summary;

  return (
    <>
      <ConversionContextBar conversion={conversion} />

      {loading && <PageLoading />}
      {error && <PageError message={error} />}

      {summary && (
        <>
          <SummaryCardGrid>
            <SummaryCard
              title="Cocok Otomatis"
              icon={UserCheck}
              value={formatCount(summary.auto_count + summary.saved_mapping_count)}
              note={`ID mesin = No. Registrasi karyawan aktif${summary.saved_mapping_count ? ` (+ ${summary.saved_mapping_count} pasangan manual tersimpan)` : ""}`}
            />
            <SummaryCard
              title="Nama Berbeda"
              icon={TriangleAlert}
              tone="warning"
              value={formatCount(summary.name_mismatch_count)}
              note="No. Registrasi cocok, nama di mesin tidak sama. Konfirmasi dulu."
            />
            <SummaryCard
              title="ID Tidak Dikenal"
              icon={UserX}
              tone="danger"
              value={formatCount(summary.unknown_count)}
              note="tidak ada karyawan dengan No. Registrasi ini. Pilih karyawan atau abaikan."
            />
            <SummaryCard
              title="Dilewati"
              icon={Ban}
              tone="neutral"
              value={formatCount(
                summary.skipped_no_scan_count +
                  summary.skipped_not_in_category_count +
                  summary.skipped_out_of_scope_count +
                  summary.ignored_count,
              )}
              note={[
                `${formatCount(summary.skipped_no_scan_count)} ID tanpa scan`,
                `${formatCount(summary.skipped_not_in_category_count)} bukan kelompok ini`,
                summary.skipped_out_of_scope_count > 0 && `${formatCount(summary.skipped_out_of_scope_count)} di luar karyawan dikelola`,
                summary.ignored_count > 0 && `${formatCount(summary.ignored_count)} diabaikan`,
              ]
                .filter(Boolean)
                .join(" · ")}
            />
          </SummaryCardGrid>

          {unresolved > 0 && !readOnly && (
            <Alert variant="warning">
              <AlertTitle>{formatCount(unresolved)} ID belum beres</AlertTitle>
              <AlertDescription>
                Scan dari ID yang belum dicocokkan tidak ikut dikonversi. Anda tetap bisa lanjut; ID itu tercatat di riwayat
                konversi untuk ditindaklanjuti.
              </AlertDescription>
            </Alert>
          )}

          {pendingItems.length > 0 && (
            <div className="flex flex-col gap-3 rounded-xl border border-warning bg-warning-subtle px-4 py-3 sm:flex-row sm:items-center">
              <Link2 className="size-5 shrink-0 text-fg-warning" />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="typo-label-m text-fg-warning">{pendingItems.length} pemetaan manual belum disimpan</p>
                <p className="typo-body-s text-fg-warning">
                  {describePending(pending)}. Setelah Anda simpan dan konfirmasi, pemetaan masuk ke tab Pemetaan ID Mesin.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setPending({})}>
                  <Undo2 />
                  Batalkan Pilihan
                </Button>
                <Button size="sm" onClick={() => setSaveOpen(true)}>
                  <Save />
                  Simpan Pemetaan ({pendingItems.length})
                </Button>
              </div>
            </div>
          )}

          <MatchTable rows={allRows} handlers={handlers} readOnly={readOnly} />
          <p className="typo-body-s text-fg-tertiary">
            Nama di mesin terpotong ±15 huruf; potongan itu tidak dianggap nama berbeda. Pilihan Benar, Ganti, Pilih, dan
            Abaikan belum disimpan sampai Anda menekan Simpan Pemetaan dan mengonfirmasi.
          </p>

          {(summary.without_fingerprint.with_mobile > 0 || summary.without_fingerprint.without_data > 0) && (
            <Alert>
              <AlertTitle>Karyawan tanpa data finger print</AlertTitle>
              <AlertDescription>
                {formatCount(summary.without_fingerprint.with_mobile + summary.without_fingerprint.without_data)} karyawan
                aktif tidak punya ID di file ini: {formatCount(summary.without_fingerprint.with_mobile)} sudah punya absen dari
                aplikasi mobile, {formatCount(summary.without_fingerprint.without_data)} tanpa data sama sekali (akan kosong di
                Daftar Hadir).
              </AlertDescription>
            </Alert>
          )}
        </>
      )}

      <StepFooter backLabel="Kembali" onBack={onBack}>
        {!readOnly && (
          <span className="typo-body-s text-fg-warning">
            {pendingItems.length > 0
              ? `Simpan pemetaan dulu: scan dari ${pendingItems.length} ID itu baru ikut dikonversi setelah disimpan.`
              : unresolved > 0
                ? `${formatCount(unresolved)} ID belum beres · boleh dilanjutkan`
                : ""}
          </span>
        )}
        <Button onClick={onNext}>
          Lanjut ke Pratinjau
          <ArrowRight />
        </Button>
      </StepFooter>

      <PickEmployeeDialog
        machineId={pickTarget?.machine_id ?? null}
        machineName={pickTarget?.machine_name ?? ""}
        info={pickTarget ? `ada scan ${pickTarget.scan_days} hari` : undefined}
        loadOptions={(search) =>
          konversiFingerPrintModule.conversions.suggestions(conversion.id, pickTarget?.machine_id ?? "", search)
        }
        note="pilihan ini belum disimpan. Pasangan masuk ke Pemetaan ID Mesin setelah Anda menekan Simpan Pemetaan dan mengonfirmasi."
        onPick={applyPick}
        onClose={() => setPickTarget(null)}
      />
      <SaveMappingDialog
        open={saveOpen}
        items={pendingItems}
        saving={saving}
        onSave={saveMappings}
        onClose={() => setSaveOpen(false)}
      />
    </>
  );
}
