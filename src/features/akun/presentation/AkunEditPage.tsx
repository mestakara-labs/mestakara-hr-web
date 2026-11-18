"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { akunModule } from "../akun.factory";
import { AkunForm } from "./AkunForm";

/** Halaman edit akun: ambil dulu akunnya, lalu tampilkan form yang sudah terisi. */
export function AkunEditPage({ id }: { id: string }) {
  const { data: account, loading, error } = useLoad(() => akunModule.repository.get(id), [id]);

  if (loading) return <PageLoading label="Memuat data akun..." />;
  if (error || !account) return <PageError message={error ?? "Akun tidak ditemukan."} />;

  return <AkunForm account={account} />;
}
