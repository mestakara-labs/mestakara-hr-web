"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { pengaturanLemburModule } from "../pengaturan-lembur.factory";

import { PengaturanLemburForm } from "./PengaturanLemburForm";

/** Halaman Pengaturan Lembur: ambil dulu pengaturannya, lalu tampilkan form yang sudah terisi. */
export function PengaturanLemburPage() {
  const { data: setting, loading, error, reload } = useLoad(() => pengaturanLemburModule.repository.get(), []);

  if (loading) return <PageLoading label="Memuat pengaturan lembur..." />;
  if (error || !setting) return <PageError message={error ?? "Pengaturan lembur gagal dimuat."} />;

  // `key`: setelah disimpan & dimuat ulang, form diisi ulang dari data server yang baru.
  return <PengaturanLemburForm key={setting.updated_at ?? "bawaan"} setting={setting} onSaved={reload} />;
}
