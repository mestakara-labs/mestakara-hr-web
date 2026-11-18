"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { subUnitModule } from "../sub-unit.factory";

import { SubUnitForm } from "./SubUnitForm";

/** Halaman edit sub unit: ambil dulu data sub unitnya, lalu tampilkan form yang sudah terisi. */
export function SubUnitEditPage({ id }: { id: string }) {
  const { data: subUnit, loading, error } = useLoad(() => subUnitModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat data sub unit..." />;
  if (error || !subUnit) return <PageError message={error ?? "Sub unit tidak ditemukan."} />;

  return <SubUnitForm subUnit={subUnit} />;
}
