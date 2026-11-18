"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { isTerminationEditable } from "../domain/termination-rules";
import { jabatanKaryawanModule } from "@/features/jabatan-karyawan";
import { karyawanModule } from "@/features/karyawan";
import { penambahanModule } from "@/features/penambahan";
import { penonaktifanModule } from "../penonaktifan.factory";

import { PenonaktifanWizard } from "./PenonaktifanWizard";

/**
 * Halaman tambah / lanjutkan usulan Penonaktifan Karyawan.
 * Ambil dulu data pilihan (karyawan, penugasan, usulan penonaktifan & penambahan), lalu tampilkan wizard.
 * `terminationId` kosong = usulan baru.
 */
export function PenonaktifanWizardPage({ terminationId }: { terminationId?: string }) {
  const employees = useLoad(() => karyawanModule.repository.list(), []);
  const assignments = useLoad(() => jabatanKaryawanModule.repository.list(), []);
  const terminations = useLoad(() => penonaktifanModule.repository.list(), []);
  const activations = useLoad(() => penambahanModule.repository.list(), []);
  const requests = [employees, assignments, terminations, activations];

  if (requests.some((request) => request.loading)) return <PageLoading label="Memuat data penonaktifan karyawan..." />;
  if (!employees.data || !assignments.data || !terminations.data || !activations.data) {
    return <PageError message={requests.find((request) => request.error)?.error ?? "Data gagal dimuat."} />;
  }

  const data = {
    employees: employees.data,
    assignments: assignments.data,
    terminations: terminations.data,
    activations: activations.data,
  };

  if (terminationId === undefined) return <PenonaktifanWizard data={data} />;

  const termination = terminations.data.find((item) => item.id === terminationId);
  if (!termination) return <PageError message="Usulan penonaktifan tidak ditemukan." />;
  if (!isTerminationEditable(termination.status)) {
    return <PageError message={`Usulan berstatus ${termination.status} tidak bisa diubah.`} />;
  }

  return <PenonaktifanWizard termination={termination} data={data} />;
}
