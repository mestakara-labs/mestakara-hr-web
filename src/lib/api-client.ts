/**
 * Jembatan ke backend Laravel. HANYA dipakai di route handler (src/app/api/**),
 * karena membaca cookie HttpOnly lewat next/headers.
 *
 * Komponen client tidak boleh mengimpor file ini — pakai @/lib/http-client.
 */
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";

import { waitForBackendSlot } from "@/lib/backend-rate-limiter";
import { SESSION_COOKIE } from "@/lib/session-cookie";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000/api/v1";

/**
 * Identitas browser yang dikirim ke backend. Tanpa ini, fetch dari Node
 * dianggap bot oleh Imunify360 di hosting backend (saran CS Jagoan Hosting).
 * Bisa diganti lewat env BACKEND_USER_AGENT.
 */
const BACKEND_USER_AGENT =
  process.env.BACKEND_USER_AGENT ??
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36";

/**
 * Panggil backend lewat pembatas laju, supaya tidak dianggap bot karena terlalu rapat.
 * Semua fungsi di file ini WAJIB memakai ini, bukan fetch langsung.
 */
async function fetchBackend(url: string, init: RequestInit): Promise<Response> {
  await waitForBackendSlot();
  return fetch(url, init);
}

/** Pesan saat backend menjawab bukan JSON: hampir pasti halaman blokir firewall hosting (Imunify360), bukan Laravel. */
export const FIREWALL_BLOCKED_MESSAGE = "Permintaan diblokir firewall hosting (Imunify360). Tunggu sebentar lalu coba lagi.";

/**
 * Isi respons backend sebagai teks JSON. Laravel selalu menjawab JSON; kalau isinya bukan JSON (HTML / teks
 * "block bot by imunify360"), ganti dengan respons standar berpesan jelas, status aslinya tetap.
 */
async function jsonTextOf(response: Response, label: string): Promise<string> {
  const text = await response.text();
  try {
    JSON.parse(text);
    return text;
  } catch {
    console.error(`[backend] ${label} dijawab bukan JSON (status ${response.status}):`, text.slice(0, 200));
    return JSON.stringify({ success: false, message: FIREWALL_BLOCKED_MESSAGE, data: null });
  }
}

/** Header untuk setiap request ke backend, ditambah token kalau user sudah login. */
async function backendHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    "User-Agent": BACKEND_USER_AGENT,
  };

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

/**
 * Panggil backend dan kembalikan hasilnya sebagai objek biasa.
 * Dipakai route handler yang masih perlu mengolah hasilnya (mis. login).
 *
 *   const { status, body } = await callBackend("/login", {
 *     method: "POST",
 *     body: { login, password },
 *   });
 */
export async function callBackend<T>(
  endpoint: string,
  options: { method: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown },
): Promise<{ status: number; body: T }> {
  const response = await fetchBackend(`${BACKEND_URL}${endpoint}`, {
    method: options.method,
    headers: await backendHeaders(),
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  return { status: response.status, body: JSON.parse(await jsonTextOf(response, `${options.method} ${endpoint}`)) as T };
}

/**
 * Teruskan request dari browser ke backend apa adanya: method, query string,
 * dan body-nya ikut (termasuk file unggahan). Ini yang dipakai hampir semua route handler.
 *
 *   export async function GET(request: NextRequest) {
 *     return forward(request, "/employees");
 *   }
 */
export async function forward(request: NextRequest, endpoint: string) {
  const hasBody = request.method !== "GET" && request.method !== "DELETE";
  const contentType = request.headers.get("content-type") ?? "application/json";
  // PHP hanya membaca isi multipart/form-data pada POST; PUT multipart sampai ke Laravel KOSONG
  // (semua isian "wajib diisi"). Kirim sebagai POST + `_method=PUT` (method spoofing Laravel).
  const spoofPut = request.method === "PUT" && contentType.startsWith("multipart/form-data");
  const search = spoofPut
    ? `?${new URLSearchParams([...request.nextUrl.searchParams, ["_method", "PUT"]])}`
    : request.nextUrl.search;

  try {
    const response = await fetchBackend(`${BACKEND_URL}${endpoint}${search}`, {
      method: spoofPut ? "POST" : request.method,
      headers: {
        ...(await backendHeaders()),
        // Jenis isi dari browser ikut diteruskan: JSON, atau multipart/form-data kalau ada file.
        "Content-Type": contentType,
      },
      // Diteruskan sebagai byte apa adanya, supaya file unggahan tidak rusak.
      body: hasBody ? await request.arrayBuffer() : undefined,
    });

    // Diteruskan sebagai teks supaya bentuk respons backend tidak berubah (kecuali halaman blokir firewall).
    return new NextResponse(await jsonTextOf(response, `${request.method} ${endpoint}`), {
      status: response.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    // Sinyal internal Next (mis. berhenti prerender saat `next build`) harus diteruskan, bukan dianggap backend gagal.
    unstable_rethrow(error);
    console.error(`[backend] ${request.method} ${endpoint} gagal:`, error);
    return backendUnavailable();
  }
}

/**
 * Teruskan FILE dari backend ke browser apa adanya (mis. PDF dokumen), bukan JSON.
 * Jenis file dan nama filenya (Content-Type & Content-Disposition) ikut diteruskan,
 * supaya browser bisa langsung menampilkannya.
 *
 *   export async function GET(request: NextRequest) {
 *     return forwardFile(request, "/employee-positions/12/decree-file");
 *   }
 */
export async function forwardFile(request: NextRequest, endpoint: string) {
  try {
    const response = await fetchBackend(`${BACKEND_URL}${endpoint}${request.nextUrl.search}`, {
      method: "GET",
      headers: { ...(await backendHeaders()), Accept: "*/*" },
    });

    const headers: Record<string, string> = {
      "Content-Type": response.headers.get("content-type") ?? "application/octet-stream",
    };
    const disposition = response.headers.get("content-disposition");
    if (disposition) headers["Content-Disposition"] = disposition;

    // Diteruskan sebagai byte apa adanya, supaya filenya tidak rusak.
    return new NextResponse(await response.arrayBuffer(), { status: response.status, headers });
  } catch (error) {
    // Sinyal internal Next (mis. berhenti prerender saat `next build`) harus diteruskan, bukan dianggap backend gagal.
    unstable_rethrow(error);
    console.error(`[backend] GET ${endpoint} gagal:`, error);
    return backendUnavailable();
  }
}

/** Respons standar kalau backend tidak bisa dihubungi. */
export function backendUnavailable() {
  return NextResponse.json(
    {
      success: false,
      message: "Tidak dapat terhubung ke server backend.",
      data: null,
    },
    { status: 502 },
  );
}
