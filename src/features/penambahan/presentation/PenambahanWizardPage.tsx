"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { isActivationEditable } from "../domain/activation-rules";
import { jabatanKaryawanModule } from "@/features/jabatan-karyawan";
import { karyawanModule } from "@/features/karyawan";
import { jabatanModule } from "@/features/jabatan";
import { objekPenempatanModule } from "@/features/objek-penempatan";
import { subUnitModule } from "@/features/sub-unit";
import { penambahanModule } from "../penambahan.factory";

import { PenambahanWizard } from "./PenambahanWizard";

interface PenambahanWizardPageProps {
  /** Id usulan Draf yang dilanjutkan. Kosongkan untuk usulan baru. */
  activationId?: string;
  /** Langkah yang dibuka pertama kali (?langkah=) */
  initialStep: number;
}

/**
 * Halaman tambah / lanjutkan usulan Penambahan Karyawan.
 * Ambil dulu semua data pilihan (karyawan, jabatan, sub unit, objek, penugasan, usulan), lalu tampilkan wizard.
 */
export function PenambahanWizardPage({ activationId, initialStep }: PenambahanWizardPageProps) {
  const employees = useLoad(() => karyawanModule.repository.list(), []);
  const assignments = useLoad(() => jabatanKaryawanModule.repository.list(), []);
  const positions = useLoad(() => jabatanModule.repository.list(), []);
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const placementObjects = useLoad(() => objekPenempatanModule.repository.list(), []);
  const activations = useLoad(() => penambahanModule.repository.list(), []);
  const requests = [employees, assignments, positions, subUnits, placementObjects, activations];

  if (requests.some((request) => request.loading)) return <PageLoading label="Memuat data penambahan karyawan..." />;
  if (
    !employees.data ||
    !assignments.data ||
    !positions.data ||
    !subUnits.data ||
    !placementObjects.data ||
    !activations.data
  ) {
    return <PageError message={requests.find((request) => request.error)?.error ?? "Data gagal dimuat."} />;
  }

  const data = {
    employees: employees.data,
    assignments: assignments.data,
    positions: positions.data,
    subUnits: subUnits.data,
    placementObjects: placementObjects.data,
    activations: activations.data,
  };

  if (activationId === undefined) return <PenambahanWizard data={data} initialStep={1} />;

  const activation = activations.data.find((item) => item.id === activationId);
  if (!activation) return <PageError message="Usulan penambahan tidak ditemukan." />;
  if (!isActivationEditable(activation.status)) {
    return <PageError message={`Usulan berstatus ${activation.status} tidak bisa diubah.`} />;
  }

  return <PenambahanWizard activation={activation} data={data} initialStep={initialStep} />;
}
