/**
 * Pembatas laju (rate limiter) untuk request dari BFF ke backend.
 *
 * Kenapa perlu: backend di-hosting di shared hosting yang memakai Imunify360.
 * Semua request BFF datang dari SATU IP (server Next.js), jadi kalau terlalu
 * rapat, Imunify360 menganggapnya bot dan memblokir. Saran CS hosting:
 * batasi 5–10 request per detik.
 *
 * Cara kerja: setiap request mendapat "jatah waktu" mulai. Jarak antar-jatah
 * = 1000 ms / batas per detik. Request yang datang terlalu cepat menunggu
 * sampai jatahnya tiba, lalu jalan.
 *
 *   batas 8/detik → jarak 125 ms
 *   request A  mulai 0 ms
 *   request B  mulai 125 ms (menunggu)
 *   request C  mulai 250 ms (menunggu)
 *
 * Catatan: batas ini berlaku per proses Node. Kalau aplikasi dijalankan
 * beberapa instance sekaligus, total laju = batas × jumlah instance.
 */

/** Batas request per detik ke backend. Bisa diubah lewat env BACKEND_MAX_RPS. */
const MAX_REQUESTS_PER_SECOND = Number(process.env.BACKEND_MAX_RPS) || 8;

/** Jarak minimum (ms) antara dua request yang mulai berurutan. */
const GAP_MS = 1000 / MAX_REQUESTS_PER_SECOND;

/** Waktu (epoch ms) paling awal request berikutnya boleh mulai. */
let nextSlotAt = 0;

/**
 * Tunggu sampai giliran request ini tiba. Panggil tepat sebelum fetch ke backend.
 *
 *   await waitForBackendSlot();
 *   const response = await fetch(url, init);
 */
export async function waitForBackendSlot(): Promise<void> {
  const now = Date.now();
  const slotAt = Math.max(now, nextSlotAt);
  nextSlotAt = slotAt + GAP_MS;

  const waitMs = slotAt - now;
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
}
