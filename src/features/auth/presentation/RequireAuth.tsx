"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@mestakara/ui/spinner";

import { useAuth } from "./AuthProvider";

/**
 * Menahan halaman yang butuh login; kalau belum login diarahkan ke /login.
 *
 * Sesi habis (token kedaluwarsa) saat membuka /dashboard/... -> /login?callbackUrl=<halaman itu + query>,
 * jadi setelah login user kembali ke halaman yang tadi dituju. Setelah menekan Keluar -> /login polos.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading, signedOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      if (signedOut) {
        router.replace("/login");
        return;
      }
      // Dibaca dari window (bukan useSearchParams) supaya layout dashboard tidak perlu dibungkus Suspense.
      const target = window.location.pathname + window.location.search;
      router.replace(`/login?callbackUrl=${encodeURIComponent(target)}`);
    }
  }, [loading, user, signedOut, router]);

  if (loading || !user) {
    return (
      <div className="flex h-dvh items-center justify-center gap-2 bg-canvas text-fg-tertiary">
        <Spinner />
        <p className="typo-body-s">
          {loading ? "Memeriksa sesi..." : "Mengalihkan ke halaman login..."}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
