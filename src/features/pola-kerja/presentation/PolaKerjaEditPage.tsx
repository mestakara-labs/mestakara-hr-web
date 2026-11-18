"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { polaKerjaModule } from "../pola-kerja.factory";

import { PolaKerjaForm } from "./PolaKerjaForm";

/** Halaman edit pola kerja: ambil dulu data polanya, lalu tampilkan form yang sudah terisi. */
export function PolaKerjaEditPage({ id }: { id: string }) {
  const { data: pattern, loading, error } = useLoad(() => polaKerjaModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat data pola kerja..." />;
  if (error || !pattern) return <PageError message={error ?? "Pola kerja tidak ditemukan."} />;

  return <PolaKerjaForm pattern={pattern} />;
}
