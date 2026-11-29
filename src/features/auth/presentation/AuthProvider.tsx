"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { authModule } from "../auth.factory";
import type { Ability } from "../domain/abilities";
import { can as userCan, toAuthUser, type AuthUser } from "../domain/auth-user";

interface AuthContextValue {
  /** User yang sedang login, atau null kalau belum login. */
  user: AuthUser | null;
  /** true selama pengecekan sesi pertama (authModule.repository.me) */
  loading: boolean;
  /** Dipanggil halaman login setelah login berhasil, supaya data user langsung tersedia. */
  setUser: (user: AuthUser) => void;
  logout: () => Promise<void>;
  /** true setelah user menekan Keluar (bukan karena sesi habis): halaman login tidak perlu mengingat halaman terakhir. */
  signedOut: boolean;
  /** Apakah user yang login boleh melakukan `ability`? Cth. `can(ABILITY.masterManage)` */
  can: (ability: Ability) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Menyimpan data user yang login untuk seluruh aplikasi.
 *
 * Token ada di cookie HttpOnly (tidak bisa dibaca JavaScript), jadi
 * satu-satunya cara tahu user sedang login adalah memanggil `authModule.repository.me()`.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);

  // Saat aplikasi pertama dibuka: tanyakan ke server siapa user yang login.
  useEffect(() => {
    // Kalau komponen sudah hilang sebelum jawaban server datang,
    // hasilnya diabaikan (state tidak boleh diubah lagi).
    let isCancelled = false;

    async function checkSession() {
      try {
        const data = await authModule.repository.me();
        if (!isCancelled) setUser(toAuthUser(data));
      } catch {
        // 401 = belum login. Error lain juga dianggap "belum login"
        // supaya aplikasi tidak menggantung di layar loading.
        if (!isCancelled) setUser(null);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    checkSession();

    return () => {
      isCancelled = true;
    };
  }, []);

  function saveLoggedInUser(loggedInUser: AuthUser) {
    setUser(loggedInUser);
    setSignedOut(false);
    setLoading(false);
  }

  async function logout() {
    try {
      await authModule.repository.logout();
    } catch (error) {
      // Cookie tetap dibuang di server; kalaupun request gagal total,
      // user tetap dikeluarkan dari tampilan.
      console.error("Logout gagal dikirim ke server:", error);
    } finally {
      setSignedOut(true);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, setUser: saveLoggedInUser, logout, signedOut, can: (ability) => userCan(user, ability) }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/** Ambil data login dari komponen mana pun: `const { user, logout, can } = useAuth();` */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  }

  return context;
}
