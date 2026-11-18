"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "@/lib/http-client";

/**
 * Ambil data saat halaman dibuka, lewat fungsi apa pun (biasanya repository fitur).
 *
 *   const { data, loading, error, reload } = useLoad(() => bidangModule.repository.list(), []);
 *   const { data } = useLoad(() => bidangModule.repository.get(id), [id]);
 *
 * - `deps`       nilai pemicu (teks / angka / boolean / null), seperti useEffect:
 *                kalau salah satunya berubah, data diambil ulang (mis. [id] atau [period])
 * - `loading`    true selama data PERTAMA KALI diambil
 * - `refreshing` true selama data diambil ulang karena `deps` BERUBAH (mis. ganti periode);
 *                data lama tetap tersedia sampai data baru datang
 * - `error`      pesan error kalau gagal (mis. "Bidang tidak ditemukan.")
 * - `reload`     ambil ulang datanya, mis. setelah sebuah baris dihapus
 */
export function useLoad<T>(load: () => Promise<T>, deps: ReadonlyArray<string | number | boolean | null | undefined>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** `deps` dalam bentuk teks, mis. '["bidang-1"]'. Berubah = data diambil ulang. */
  const depsKey = JSON.stringify(deps);
  /** `depsKey` yang hasilnya sedang dipegang `data` / `error`. */
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  // Setiap kali angka ini bertambah, data diambil ulang (lihat `reload`).
  const [reloadCount, setReloadCount] = useState(0);

  // Fungsi `load` terbaru disimpan di ref, supaya fungsi baru di setiap render
  // tidak memicu pengambilan ulang. Pemicunya hanya `deps` dan `reload`.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    // Kalau halaman sudah ditinggalkan sebelum data datang, hasilnya diabaikan.
    let isCancelled = false;

    async function run() {
      try {
        const result = await loadRef.current();
        if (!isCancelled) {
          setData(result);
          setError(null);
        }
      } catch (loadError) {
        console.error("Gagal memuat data:", loadError);
        if (!isCancelled) {
          setError(
            loadError instanceof ApiError
              ? loadError.message
              : "Data gagal dimuat. Silakan muat ulang halaman.",
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
          setLoadedKey(depsKey);
        }
      }
    }

    run();

    return () => {
      isCancelled = true;
    };
  }, [depsKey, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  // Sudah pernah dimuat, tapi untuk `deps` yang lain -> sedang mengambil data yang baru.
  const refreshing = !loading && loadedKey !== depsKey;

  return { data, loading, refreshing, error, reload };
}
