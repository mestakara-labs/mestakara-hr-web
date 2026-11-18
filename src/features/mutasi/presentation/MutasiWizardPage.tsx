"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { DEFINITIVE_STATUS, jabatanKaryawanModule } from "@/features/jabatan-karyawan";
import { jabatanModule } from "@/features/jabatan";
import { karyawanModule } from "@/features/karyawan";
import { objekPenempatanModule } from "@/features/objek-penempatan";
import { subUnitModule } from "@/features/sub-unit";
import { isTransferEditable } from "../domain/transfer-rules";
import { mutasiModule } from "../mutasi.factory";

import { MutasiWizard } from "./MutasiWizard";

interface MutasiWizardPageProps {
  /** Id usulan yang diubah. Kosongkan untuk usulan baru. */
  transferId?: string;
  /** Jenis mutasi bawaan, mis. "Penempatan Awal" (dari tawaran setelah menambah karyawan) */
  presetType?: string;
  /** Karyawan yang langsung tercentang */
  presetEmployeeId?: string;
}

/**
 * Halaman tambah / ubah usulan mutasi.
 * Ambil dulu semua data untuk pilihan di wizard, lalu tampilkan wizard-nya.
 */
export function MutasiWizardPage({ transferId, presetType, presetEmployeeId }: MutasiWizardPageProps) {
  const employeesRequest = useLoad(() => karyawanModule.repository.list(), []);
  const assignmentsRequest = useLoad(() => jabatanKaryawanModule.repository.list(), []);
  const positionsRequest = useLoad(() => jabatanModule.repository.list(), []);
  const subUnitsRequest = useLoad(() => subUnitModule.repository.list(), []);
  const objectsRequest = useLoad(() => objekPenempatanModule.repository.list(), []);
  const transfersRequest = useLoad(() => mutasiModule.repository.list(), []);

  const requests = [employeesRequest, assignmentsRequest, positionsRequest, subUnitsRequest, objectsRequest, transfersRequest];

  if (requests.some((request) => request.loading)) {
    return <PageLoading label="Memuat data mutasi & penempatan..." />;
  }

  const employees = employeesRequest.data;
  const assignments = assignmentsRequest.data;
  const positions = positionsRequest.data;
  const subUnits = subUnitsRequest.data;
  const placementObjects = objectsRequest.data;
  const transfers = transfersRequest.data;

  if (!employees || !assignments || !positions || !subUnits || !placementObjects || !transfers) {
    const error = requests.find((request) => request.error)?.error;
    return <PageError message={error ?? "Data gagal dimuat."} />;
  }

  const data = { employees, assignments, positions, subUnits, placementObjects, transfers };

  // Penandatangan bawaan: Manager (BRM-1) Definitif yang sedang menjabat.
  const manager =
    assignments.find(
      (item) => item.is_active && item.position.brm_level === 1 && item.assignment_status === DEFINITIVE_STATUS,
    ) ?? assignments.find((item) => item.is_active && item.position.brm_level === 1);
  const preset = { type: presetType, employeeId: presetEmployeeId, signerAssignmentId: manager?.id ?? "" };

  // Mode tambah
  if (transferId === undefined) {
    return <MutasiWizard data={data} preset={preset} />;
  }

  // Mode ubah: hanya usulan Draf & Menunggu Dokumen
  const transfer = transfers.find((item) => item.id === transferId);
  if (!transfer) return <PageError message="Usulan mutasi tidak ditemukan." />;
  if (!isTransferEditable(transfer.status)) {
    return <PageError message={`Usulan berstatus ${transfer.status} tidak bisa diubah.`} />;
  }

  return <MutasiWizard transfer={transfer} data={data} preset={preset} />;
}
