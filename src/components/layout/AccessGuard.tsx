"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldX } from "lucide-react";
import { Button } from "@mestakara/ui/button";

import { canOpen } from "@/config/access";
import { useAuth } from "@/features/auth/ui";

/**
 * Penjaga hak buka halaman di dalam kerangka dashboard.
 * Kalau alamat yang dibuka tidak boleh untuk user ini (lihat src/config/access.ts),
 * isi halaman diganti "Tidak punya akses"; sidebar & header tetap tampil.
 *
 * Ini hanya untuk tampilan. Data tetap dijaga server (403).
 */
export function AccessGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { can } = useAuth();

  if (canOpen(pathname, can)) return <>{children}</>;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
      <ShieldX className="size-10 text-fg-tertiary" aria-hidden />
      <h1 className="typo-h3 text-fg-heading">Tidak punya akses</h1>
      <p className="max-w-md typo-body-m text-fg-secondary">
        Akun Anda tidak memiliki izin untuk membuka halaman ini. Hubungi Superadmin Kantor Induk kalau Anda memerlukannya.
      </p>
      <Button asChild variant="outline">
        <Link href="/dashboard">Kembali ke Dasbor</Link>
      </Button>
    </div>
  );
}
