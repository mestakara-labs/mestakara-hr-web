"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Unlink } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { toast } from "@mestakara/ui/sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageError } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import { formatCount } from "../domain/fingerprint-rules";
import type { MachineIdMapping } from "../domain/machine-id-mapping";

import { errorMessageOf } from "./conversion-error";
import { MachineIdMappingTable } from "./MachineIdMappingTable";
import { MappingHistorySheet } from "./MappingHistorySheet";
import { PickEmployeeDialog, type EmployeePick } from "./PickEmployeeDialog";

/** Baris per permintaan ke server (maks. 100); cari & saring kolom berlaku di dalam halaman ini. */
const PER_PAGE = 100;

interface MachineIdMappingTabProps {
  /** Jumlah pemetaan yang baru disimpan (datang dari toast "Lihat"); 0 = alert tidak tampil */
  freshCount: number;
  /** Konversi asal pemetaan baru: barisnya diberi tanda "Baru" */
  freshConversionId: string | null;
}

/**
 * Tab PEMETAAN ID MESIN:
 *
 *   ✓ Pemetaan baru tersimpan (bila datang dari langkah Cocokkan Karyawan)
 *   (tanpa pil saringan: semua pemetaan tampil; saring lewat corong kolom Cara Cocok)
 *   ID Mesin | Nama di Mesin | Karyawan | No. Reg | Subunit | Cara Cocok | Disimpan | ⋮
 *   ⋮ = Ubah Karyawan · Lepas Pasangan · Abaikan ID Ini / Pakai Lagi ID Ini
 *   Klik ID mesin = Riwayat Pemetaan (jejak perubahan).
 *
 * Perubahan di sini hanya berlaku untuk konversi berikutnya; Daftar Hadir yang sudah diterapkan tidak berubah.
 */
export function MachineIdMappingTab({ freshCount, freshConversionId }: MachineIdMappingTabProps) {
  const [page, setPage] = useState(1);
  const { data, loading, refreshing, error, reload } = useLoad(
    () => konversiFingerPrintModule.mappings.list({ filter: "all", page, per_page: PER_PAGE }),
    [page],
  );
  const meta = data?.meta;
  const lastPage = meta ? Math.max(1, Math.ceil(meta.total / meta.per_page)) : 1;

  const [historyId, setHistoryId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<MachineIdMapping | null>(null);
  const [releaseTarget, setReleaseTarget] = useState<MachineIdMapping | null>(null);

  /** Jalankan perintah pemetaan, tampilkan pesan server, lalu muat ulang tabel. */
  async function run(command: () => Promise<{ message: string }>) {
    try {
      const response = await command();
      toast.success(response.message || "Pemetaan diperbarui");
      reload();
    } catch (commandError) {
      toast.error(errorMessageOf(commandError));
    }
  }

  function changeEmployee(mapping: MachineIdMapping, pick: EmployeePick) {
    setEditTarget(null);
    if (!mapping.id) return;
    const id = mapping.id;
    run(() =>
      konversiFingerPrintModule.mappings.update(
        id,
        pick.kind === "ignore"
          ? { employee_id: null, match_method: "ignored" }
          : { employee_id: pick.employee.id, match_method: "manual_picked" },
      ),
    );
  }

  function ignore(mapping: MachineIdMapping) {
    if (!mapping.id) return;
    const id = mapping.id;
    run(() => konversiFingerPrintModule.mappings.update(id, { employee_id: null, match_method: "ignored" }));
  }

  function release(mapping: MachineIdMapping) {
    setReleaseTarget(null);
    if (!mapping.id) return;
    const id = mapping.id;
    run(() => konversiFingerPrintModule.mappings.remove(id));
  }

  return (
    <>
      {freshCount > 0 && (
        <Alert variant="success">
          <AlertTitle>Pemetaan baru tersimpan</AlertTitle>
          <AlertDescription>
            {freshCount} pemetaan manual dari langkah Cocokkan Karyawan sudah disimpan dan ditandai &quot;Baru&quot;.
            Pemetaan ini dipakai otomatis pada konversi berikutnya.
          </AlertDescription>
        </Alert>
      )}

      <p className="typo-body-s text-fg-secondary">
        ID mesin otomatis dicocokkan dengan No. Registrasi. Yang tersimpan di sini: pasangan manual (nomor di mesin berbeda
        dengan No. Registrasi, atau nama berbeda yang sudah dikonfirmasi) dan ID yang diabaikan. Semuanya dibuat di langkah
        Cocokkan Karyawan setelah dikonfirmasi. Perubahan di sini berlaku untuk konversi berikutnya; Daftar Hadir yang
        sudah diterapkan tidak berubah.
      </p>

      {data && (
        <p className="typo-body-s text-fg-secondary">
          {formatCount(data.counts.all)} ID mesin: {formatCount(data.counts.manual)} manual & diabaikan ·{" "}
          {formatCount(data.counts.auto)} otomatis lewat No. Registrasi.
        </p>
      )}

      {error && <PageError message={error} />}
      {!error && (
        <MachineIdMappingTable
          mappings={data?.items ?? []}
          loading={loading || refreshing}
          freshConversionId={freshCount > 0 ? freshConversionId : null}
          onShowHistory={setHistoryId}
          onEdit={setEditTarget}
          onRelease={setReleaseTarget}
          onIgnore={ignore}
        />
      )}
      {meta && lastPage > 1 && (
        <div className="flex items-center justify-between gap-3 typo-body-s text-fg-secondary">
          <span>
            Bagian {page} dari {lastPage} · {formatCount(meta.total)} pemetaan
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft />
              Sebelumnya
            </Button>
            <Button variant="ghost" size="sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
              Berikutnya
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}

      <MappingHistorySheet
        mappingId={historyId}
        onClose={() => setHistoryId(null)}
        onEdit={(mapping) => {
          setHistoryId(null);
          setEditTarget(mapping);
        }}
        onRelease={(mapping) => {
          setHistoryId(null);
          setReleaseTarget(mapping);
        }}
      />

      <PickEmployeeDialog
        machineId={editTarget?.machine_id ?? null}
        machineName={editTarget?.machine_name ?? ""}
        info={editTarget?.employee ? `sekarang: ${editTarget.employee.name}` : undefined}
        loadOptions={(search) => konversiFingerPrintModule.mappings.employeeOptions(editTarget?.machine_name ?? "", search)}
        note="perubahan berlaku untuk konversi berikutnya; Daftar Hadir yang sudah diterapkan tidak berubah."
        confirmLabel="Simpan Perubahan"
        onPick={(pick) => editTarget && changeEmployee(editTarget, pick)}
        onClose={() => setEditTarget(null)}
      />

      <ConfirmDialog
        open={releaseTarget !== null}
        icon={Unlink}
        tone="warning"
        title={releaseTarget?.match_method === "ignored" ? "Pakai Lagi ID Ini?" : "Lepas Pasangan?"}
        description={
          releaseTarget && (
            <>
              Pemetaan ID mesin <strong>{releaseTarget.machine_id}</strong> ({releaseTarget.machine_name}) dihapus. Pada
              konversi berikutnya ID ini kembali dicocokkan otomatis lewat No. Registrasi; bila tidak cocok, ID ini muncul
              sebagai &quot;ID tidak dikenal&quot;.
            </>
          )
        }
        confirmLabel={releaseTarget?.match_method === "ignored" ? "Ya, Pakai Lagi" : "Ya, Lepas"}
        cancelLabel="Batal"
        onConfirm={() => releaseTarget && release(releaseTarget)}
        onCancel={() => setReleaseTarget(null)}
      />
    </>
  );
}
