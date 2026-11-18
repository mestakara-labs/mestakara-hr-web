"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { shiftModule } from "../shift.factory";

import { ShiftForm } from "./ShiftForm";

/** Halaman edit shift: ambil dulu data shiftnya, lalu tampilkan form yang sudah terisi. */
export function ShiftEditPage({ id }: { id: string }) {
  const { data: shift, loading, error } = useLoad(() => shiftModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat data shift..." />;
  if (error || !shift) return <PageError message={error ?? "Shift tidak ditemukan."} />;

  return <ShiftForm shift={shift} />;
}
