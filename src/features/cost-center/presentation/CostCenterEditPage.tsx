"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { costCenterModule } from "../cost-center.factory";

import { CostCenterForm } from "./CostCenterForm";

/** Halaman edit cost center: ambil dulu datanya, lalu tampilkan form yang sudah terisi. */
export function CostCenterEditPage({ id }: { id: string }) {
  const { data: costCenter, loading, error } = useLoad(() => costCenterModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat data cost center..." />;
  if (error || !costCenter) return <PageError message={error ?? "Cost center tidak ditemukan."} />;

  return <CostCenterForm costCenter={costCenter} />;
}
