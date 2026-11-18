"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { kelompokUpahModule } from "../kelompok-upah.factory";

import { KelompokUpahForm } from "./KelompokUpahForm";

/** Halaman edit Kelompok Daftar Upah: ambil dulu datanya, lalu tampilkan form yang sudah terisi. */
export function KelompokUpahEditPage({ id }: { id: string }) {
  const { data: group, loading, error } = useLoad(() => kelompokUpahModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat data kelompok..." />;
  if (error || !group) return <PageError message={error ?? "Kelompok tidak ditemukan."} />;

  return <KelompokUpahForm group={group} />;
}
