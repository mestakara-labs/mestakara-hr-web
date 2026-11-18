"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { lokasiAbsenModule } from "../lokasi-absen.factory";
import { LokasiAbsenForm } from "./LokasiAbsenForm";

/** Halaman edit lokasi absen: ambil datanya dulu, lalu tampilkan form yang sudah terisi. */
export function LokasiAbsenEditPage({ id }: { id: string }) {
  const { data: location, loading, error } = useLoad(() => lokasiAbsenModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat lokasi absen..." />;
  if (error || !location) return <PageError message={error ?? "Lokasi absen tidak ditemukan."} />;

  return <LokasiAbsenForm location={location} />;
}
