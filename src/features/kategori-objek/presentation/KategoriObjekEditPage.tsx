"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { kategoriObjekModule } from "../kategori-objek.factory";

import { KategoriObjekForm } from "./KategoriObjekForm";

/** Halaman edit kategori objek: ambil dulu data kategori objeknya, lalu tampilkan form yang sudah terisi. */
export function KategoriObjekEditPage({ id }: { id: string }) {
  const { data: category, loading, error } = useLoad(() => kategoriObjekModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat data kategori objek..." />;
  if (error || !category) return <PageError message={error ?? "Kategori tidak ditemukan."} />;

  return <KategoriObjekForm category={category} />;
}
