"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { hariLiburModule } from "../hari-libur.factory";

import { HariLiburForm } from "./HariLiburForm";

/** Halaman edit hari libur: ambil dulu datanya, lalu tampilkan form yang sudah terisi. */
export function HariLiburEditPage({ id }: { id: string }) {
  const { data: holiday, loading, error } = useLoad(() => hariLiburModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat data hari libur..." />;
  if (error || !holiday) return <PageError message={error ?? "Hari libur tidak ditemukan."} />;

  return <HariLiburForm holiday={holiday} />;
}
