# Checkpoint Proyek — HR Dashboard Mestakara (Frontend)

> **Tanggal checkpoint:** 9 Oktober 2026
> **Lokasi proyek:** `E:\Project\PTPN\agrowisata-mestakara\apps\mestakara-hr\web`
> **Status git:** SEMUA pekerjaan **belum di-commit** (branch `main`, baru ada commit awal *Create Next App*).
>
> Dokumen ini merangkum SELURUH pekerjaan yang sudah dibuat, aturan kerja yang disepakati,
> keputusan bisnis, struktur kode, dan hal-hal yang belum dikerjakan, supaya pekerjaan
> bisa dilanjutkan di sesi lain tanpa kehilangan konteks.

---

## Daftar Isi

1. [Aturan Kerja (WAJIB dibaca)](#1-aturan-kerja-wajib-dibaca)
2. [Teknologi & Konfigurasi](#2-teknologi--konfigurasi)
3. [Arsitektur: BFF, Mock, dan Alur Data](#3-arsitektur-bff-mock-dan-alur-data)
4. [Struktur Folder](#4-struktur-folder)
5. [Menu & Halaman](#5-menu--halaman)
6. [Fitur yang Sudah Selesai (rinci)](#6-fitur-yang-sudah-selesai-rinci)
7. [Aturan Bisnis Penting](#7-aturan-bisnis-penting)
8. [Daftar Route Handler (API BFF)](#8-daftar-route-handler-api-bff)
9. [Data Mock](#9-data-mock)
10. [Komponen, Hook, dan Lib Bersama](#10-komponen-hook-dan-lib-bersama)
11. [Kendala Teknis yang Pernah Muncul & Solusinya](#11-kendala-teknis-yang-pernah-muncul--solusinya)
12. [Cara Menjalankan & Menguji](#12-cara-menjalankan--menguji)
13. [Pekerjaan yang Belum Dikerjakan / Ide Lanjutan](#13-pekerjaan-yang-belum-dikerjakan--ide-lanjutan)
14. [Riwayat Pekerjaan (kronologis)](#14-riwayat-pekerjaan-kronologis)

---

## 1. Aturan Kerja (WAJIB dibaca)

Aturan berikut diminta pemilik proyek dan berlaku untuk SEMUA pekerjaan berikutnya:

1. **Tiga prinsip "SANGAT MUDAH"** untuk developer pemula:
   1. SANGAT MUDAH dipahami alur kode programnya.
   2. SANGAT MUDAH dibaca kode programnya.
   3. SANGAT MUDAH di-maintenance dan di-update.

   Dalam praktiknya:
   - nama yang jelas (Bahasa Inggris untuk kode, Bahasa Indonesia untuk teks UI & komentar);
   - komentar JSDoc berbahasa Indonesia di atas setiap fungsi/komponen, sering dengan sketsa ASCII tampilan;
   - satu file satu tanggung jawab;
   - logika dipisah dari tampilan (mis. `*-form-values.ts`, `*-rules.ts`, `*-stats.ts`).
2. **Action plan dulu.** Untuk fitur yang cukup besar, buat action plan, lalu JANGAN mengubah file apa pun sampai pemilik proyek mengonfirmasi ("ya, lanjutkan" / "Sudah sesuai, lanjutkan eksekusi"). Untuk perbaikan kecil atau perintah yang jelas, boleh langsung dikerjakan.
3. **Pengujian di browser SELALU memakai `agent-browser`** (skill `agent-browser`; sejak 16 November 2026, menggantikan ekstensi *Claude in Chrome*). Dev server dijalankan sendiri oleh pemilik proyek di port **3000**; jangan menjalankan dev server sendiri.
4. **Desain mengikuti tema** `@mestakara/ui`: token warna, kelas `typo-*`, komponen bawaan.
5. **Tanyakan kalau ada yang belum jelas.**
6. **JANGAN commit** kecuali diminta.
7. **Backend memakai mock dulu.** Jangan menyentuh kode Laravel di proyek sebelah (`../api`).
8. **Route handler dibuat eksplisit per route.** Tidak boleh ada slug/catch-all; `[id]` hanya untuk entitas yang punya CRUD.
9. Struktur & pola mengikuti proyek referensi `E:\Project\PTPN\agrowth\ptpn1-agrowth-fe`.
10. **Catatan di bawah isian form** memakai teks ukuran xs dengan awalan "Catatan: ..." (komponen `FieldNote`).
11. **Tabel SQL / skema database tidak perlu dibuat** di proyek ini, karena dibuat di aplikasi lain.
12. Komunikasi dengan pemilik proyek menggunakan **Bahasa Indonesia**.

---

## 2. Teknologi & Konfigurasi

| Komponen | Versi / Catatan |
|---|---|
| Next.js | **16.4.0**: `cacheComponents: true`, `partialPrefetching: true`; `proxy.ts` menggantikan middleware |
| React | 19.3.0 |
| Tailwind CSS | v4 (loader `@tailwindcss/turbopack`) |
| UI | `@mestakara/ui` dari `vendor/mestakara-ui-0.1.0.tgz` (hasil `npm pack` dari `apps/mestakara-design-system`), berbasis shadcn |
| Tabel | `@tanstack/react-table` v9.2.4 (`useTable`, `tableFeatures`, `table.FlexRender`) |
| Diagram organisasi | `@xyflow/react` v12 (React Flow, lisensi MIT) |
| Ikon | `lucide-react` (ikon WhatsApp dari Simple Icons, CC0) |
| Font | Fraunces Variable, Plus Jakarta Sans Variable |

**Hal penting tentang Next.js 16** (lihat juga `AGENTS.md`; dokumentasi resmi ada di `node_modules/next/dist/docs/`):
- Halaman dashboard memakai `export const instant = false`, karena sesi login dicek dulu oleh `RequireAuth`.
- `params`/`searchParams` dibaca di dalam `<Suspense>` lewat komponen async di dalamnya. `useSearchParams` juga wajib dibungkus Suspense.
- Tipe `PageProps<"/route">` dan `RouteContext<"/api/.../[id]">`. Setelah menambah route baru, jalankan `npx next typegen`.
- GET route handler di mode mock memanggil `await connection()` supaya tidak di-prerender saat build.
- Activity Next.js menyimpan state halaman antarnavigasi. Form yang harus kosong setiap dibuka dibungkus `FreshOnEachVisit` (key = `useRouter().bfcacheId`).

**Variabel lingkungan** (`.env.example`, salin ke `.env.local`):
```
BACKEND_URL=http://127.0.0.1:8000/api/v1   # hanya dibaca server
AUTH_MOCK=true                             # true = semua data dari mock
```

---

## 3. Arsitektur: BFF, Mock, dan Alur Data

```
Browser (client component)
   │  apiGet/apiPost/apiPut/apiDelete/apiPostForm/apiPutForm   (src/lib/http-client.ts)
   ▼
Route Handler Next.js  /api/...                                (src/app/api/**/route.ts)
   │  AUTH_MOCK=true  -> panggil fungsi mock (src/lib/mock/*-mock.ts)
   │  AUTH_MOCK=false -> forward(request, "/endpoint")         (src/lib/api-client.ts)
   ▼
Backend Laravel (BACKEND_URL)  — BELUM dipakai
```

- **`src/lib/api-client.ts`** (khusus server):
  - `callBackend`, `forward` (meneruskan Content-Type asli dan body arrayBuffer, termasuk multipart);
  - `forwardFile` (meneruskan file biner, mis. PDF);
  - `backendUnavailable`.
- **`src/lib/http-client.ts`** (khusus client): fungsi `api*` dan `ApiError`. Error 422 dipetakan per isian oleh `useFormSubmit`.
- **Sesi login:**
  - cookie HttpOnly `session_token` (`src/lib/session-cookie.ts`, `sessionCookieOptions(rememberMe)`, berlaku 8 jam);
  - `src/proxy.ts` hanya memeriksa ADA/TIDAK-nya cookie (matcher `/login` dan `/dashboard/:path*`);
  - keabsahan token dicek `/api/auth/me` lewat `AuthProvider`/`RequireAuth`.
- **Format respons API:** `{ success, message, data, errors? }` (`src/types/api/response.ts`, `src/lib/mock/mock-response.ts`: `success`, `failure`, `toNextResponse`).
- **Form dengan file** dikirim sebagai multipart `FormData`:
  - daftar (pendidikan, batih, item mutasi) dikirim sebagai **teks JSON**;
  - file lama yang dipertahankan ditandai `keep_photo`, `keep_document_file`, `keep_certificate_file`, `keep_signed_file`, `keep_basis_document_file`;
  - file ijazah memakai key `certificate_file_<id>`.
- **Id baris baru** di form diawali `baru-...`; server menggantinya dengan id tetap.

### Pedoman Arsitektur Fitur (Clean Architecture, sejak 16 November 2026)

Tujuannya: struktur BAKU di setiap fitur, supaya developer selalu tahu harus mencari di mana.
Tiga prinsip "SANGAT MUDAH" (bagian 1) tetap berlaku. **SEMUA fitur sudah memakai struktur ini** (pilot: Bidang, contoh paling sederhana).

```
Presentation ──► Domain ◄── Data          (factory fitur yang menyambungkan)

src/features/<fitur>/                     nama folder fitur tetap Bahasa Indonesia
├─ domain/        tipe entitas (*Resource, *Payload), interface repository (*-repository.ts), aturan bisnis fitur (*-rules.ts)
├─ data/          isi repository (*-api-repository.ts): memanggil route handler /api/... lewat HttpClient
├─ presentation/  halaman, form, tabel, dialog, hook UI, *-form-values.ts (isian awal + validasi form)
├─ <fitur>.factory.ts   createXModule(http) + xModule (instance siap pakai di browser)
├─ index.ts       PINTU DEPAN UTAMA: domain + factory (aman dipakai di mana saja, tanpa komponen)
└─ ui.ts          PINTU DEPAN TAMPILAN (opsional): komponen/hook/alat form yang memang dipakai fitur lain
```

Aturan:
1. **Domain** tidak mengimpor React, Next, `http-client`, `components/`, `hooks/`, `data/`, atau tampilan. Isinya tipe, interface, fungsi murni.
2. **Presentation** hanya mengenal domain + factory (`bidangModule.repository.list()`), tidak menulis URL `/api/...` sendiri.
   Ambil data dengan `useLoad(() => xModule.repository.list(), [deps])` (deps berupa nilai sederhana: teks/angka/boolean).
3. **Data** mengisi interface repository, menerima `HttpClient` lewat parameter (DI manual, TANPA container).
   Konvensi hasil: AMBIL data (`list`, `get`, pratinjau) -> isi `data` saja; PERINTAH (`create`, `update`, `remove`, `cancel`, `lock`, unggah...)
   -> `ApiResponse` utuh supaya `message` server bisa ditampilkan; unduhan -> nama file; link file -> method `...Url()` yang mengembalikan alamat.
   Query string dibuat dengan `withQuery(path, params)` (`lib/http-client.ts`). Gagal = `ApiError` (dipakai `useFormSubmit` untuk error 422).
4. Repository & factory berbentuk **fungsi yang mengembalikan objek**, bukan class. Satu repository -> properti `repository`;
   beberapa repository -> nama jamak sumber datanya (mis. `jadwalModule.schedulePeriods`, `unggahAbsensiModule.overtimeEntries`).
5. **Use case** (lapisan di antara presentation dan repository) HANYA dibuat kalau ada logika nyata; CRUD biasa langsung lewat repository.
6. **Entitas = tipe `*Resource` dari API**, nama field tetap snake_case. Mapper hanya dibuat kalau bentuk API berbeda dari kebutuhan domain
   (contoh: `toAuthUser` di `auth/domain/auth-user.ts`).
7. **Lintas fitur**: pemilik data = fitur yang punya halaman CRUD-nya (mis. `Division` milik `bidang`, `Employee` milik `karyawan`,
   `BRM level` milik `jabatan`). Fitur lain HANYA mengimpor `@/features/<fitur>` (domain + factory) atau `@/features/<fitur>/ui` (tampilan).
   Butuh data fitur lain = pakai module pemiliknya. Bagian fitur sendiri diimpor dengan path relatif.
   Pengecualian: `src/app/**` (page.tsx mengimpor `presentation/`) dan `src/lib/mock/**` (backend palsu, mengimpor `domain/` langsung).
8. **Shared** = `components/`, `hooks/`, `lib/`, `types/api/` — hanya untuk hal yang TIDAK dimiliki satu fitur
   (`http-client`, `api-client`, `validation.ts`, `date.ts`, `period-rules.ts`, `signer-rules.ts`, `file-rules.ts`, DataTable,
   `types/api/response.ts`, `types/api/dashboard.ts`, `types/api/uploaded-file.ts`, dll.).
   Pegangan: "punya halaman sendiri? milik fitur itu. Tidak punya pemilik? shared."
9. **Jalur data hanya lewat Route Handler (BFF)**. TIDAK memakai Server Actions, TanStack Query, Zod, atau React Hook Form.
   Validasi: aturan dasar di `lib/validation.ts`, aturan bisnis fitur di `domain/`, validasi form di `presentation/*-form-values.ts`,
   validasi resmi di Laravel.
10. **Dijaga ESLint** (`no-restricted-imports` di `eslint.config.mjs`): impor ke dalam fitur lain, domain yang tidak murni, dan data/
    yang mengimpor tampilan langsung ditolak `npm run lint`.
11. **Fitur baru**: buat folder dengan struktur di atas; contoh paling sederhana = `features/bidang`, contoh banyak repository = `features/jadwal`.

---

## 4. Struktur Folder

```
src/
├─ app/
│  ├─ (auth)/login/                 halaman login
│  ├─ api/                          route handler BFF (lihat bagian 8)
│  └─ dashboard/
│     ├─ layout.tsx                 DashboardShell + RequireAuth
│     ├─ page.tsx                   Dasbor (masih placeholder)
│     ├─ karyawan/{page, create, [id]/edit}
│     ├─ jabatan-karyawan/page.tsx
│     ├─ mutasi/{page, create, [id], [id]/edit}
│     └─ organisasi/
│        ├─ page.tsx                Struktur Organisasi (React Flow)
│        └─ {bidang, sub-unit, kategori-objek, objek-penempatan, jabatan}/{page, create, [id]/edit}
├─ components/
│  ├─ layout/                       AppSidebar, DashboardShell, NavGroupMenu, NavUser, PageBreadcrumb, SidebarBrand
│  └─ shared/                       komponen umum + data-table/
├─ config/navigation.ts             DAFTAR MENU sidebar (sumber breadcrumb juga)
├─ features/                        satu folder per fitur (halaman, form, tabel, logika)
│  │                                  setiap fitur: domain/ data/ presentation/ + factory, index.ts, ui.ts (lihat "Pedoman Arsitektur Fitur", bagian 3)
│  ├─ auth/ dashboard/ karyawan/ jabatan-karyawan/ mutasi/
│  └─ organisasi/ bidang/ sub-unit/ kategori-objek/ objek-penempatan/ jabatan/
├─ hooks/                           useLoad, useDeleteConfirm, useFormSubmit, useDashboardWidget, useElementWidth
├─ lib/                             util & aturan BERSAMA (date, validation, period-rules, signer-rules, file-rules, ...), http/api client
│                                   (aturan milik satu fitur sudah pindah ke features/<fitur>/domain/)
│  └─ mock/                         backend tiruan + organization/ (data awal)
├─ types/api/                       tipe BERSAMA saja: response, dashboard, uploaded-file (tipe fitur ada di features/<fitur>/domain/)
└─ proxy.ts
```

---

## 5. Menu & Halaman

Sumber menu: `src/config/navigation.ts`. Sidebar dan breadcrumb menyesuaikan sendiri dari file ini.
Pola pengelompokan (25 Oktober 2026): menu yang dipakai RUTIN tampil langsung; data master / pengaturan / usulan ber-SK
dikumpulkan dalam dropdown (`▾`) — Usulan Kepegawaian, Pengaturan Jadwal, Master Organisasi. Alamat halaman tidak berubah.

| Grup | Menu | URL | Status |
|---|---|---|---|
| Menu Utama | Dasbor | `/dashboard` | ✅ Front end Tahap A (bagian 1–3) — menunggu backend |
| | Analitik SDM | `/dashboard/analitik` | ✅ Front end Tahap A (topik Karyawan & Upah) — menunggu backend |
| Kepegawaian | Data Karyawan | `/dashboard/karyawan` | ✅ Selesai |
| | Usulan Kepegawaian ▾ › Penambahan Karyawan | `/dashboard/penambahan` | ✅ Daftar usulan + wizard 4 langkah + detail (Draf/Berlaku/Dibatalkan) |
| | Usulan Kepegawaian ▾ › Penonaktifan Karyawan | `/dashboard/penonaktifan` | ✅ Daftar usulan + wizard 4 langkah + detail (dampak, ganti dokumen, batalkan) |
| | Jabatan Karyawan | `/dashboard/jabatan-karyawan` | ✅ Selesai (lihat + Ubah Atasan) |
| | Usulan Kepegawaian ▾ › Mutasi & Penempatan | `/dashboard/mutasi` | ✅ Selesai (badge jumlah Menunggu Dokumen) |
| Shift & Jadwal | Jadwal Kerja | `/dashboard/jadwal`, `/[id]` | ✅ Daftar per regu + detail jadwal (Draf/Terbit/Terkunci, proyeksi) |
| | Regu Kerja | `/dashboard/jadwal/regu` | ✅ CRUD + detail (anggota, pratinjau rotasi) |
| | Pengaturan Jadwal ▾ › Pola Kerja | `/dashboard/jadwal/pola` | ✅ CRUD (editor slot × hari) |
| | Pengaturan Jadwal ▾ › Shift | `/dashboard/jadwal/shift` | ✅ CRUD |
| | Pengaturan Jadwal ▾ › Hari Libur | `/dashboard/jadwal/hari-libur` | ✅ CRUD |
| Organisasi & Jabatan | Struktur Organisasi | `/dashboard/organisasi` | ✅ Selesai |
| | Master Organisasi ▾ › Bidang | `/dashboard/organisasi/bidang` | ✅ CRUD |
| | Master Organisasi ▾ › Sub Unit | `/dashboard/organisasi/sub-unit` | ✅ CRUD |
| | Master Organisasi ▾ › Kategori Objek | `/dashboard/organisasi/kategori-objek` | ✅ CRUD |
| | Master Organisasi ▾ › Objek Penempatan | `/dashboard/organisasi/objek-penempatan` | ✅ CRUD |
| | Master Organisasi ▾ › Jabatan | `/dashboard/organisasi/jabatan` | ✅ CRUD |
| Presensi & Upah | Unggah Absensi (tab Daftar Hadir / Lembur Reguler / Lembur DW) | `/dashboard/upah/absensi?tab=` | ✅ Tahap 2 · Tahap 3 (Lembur DW otomatis) — diuji dengan backend |
| | Pengaturan Upah ▾ › Skema Upah Karyawan | `/dashboard/upah/skema` | ✅ Front end (Tahap 1) — menunggu backend |
| | Pengaturan Upah ▾ › Kelompok Daftar Upah | `/dashboard/upah/kelompok` | ✅ Front end CRUD — menunggu backend |
| | Pengaturan Upah ▾ › Cost Center | `/dashboard/upah/cost-center` | ✅ Front end CRUD — menunggu backend |
| | Pengaturan Upah ▾ › Pengaturan Lembur | `/dashboard/upah/pengaturan-lembur` | ✅ Front end — menunggu backend |
| | Daftar Upah | `/dashboard/upah/daftar-upah` | ✅ Front end (Tahap 4) — menunggu backend |
| | Penanda Tangan ▾ › Umum / Per Kelompok Daftar Upah / Per Bidang | `/dashboard/upah/penanda-tangan/{umum,kelompok,bidang}` (+ `/[id]`) | ✅ Front end (Tahap 4) — menunggu backend |

Menu yang sudah dihapus: **Impor Data Karyawan** (`/dashboard/karyawan/impor`) dan **Penugasan Jabatan** (`/dashboard/penugasan`, diganti Jabatan Karyawan dan Mutasi & Penempatan).
Menu yang BELUM DIBUAT juga dihapus dari sidebar (25 Oktober 2026): Presensi (Rekap, Cuti & Izin), Kinerja (Penilaian, Kompetensi),
Pelatihan (Program, Realisasi), dan grup Lainnya (Analitik SDM, Laporan, Pengaturan). Tambahkan lagi ke `navigation.ts` setelah halamannya dibuat.

**Breadcrumb** (`src/lib/active-menu.ts`, `PageBreadcrumb.tsx`):
- tanpa nama grup, mis. `Dasbor › Jabatan › Tambah Jabatan`;
- `/create` → "Tambah {menu}", `/edit` → "Edit {menu}", `/{menu}/{id}` → "Detail {menu}";
- di layar mobile hanya 2 item terakhir yang tampil.

---

## 6. Fitur yang Sudah Selesai (rinci)

### 6.1 Login (`features/auth/`)
- Tampilan dari mockup Google Stitch dengan revisi:
  - layar penuh, proporsi mengikuti proyek referensi;
  - judul "Monitoring & Sentralisasi Data SDM dalam Satu Dashboard";
  - kartu statistik (8 Regional Unit Aktif, 500+ Karyawan, 5 Destinasi);
  - tanpa badge Holding BUMN, tab pegawai/regional, pilihan regional/tahun, atau tombol SSO Google.
- Nama perusahaan: "PT. Perkebunan Nusantara I (Persero) Regional 2 - Unit Agrowisata". Di layar kecil disingkat menjadi "PTPN I (Persero) Regional 2 - Unit Agrowisata" (komponen `CompanyName`).
- Isian NIK/Email + kata sandi (`PasswordInput`), "Ingat saya" (sesi 8 jam), dan redirect `callbackUrl` yang aman (`safeCallbackUrl`).
- Akun uji mode mock ada di `src/lib/mock/auth-mock.ts`.
- File: `LoginPage` (tata letak), `LoginForm` (logika), `LoginHeroPanel`, `AuthProvider` (`useAuth`, `saveLoggedInUser`), `RequireAuth`.

### 6.2 Layout Dashboard (`components/layout/`)
- Pola **sidebar-07** shadcn: `AppSidebar`, `NavGroupMenu` (`NavLink`/`NavCollapsible`, drawer mobile tertutup saat menu diklik), `NavUser`, `SidebarBrand`.
- `DashboardShell` memakai `SidebarInset` dengan `min-w-0`, supaya tabel lebar digeser di dalam kartunya sendiri dan tidak melebarkan halaman.
- Menu bisa diberi **badge angka** (`SidebarMenuBadge`). Saat ini dipakai untuk jumlah usulan mutasi Menunggu Dokumen (`usePendingTransferCount`).
  Badge berlaku juga untuk sub-menu dropdown; saat dropdown TERTUTUP, menu induknya menampilkan jumlah badge semua sub-menunya.
- Dropdown (`NavCollapsible`) otomatis terbuka saat salah satu sub-menunya menjadi halaman aktif (juga saat datang lewat link di halaman lain).

### 6.3 Struktur Organisasi (`features/organisasi/`)
- Data dari **SK KEP/IV.2/1667/XI/2023** (Lampiran IX.1–IX.9): 135 jabatan dan 210 karyawan dummy (telepon `0800-1000-xxxx`).
- Dibuat dengan React Flow:
  - **satu baris horizontal per level BRM** (BRM-1 = Manager);
  - garis siku tegak lurus (edge kustom `OrgChartEdge`: `M sx,sy V laneY H tx V ty`);
  - **garis koordinasi sudah dihapus**.
- Aturan kartu (`org-tree.ts` → `buildOrgCards`):
  - jabatan yang dipegang beberapa orang dijadikan **satu kartu**, dengan nama-nama orangnya tersusun ke bawah;
  - **kecuali** kalau setiap pemegang punya bawahan sendiri; maka kartunya dipisah per orang (mis. Pengawas Teknik & Pemeliharaan ×4, Danton ×4).
- Kartu dibuat dari **penugasan aktif** (dikunci per `assignment_id`) dan atasan per penugasan.
- Tampilan awal: Manager, Asisten Manager, dan Asisten terbuka; cabang lain dibuka dengan tombol `+`.
- Toolbar (`OrgToolbar`):
  - daftar jabatan (`PositionListPanel`, dikelompokkan per bidang);
  - pindah ke jabatan tertentu (cabang induknya otomatis dibuka);
  - Buka/Tutup Semua.
- Legenda warna BRM (`ChartLegend`), MiniMap, Controls.
- Klik orang membuka panel samping `EmployeeDetailSheet`:
  - detail karyawan, Telepon/WhatsApp/Email (`EmployeeContactButtons`);
  - atasan dan bawahan;
  - Bidang dan Keterangan.
  - Garis koordinasi TIDAK dipakai: `coordination_ids` sudah dihapus dari jabatan (tipe, mock, panel detail).
- File lain:
  - layout: `layout-org-chart.ts` (`COLUMN_GAP` 32, `ROW_GAP` 96), `node-size.ts` (`NODE_WIDTH` 288);
  - rangkaian chart: `build-org-chart.ts`, `OrgCardNode.tsx`, `EmployeeCard.tsx`, `useOrganization.ts`, `brm-level.ts`.
- Catatan React Flow:
  - node diberi `style.pointerEvents = "all"`, karena tanpa itu kartu tidak bisa diklik;
  - node/edge distabilkan dengan `useMemo`/`useCallback`.
- Fitur efek hover garis pernah dibuat, lalu **di-rollback** atas permintaan pemilik proyek.

### 6.4 Bidang (`features/bidang/`)
- Master data CRUD: nama dan keterangan. Seed berisi 7 bidang; Operasional Wilayah I/II digabung menjadi "Operasional".

### 6.5 Jabatan (`features/jabatan/`)
- CRUD jabatan:
  - Kode (`JAB-xxx`), Nama, Level BRM, Bidang, Keterangan;
  - isian "Wilayah" sudah diganti "Keterangan" (`area` → `description`).
- **Bidang opsional untuk BRM-1, wajib untuk BRM-2 ke bawah** (`needsDivision`).
- **Atasan Langsung sudah DIHAPUS dari jabatan.** Atasan sekarang diatur per penugasan karyawan. Satu jabatan **boleh dipegang beberapa orang**.
- Kartu statistik (`JabatanStats`, `position-stats.ts`): total jabatan, per level BRM, dan per bidang.
- `BrmLevelBadge` untuk badge warna BRM.

### 6.6 Sub Unit, Kategori Objek, Objek Penempatan
- **Sub Unit** (`features/sub-unit/`): master CRUD (Kantor Induk, Agrowisata Gunung Mas, Rancabali, Malabar), tidak terikat bidang.
  - Tidak bisa dihapus selama masih dipakai objek atau penugasan.
- **Kategori Objek** (`features/kategori-objek/`): master CRUD (Penginapan, Wahana, Restoran, Kafe, dll).
- **Objek Penempatan** (`features/objek-penempatan/`): CRUD dengan Nama, Kategori, **Sub Unit (bisa lebih dari satu)**, dan Keterangan. Contohnya ATV, Flying Fox, Glamping, Tea Bridge (di Gunung Mas dan Malabar).
  - Sub unit tidak bisa dilepas dari objek selama masih dipakai penugasan aktif.
  - Satu penugasan bisa punya **beberapa objek penempatan** (`placement_object_ids: string[]`), mis. House Keeping untuk Bungalow + Pondokan.

### 6.5a Job Grade Jabatan
- `positions.job_grade`: angka bulat 1–99, **opsional** (`checkJobGrade`, `formatJobGrade` di `lib/position-rules.ts`); data awal semua kosong.
- Form Jabatan: isian angka "Job Grade". Ikut dikirim di penugasan, jabatan utama karyawan, rencana penempatan, dan item mutasi (dari/ke).
- Tampil sebagai **kolom tersendiri** di semua tabel yang memuat jabatan; kosong = "-".
  - Tabel DataTable (bisa diurutkan & DIFILTER): preset `jobGradeColumn` (`sortUndefined: "last"` → "-" selalu di bawah;
    filter centang berisi grade yang ada di data, urut angka, + "- (belum diisi)") di Jabatan,
    Jabatan Karyawan, pilih karyawan Mutasi, pilih karyawan Regu, dan pilih karyawan Penonaktifan.
  - Tabel kecil (tanpa urut): Histori Jabatan, Penonaktifan langkah 1 & 4, Penambahan detail & Tinjau, Mutasi detail & Tinjau ("dari → ke").

- DataTable kini mendukung `meta.filter.options` berupa FUNGSI `(values) => FilterOption[]` (pilihan dihitung dari data kolom).

### 6.6a Kode Afdeling Sub Unit
- Sub unit = afdeling, punya `afdeling_code` (mis. Kantor Induk AFD02, Agrowisata Gunung Mas AFD03; Rancabali & Malabar belum diisi).
- Opsional, disimpan huruf besar, unik bila diisi (`lib/sub-unit-rules.ts`, `checkAfdelingCode`, `normalizeAfdelingCode`).
- Tampil hanya di master Sub Unit: kolom "Kode Afdeling" (cari & urut) dan isian di form (otomatis huruf besar).

### 6.7 Data Karyawan (`features/karyawan/`)
- **Halaman daftar:**
  - kartu statistik `KaryawanStats`:
    - Total, Laki-laki, Perempuan, Rata-rata usia;
    - Status Karyawan dan rasionya;
    - Kelompok Usia, Pendidikan Terakhir;
    - Golongan & Masa Pensiun;
    - **Sebaran Karyawan per Status Karyawan** (`EmployeeBreakdownCard`, paling bawah, lebar penuh; hitungan di
      `employee-breakdown.ts`): tab Sub Unit · Bidang · Objek Penempatan · Kategori Objek · Level BRM · Jenis Kelamin · Pendidikan;
      tabel kelompok × Tetap/PKWT/Casual/Daily Worker + Total (persen) + batang proporsi bertumpuk + baris Total.
      Baris "Belum ditempatkan"/"Tanpa Bidang"/"Tanpa Objek"/"Tanpa Kategori"/"Belum diisi" selalu paling bawah.
      Tab baru cukup ditambah di `BREAKDOWN_GROUPS`.
  - tabel kolom:
    - No, Nama + avatar (klik = halaman detail; kolom `min-w-64` supaya nama tidak turun baris), Email, NIK, No. Registrasi,
      **Status Kepegawaian** (badge Aktif/Belum Aktif/Nonaktif, filter corong, **bawaan hanya Aktif**), Status (filter), Jenis Kelamin (filter), Usia ("55 tahun 7 bulan", diurutkan per total bulan);
    - **Tanggal Pensiun** (+ "usia pensiun 55/56 tahun") dan **Status Pensiun** (badge, filter, urut dari yang paling dekat); hanya karyawan Tetap, lainnya "-";
    - Pendidikan (filter), Telepon, WhatsApp (kosong = "-"), Aksi (Lihat Detail, Edit, Hapus).
  - kolom penempatan (11 November 2026) setelah kolom Status: **Jabatan** (jabatan utama + status penugasan; penugasan ganda =
    badge **"+1"** yang membuka popover semua jabatan aktif, `ActivePositionsPopover`), **Level BRM** (filter), **Sub Unit**,
    **Bidang**, **Objek Penempatan** (hanya objek pertama). Belum ditempatkan = "-". Telepon & WhatsApp kosong = "-".
  - Data dari `position` (jabatan utama + `division`, `sub_unit`, `placement_object`, `assignment_status`) dan `active_positions`
    (semua jabatan aktif, utama di indeks 0) di `GET /api/employees`; backend sudah mengirimnya (`placementSummary`).
  - filter **"Pensiun pada periode"** di atas tabel (`RetirementFilter`, logika di `employee-retirement.ts`): Dari [Bulan][Tahun] s.d. [Bulan][Tahun];
    boleh hanya Dari atau hanya Sampai; periode terbalik memunculkan pesan dan tidak menyaring; menyaring data SEBELUM masuk tabel.
  - filter **Status Kepegawaian** ada DI KOLOM TABEL (ikon corong; bawaan Aktif lewat `defaultColumnFilters` di TableConfig;
    "Reset filter & urutan" kembali ke Aktif). Dropdown lama di atas tabel dihapus. Halaman dikabari filter tabel lewat
    `onColumnFiltersChange` (DataTable) -> `selectedActiveStatuses`; dipakai Ekspor Excel & kalimat jumlah filter pensiun.
    Kartu **Masa Kerja** di detail memakai `service_months` dari server (masa nonaktif tidak dihitung) + "nonaktif sejak".
    Kartu statistik hanya menghitung karyawan **Aktif**. Usia/pensiun karyawan draf tanpa tanggal lahir tampil "-".
  - tombol **Tambah Karyawan** membuka wizard Penambahan (`/dashboard/karyawan/create` dialihkan ke `/dashboard/penambahan/create`).
  - filter **Periode Data** [Bulan][Tahun] [Bulan Ini] (`PeriodFilter`, aturan di `lib/period-rules.ts`), paling atas di kartu tabel;
    bawaan bulan berjalan; bulan yang belum tiba tidak bisa dipilih; tahun mulai dari Tanggal Masuk paling awal (`firstYearOf`).
    **Tanggal acuan** = tanggal terakhir bulan itu (bulan berjalan = hari ini), mis. "Data per 30 September 2026."
    Data diambil dari `GET /api/employees?period=YYYY-MM`: server menghitung `active_status`, `inactive_since`, `service_months`,
    `position` pada tanggal acuan; usia & pensiun (kartu statistik + tabel) dihitung di browser dengan tanggal acuan yang sama.
    Biodata (nama, alamat, pendidikan, batih, Status Karyawan) tetap data terbaru (tidak ada riwayatnya).
    `useApiGet` punya `refreshing` ("Memuat data periode..." selama ganti periode; data lama tetap tampil).
  - tombol **Ekspor Excel** (`ExportKaryawanButton`, sejajar dengan filter Periode Data di sisi kanan; di HP turun ke bawah) mengunduh file `.xlsx` dari `GET /api/employees/export?period=…&active_status=…`
    (ikut filter Status Kepegawaian tabel: tepat satu status dicentang = status itu; selain itu = semua) lewat `apiDownload`.
    **Isi & format Excel disusun backend** (format sama persis dengan file "Database Karyawan - Unit Agrowisata (Saat Ini).xlsx":
    108 kolom A–DD, header 2 baris biru #215F9A / hijau #00B050, Tahoma 11, teks data HURUF BESAR kecuali email huruf kecil).
    Nama file dari backend (Content-Disposition): "Database Karyawan PTPN I Regional 2 Unit Agrowisata - {Bulan} {Tahun}.xlsx".
    Mode mock membalas 501 (toast "Ekspor Excel hanya tersedia saat tersambung ke backend.").
- **Form karyawan** (`KaryawanForm`, `BiodataFields`, `karyawan-form-values.ts`):
  - **Foto opsional** (`PhotoUploadField`).
  - **Status Karyawan:** Tetap, PKWT, Casual, Daily Worker. NIK wajib untuk Tetap/PKWT dan opsional untuk Casual/Daily.
  - Biodata:
    - KTP 16 digit, Jenis Kelamin, Tempat/Tanggal Lahir (DatePicker), Agama, Status Perkawinan;
    - **Tanggal Masuk** (`hire_date`, wajib, tidak boleh di masa depan, harus setelah Tanggal Lahir) = dasar **masa kerja**;
    - **No. Telepon (wajib) dan No. WhatsApp (opsional, terpisah**; kosongkan kalau tidak punya WhatsApp — **tidak** lagi berarti "sama dengan telepon");
    - Email, Alamat.
  - Karyawan baru hanya dibuat lewat **Penambahan Karyawan** (form dibuka dari wizard dengan `activation`).
    Tombol **Simpan sebagai Draf** (cukup Nama + Status Karyawan) muncul untuk karyawan baru / Belum Aktif; Simpan biasa = data lengkap.
    Tanggal Masuk boleh di masa depan.
  - **Tab di bawah biodata** (tab Dasar Penambahan DIHAPUS, dokumen pindah ke usulan Penambahan):
    1. **Riwayat Pendidikan** (`EducationTab` + `EducationDialog`):
       - minimal 1 riwayat;
       - yang wajib hanya Jenjang dan Tahun Lulus;
       - Pendidikan Terakhir diambil otomatis dari jenjang tertinggi.
    2. **Data Batih** (`FamilyTab` + `FamilyMemberDialog`): Suami/Istri/Anak; jenis kelamin otomatis untuk Suami/Istri.
  - Tab menampilkan jumlah data dan titik merah kalau ada isian yang salah.
  - **Pop-up saat simpan:** konfirmasi ringkasan "Apakah data karyawan di atas sudah benar?" (pop-up dokumen & "Tempatkan sekarang?" dihapus).
- Hapus karyawan hanya untuk **draf yang belum pernah aktif** (tidak pernah ada di usulan non-Draf, tidak punya penugasan);
  karyawan lain nantinya dinonaktifkan.
- **Halaman Detail Karyawan** (`/dashboard/karyawan/[id]`, `KaryawanDetailPage` + `features/karyawan/detail/*`), hanya lihat:
  - judul: foto, nama, status, **badge Status Kepegawaian**, NIK & jabatan, tombol Telepon/Email/WhatsApp (`EmployeeContactButtons`), tombol Edit;
  - kartu ringkasan (gaya `NumberCard`, opsi `textValue`): Jabatan Sekarang, Usia, **Masa Kerja** (sejak Tanggal Masuk), Pensiun;
  - Biodata & Dasar Penambahan: tiga kolom (`DetailList`), label 14px, isi 16px;
  - tab: **Biodata**, **Riwayat Pendidikan** (link ijazah), **Data Batih**,
    **Riwayat Status Kepegawaian** (`StatusHistoryTab`: TMT, kejadian, keterangan, dokumen + link, status usulan),
    **Histori Jabatan** (semua penugasan dari `/api/position-assignments?employee_id=`, + Riwayat Atasan, link dokumen & usulan mutasi).
- File ijazah bisa dibuka: isi file disimpan di `file_data` record karyawan (mock) dan dilayani
  `GET /api/employees/[id]/files?type=ijazah&education=<id>`; file contoh tanpa isi -> PDF contoh.

### 6.8 Jabatan Karyawan (`features/jabatan-karyawan/`)
- Halaman **hanya untuk melihat** riwayat jabatan semua karyawan. Penambahan/perubahan jabatan dilakukan lewat Mutasi & Penempatan.
- Kartu statistik (`JabatanKaryawanStats`, `assignment-stats.ts`).
- Tabel (`JabatanKaryawanTable`):
  - kolom terpisah Jabatan, Level BRM, Sub Unit, Objek Penempatan (satu objek per penugasan; objek jabatan rangkap aktif bertanda "Jabatan rangkap · tidak dihitung"); kolom lain bisa dicari, difilter, dan diurutkan;
  - Status Jabatan (`AssignmentStatusBadge`), Atasan;
  - **Masa Tugas** (Aktif / Akan Datang / Selesai);
  - **No. Dokumen** (dengan link "Lihat usulan mutasi" kalau berasal dari mutasi) dan **Dokumen** (link PDF).
- Tombol "Mutasi & Penempatan" dan banner pengingat "N usulan mutasi menunggu dokumen".
- **Ubah Atasan** (tanpa SK):
  - pilih satu atau beberapa baris (kolom centang), lalu tombol "Ubah Atasan" (`SupervisorDialog`);
  - atasan bisa lebih dari satu, keterangan opsional, ada pop-up konfirmasi;
  - hanya calon atasan dengan level BRM lebih tinggi dari SEMUA karyawan yang dipilih.
- **Riwayat Atasan** per penugasan (`SupervisorHistorySheet`), dari menu aksi baris (`AssignmentRowActions`).
- `assignment-options.ts` berisi pembentuk opsi untuk karyawan, jabatan (dengan petunjuk "JAB-xxx · BRM-n", karena ada nama jabatan kembar antarwilayah), sub unit, objek (tersaring per sub unit), dan atasan.

### 6.9 Mutasi & Penempatan (`features/mutasi/`) — fitur terbesar
**Halaman daftar** (`MutasiListPage`, `MutasiTable`):
- kartu Menunggu Dokumen, Berlaku Bulan Ini, Draf, Dibatalkan;
- tabel No. SK, Jenis, Karyawan, TMT, Status, Dibuat; tombol **Buat Usulan**.

**Wizard 4 langkah** (`MutasiWizard`, `MutasiWizardPage`, `components/shared/WizardSteps` (dipakai bersama wizard Regu)), dipakai untuk membuat maupun mengubah usulan:
1. **Pilih Karyawan** (`StepPilihKaryawan`):
   - kartu Jenis Mutasi: Penempatan Awal, Rotasi, Promosi, Demosi, Penugasan Sementara;
   - tabel karyawan bercentang;
   - karyawan yang tidak cocok dengan jenisnya, atau sedang ada di usulan lain, tidak bisa dicentang dan diberi keterangan, mis. "Ada di usulan Promosi (Draf)".
2. **Atur Penugasan Baru** (`StepPenugasanBaru`, `MutasiItemCard`):
   - TMT Berlaku dan Keterangan untuk semua karyawan; tombol "Terapkan ke Semua" (sub unit & status);
   - satu kartu per karyawan **Dari → Ke**: jabatan lama yang diakhiri, jabatan baru, status, sub unit, **objek (satu objek, tersaring per sub unit; dikosongkan saat sub unit diganti kalau tidak tersedia; catatan memberi tahu apakah jabatan baru menjadi jabatan utama = objeknya dihitung)**, atasan, keterangan;
   - TMT Selesai untuk Penugasan Sementara;
   - peringatan jumlah bawahan yang atasannya akan dialihkan, dan pilihan **"Kembalikan N bawahan"** (hanya muncul kalau memang ada).
3. **Dokumen** (`StepDokumen`):
   - **Dokumen Dasar Mutasi & Penempatan** (`BasisDocumentFields`) di paling atas: Jenis (Memo, Nota Dinas, Disposisi, Surat Permohonan, Lainnya), Nomor, Tanggal, File.
     Opsional tapi sangat disarankan; boleh dikosongkan kalau SK yang diunggah sudah bisa jadi dasar. **Kalau file diunggah, Jenis/Nomor/Tanggal wajib** (`checkBasisDocument`).
   - **Sudah punya SK yang ditandatangani**: unggah scan, usulan langsung BERLAKU setelah disimpan;
   - **Buatkan SK dari template**: status MENUNGGU DOKUMEN;
   - Nomor SK otomatis `2A44/P/{yyyy}.{mm}.{dd}-` dan nomor urutnya **wajib diisi manual**;
   - Tanggal SK; Penandatangan (bawaannya Manager yang sedang menjabat).
4. **Tinjau & Simpan** (`StepTinjau`):
   - ringkasan, tabel perubahan jabatan, dan **perkiraan perubahan atasan otomatis** (`useTransferPreview` → `/api/transfers/preview`);
   - pop-up **peringatan "Dokumen dasar belum diunggah"** (Lengkapi Dulu → langkah 3 / Tetap Lanjutkan) kalau file dokumen dasar kosong, lalu pop-up konfirmasi.
- Tombol **Lanjut ter-disable** selama isian wajib langkah itu belum benar; di atas tombol tertulis "Lengkapi dulu untuk melanjutkan: ..." berisi daftar yang kurang.
- Tombol **Simpan sebagai Draf** ada di setiap langkah. Kalau server menolak, langkah yang bermasalah otomatis dibuka (`stepOfError`).
- Logika form ada di `mutasi-form-values.ts` dan validasi per langkah di `mutasi-validation.ts`.
- Bisa dibuka dengan isian awal dari alamat halaman: `/dashboard/mutasi/create?jenis=Penempatan%20Awal&karyawan=<id>`.

**Halaman detail** (`MutasiDetailPage`):
- pemberitahuan sesuai status (Draf / Menunggu Dokumen dengan 3 langkah / Berlaku / Dibatalkan beserta alasan);
- Data Usulan;
- kartu **Dokumen SK**, yang keterangannya menyesuaikan jalur dan status:
  - jalur **template**: link SK Kolektif PDF/Word dan kolom **Petikan SK** PDF/Word per karyawan;
  - jalur **"Sudah punya SK"**: dokumen template **disembunyikan**; yang tampil hanya scan yang diunggah;
- kartu **Dokumen Dasar** (Jenis, Nomor, Tanggal, File) dengan tombol Lengkapi/Ubah selama Draf / Menunggu Dokumen (`BasisDocumentDialog` → `POST /api/transfers/[id]/basis-document`);
- **Unggah Scan SK** (dengan konfirmasi) membuat usulan Berlaku. Kalau file dokumen dasar belum ada, muncul dulu pop-up **peringatan** (Lengkapi Dulu → dialog Dokumen Dasar / Tetap Lanjutkan → dialog unggah);
- **Unggah scan petikan** per karyawan (`UploadFileDialog`), menggantikan SK kolektif sebagai dokumen jabatan karyawan itu;
- daftar perubahan atasan (`SupervisorChangeList`);
- tombol **Ubah** (Draf / Menunggu Dokumen), **Hapus Draf**, **Batalkan** (`CancelTransferDialog`, alasan wajib hanya untuk usulan Berlaku);
- setelah unggah/batal, halaman dan badge sidebar dimuat ulang (`notifyTransfersChanged()`).

### 6.10 Shift & Jadwal (`features/shift`, `hari-libur`, `pola-kerja`, `regu-kerja`, `jadwal`)
Konsep dasar (hasil diskusi): **absensi nanti dihitung dari JADWAL harian per orang**, bukan dari pola.
Tiga lapis data: **Shift** (jam) → **Pola Kerja** (slot × hari siklus) → **Regu Kerja** (anggota + rotasi) → **Jadwal** (per tanggal).

- **Shift**: kode (maks. 4, **boleh sama** dengan shift lain; nama tetap unik), nama, jam mulai/selesai (`type="time"`, lintas
  tengah malam otomatis), istirahat, toleransi telat, batas scan masuk/pulang, **warna HEX** lewat `ShiftColorPicker`
  (palet rekomendasi tema `SHIFT_COLOR_PALETTE` di `shift-rules.ts`, atau ketik HEX/RGB/HSL + pipet; dibaca `lib/color.ts`,
  selalu disimpan HEX). `ShiftBadge` memakai warna itu sebagai latar + teks hitam/putih otomatis (`readableTextColor`).
  Tidak bisa dihapus kalau dipakai pola.
- **Hari Libur**: tanggal (unik), nama, jenis (Libur Nasional / Cuti Bersama / Libur Perusahaan). HANYA penanda di kalender
  (tidak otomatis meliburkan). Data contoh 2026 bukan kalender resmi.
- **Pola Kerja**: nama, panjang siklus 1–28 hari, slot (kode, nama, `rotates`, `shift_ids` per hari). Kolom hari = **Hari ke-1, Hari ke-2, …**
  (pola tidak terikat hari; hari ke-1 = Tanggal Mulai Berlaku Jadwal regu). `DayViewToolbar`: tampilkan [Hari ke-n | Nama Hari] +
  "Umpamakan Hari ke-1 = Senin…Minggu" — HANYA tampilan, tidak disimpan (`DayView`, `dayLabel` di `work-pattern-rules.ts`).
  Editor grid `PatternSlotEditor` (pilihan per hari berketerangan jam: "L (Libur)", "P (07.00–12.00)", "M (22.00–06.00 +1)" — `shiftOptionLabel`) + ringkasan `PatternSummary` (**jumlah slot** per shift per hari, jam kerja/minggu, peringatan >40 jam / tanpa libur).
  Konsep **offset siklus DIHAPUS** (membingungkan); pola 24 jam dibuat sebagai 4 slot yang urutannya berbeda.
- **Regu Kerja** — tiga halaman terpisah (data pilihan diambil bersama lewat `useReguFormData`; isian & aturan di `regu-form-values.ts`):
  - **Tambah Regu** (`/create`, `ReguWizard`) — wizard 2 langkah:
    1. **Data Regu** (`StepDataRegu`): nama, sub unit, objek, pola, ketua (opsional), mode rotasi **Tetap / Bergilir** + rotasi tiap N hari,
       **Tanggal Mulai Berlaku Jadwal** (`anchor_date`, hari apa pun = Hari ke-1 pola; dulu "Tanggal Patokan" & wajib Senin — sudah dihapus).
    2. **Anggota & Slot** (`StepAnggotaSlot`, boleh dilewati; anggota bergabung pada Tanggal Mulai Berlaku).
    Setelah simpan -> daftar regu.
  - **Edit Regu** (`/{id}/edit`, `ReguEditForm`) — HANYA Data Regu + kotak info "anggota tidak diubah di sini" dengan tombol
    **Edit Anggota Regu** (-> `/anggota`). Tombol kembali/Batal & setelah simpan -> **daftar regu**.
  - **Kelola Anggota** (`/{id}/anggota`, `ReguAnggotaPage`) — Tanggal Bergabung Anggota Baru + `StepAnggotaSlot`. Tombol kembali/Batal &
    setelah simpan -> **halaman asal** (`returnTo`): dari tombol **Kelola Anggota** di detail -> detail regu; dari tombol
    **Edit Anggota Regu** di form edit (`/anggota?dari=edit`) -> form Edit Regu.
  - Isi Anggota & Slot: tabel karyawan multi-pilih (`EmployeePickerTable`, saringan bawaan sub unit regu, karyawan yang aktif di regu lain
    tidak bisa dicentang) + daftar slot (`MemberSlotList`): anggota saat ini (latar abu, badge "Anggota saat ini", hanya dilihat) lalu karyawan
    baru dengan pilihan slot berketerangan jam kerja (`slot-hours.ts`, mis. "A — Posisi A · P 07.00–12.00 ×3, S 12.00–17.00 ×3, L ×1")
    + **Isi Slot Otomatis** (`autoFillSlots` di `group-members.ts`). Slot bergilir bentrok langsung ditandai.
  - Detail regu: anggota (`MembersTable`, status **Aktif / Akan Datang / Selesai**), **Kelola Anggota**, **Akhiri Keanggotaan**,
    **Pratinjau Rotasi 4 Minggu** (`RotationPreview`, proyeksi + "Shift kosong"; tidak ada shift kosong sebelum Tanggal Mulai Berlaku).
  - Breadcrumb `/anggota` = "Kelola Anggota Regu Kerja" (`lib/active-menu.ts`).
- **Jadwal Kerja** — dua halaman:
  - **Daftar** (`/dashboard/jadwal`, `JadwalKerjaPage` + `JadwalTable`): satu baris = satu regu (Regu, Lokasi & Pola Kerja bisa
    dicari/difilter, Anggota), aksi **Lihat Detail Jadwal** (nama regu juga bisa diklik).
  - **Detail Jadwal** (`/dashboard/jadwal/{id regu}`, `JadwalDetailPage`): judul regu + navigasi bulan ‹ ›; tombol kembali -> daftar.
    Isinya per bulan:
  - Belum ada jadwal → **Proyeksi** (`ScheduleProjectionPanel`) + tombol **Buat Jadwal** (hanya bulan berjalan & bulan depan).
  - Ada → `SchedulePeriodPanel`: status **Draf → Terbit → Terkunci**, tombol Terbitkan / Hapus Draf / Kunci / **Buat Ulang dari Tanggal…**.
  - Klik sel → `EditScheduleDialog` (shift baru / libur, alasan WAJIB kalau Terbit, riwayat perubahan). Titik kuning = ubahan manual.
  - **Buat Ulang dari Tanggal** (`RegenerateDialog`): pratinjau baris baru/dihapus/berubah/bentrok; ubahan manual dipertahankan
    (bisa dimatikan); kalau Terbit wajib alasan & setiap sel yang berubah dicatat di riwayat.
  - Peringatan otomatis kalau jadwal tidak sesuai lagi dengan anggota/pola terbaru (`outdated_count`).
  - Kalender bersama: `features/jadwal/ScheduleGrid.tsx` (akhir pekan diarsir, hari libur merah, kode slot kecil, baris Shift kosong).
- Penerbitan saat ini oleh **Admin SDM**. Ke depan: persetujuan ketua regu + terbit otomatis (status periode dibuat sebagai daftar aturan
  di `schedule-period-rules.ts` supaya mudah ditambah). Cron generate (tanggal 20 untuk bulan depan) nanti di backend Laravel;
  di mock diganti tombol "Buat Jadwal".
- **Belum dibuat**: scan & rekap absensi, cuti/izin, pengajuan tukar shift dengan persetujuan.

### 6.11 Penambahan Karyawan (`features/penambahan/`)
- **Daftar** (`PenambahanListPage` + `PenambahanTable`): usulan dengan status, jumlah karyawan, dasar, TMT, dokumen; aksi Lihat/Lanjutkan.
- **Wizard 4 langkah** (`PenambahanWizard`, logika di `penambahan-form-values.ts`; `/create` atau `/[id]/edit?langkah=1..4`):
  1. **Data Karyawan** (`StepDataKaryawan`): [Tambah Karyawan Baru] menyimpan draf usulan otomatis lalu membuka form karyawan
     di halaman terpisah (`/[id]/karyawan/baru`, `/[id]/karyawan/{employeeId}/edit`); kembali ke `?langkah=1`.
     [Pilih Karyawan] (`PickEmployeeDialog`): karyawan Belum Aktif yang tidak sibuk, atau Nonaktif. Kolom **Kelengkapan** ("Kurang n isian");
     Lanjut ter-disable selama ada data yang kurang.
  2. **Dasar Penambahan & Dokumen** (`StepDasarDokumen`): jenis per karyawan (Penerimaan Baru / Mutasi Masuk + unit asal wajib /
     Pengaktifan Kembali khusus Nonaktif), TMT Aktif; dokumen **Kolektif** atau **Per Orang** (`StatusDocumentFields` + `SignerFields`), opsional.
  3. **Penempatan** (`StepPenempatan`, opsional; tombol "Lewati" kalau kosong) memakai `PlacementFields` bersama Mutasi.
  4. **Tinjau & Simpan** (`StepTinjau`): ringkasan; peringatan kalau dokumen belum ada; konfirmasi → **Berlaku**.
- **Detail** (`PenambahanDetailPage`): Draf = Lanjutkan / Hapus Draf; Berlaku = **Unggah/Ganti Dokumen** (kolektif atau per orang,
  `UploadDocumentDialog`) dan **Batalkan Usulan** (alasan wajib, `CancelActivationDialog`). Kolom Status Karyawan menampilkan
  "Aktif mulai {TMT}" kalau TMT belum tiba.
- Bersama: `components/shared/SignerFields.tsx`, `FormPageLayout` (`extraActions`), `features/jabatan-karyawan/PlacementFields.tsx`
  (juga dipakai `MutasiItemCard`), `toSignerOptions`, `EmployeeActiveStatusBadge`.
- Aturan: `lib/activation-rules.ts`, `lib/signer-rules.ts`, `findMissingEmployeeFields` di `employee-rules.ts`.
- `DocumentScopeSection` (pilihan Kolektif / Per Orang + isian dokumen) dan `UploadDocumentDialog` (`documentsUrl`, `purpose`)
  dipakai bersama Penonaktifan.

### 6.12 Penonaktifan Karyawan (`features/penonaktifan/`)
- **Daftar** (`PenonaktifanListPage` + `PenonaktifanTable`): Dibuat, Karyawan, Jenis (filter), TMT Nonaktif, Dokumen, Status, Aksi.
- **Wizard 4 langkah** (`PenonaktifanWizard`, logika di `penonaktifan-form-values.ts`; `/create` atau `/[id]/edit`):
  1. **Pilih Karyawan** (`StepPilihKaryawan` + `PickActiveEmployeeDialog`): hanya karyawan Aktif yang tidak sedang di usulan lain.
  2. **Dasar & Dokumen** (`StepDasarPenonaktifan`): jenis per karyawan (7 jenis; "Samakan jenis untuk semua"), TMT Nonaktif
     (jenis **Pensiun → TMT otomatis dari tanggal pensiun, bisa diubah**), Unit Tujuan (Mutasi Keluar), Alasan (wajib PHK & Pensiun Dini);
     dokumen **WAJIB** kolektif / per orang.
  3. **Pratinjau Dampak** (`StepPratinjauDampak` + `useTerminationPreview` + `TerminationImpactList`), hanya dilihat:
     jabatan diakhiri, bawahan dialihkan ke atasan berikutnya, keluar dari regu kerja.
  4. **Tinjau & Simpan** (`StepTinjauPenonaktifan`): ringkasan + jumlah dampak; konfirmasi → **Berlaku**.
- **Detail** (`PenonaktifanDetailPage`): Draf = Lanjutkan / Hapus Draf (boleh dihapus); Berlaku = Ganti Dokumen & **Batalkan Usulan**
  (`CancelTerminationDialog`, alasan wajib); kartu (Perkiraan) Dampak per karyawan; "Nonaktif mulai {TMT}" kalau TMT belum tiba.
- Aturan: `lib/termination-rules.ts`.

### 6.13 Presensi & Upah karyawan Casual & Daily Worker (rancangan + Tahap 1)
**Rancangan yang disepakati (25 Oktober 2026)** — Tetap & PKWT diabaikan (remunerasi oleh Kantor Regional):
- Periode = bulan kalender (tutup buku akhir bulan; kolom "Gaji 26-31" di Excel lama tidak dipakai).
- Upah Harian = jumlah K × (Gaji Pokok ÷ HKE); HKE per karyawan, bawaan 25. Upah Flat Bulanan = Gaji Pokok penuh,
  **prorata** kalau masuk/berhenti di tengah bulan. Hanya kode **K** yang dibayar (DW = alat bantu admin; I, S, M=Mangkir,
  C=Cuti, L=Libur tidak dibayar; sel kosong = tidak masuk). Uang Makan = jumlah K × uang makan per hari (opsional per karyawan).
- Lembur (reguler & DW): tarif per jam = Gaji Pokok ÷ 173 (dibulatkan ke rupiah); semua hari = hari kerja biasa:
  jam ke-1 ×1,5, jam ke-2 dst ×2; maks 4 jam/hari, 18 jam/minggu; upah dibulatkan ke Rp 100 (PP 35/2021, sudah dikonfirmasi).
  Angka-angkanya di **Pengaturan Lembur** (bisa diubah tanpa mengubah kode), rumusnya di `lib/overtime-rules.ts`.
- Lembur DW = hari ke-21 dst untuk Casual yang dibatasi 20 hari; dibayar sebagai jam lembur. Nanti ada **Hitung Rekomendasi**:
  target = hari DW × Rp/hari, disebar acak (kelipatan 30 menit, maks 4 jam/hari, mulai 17.00) ke tanggal K/DW yang tidak punya
  lembur reguler, sedekat mungkin dengan target; ringkasan Target vs Upah Lembur DW ada di halaman Lembur DW.
- SPKL = dokumen "Daftar Lembur" per karyawan per bulan, 3 tanda tangan; SPKL Reguler & SPKL DW terpisah.
- Daftar Upah: pengelompokan bisa dipilih (bawaan Objek Penempatan; Segmen = Kategori Objek, Sub Unit, Bidang, Legacy = Kelompok
  Daftar Upah); Sub Unit + Kode Afdeling selalu tampil; satu karyawan = satu objek (objek jabatan utama), tidak ada lagi pembagian rata (menunggu backend, entri 72). Potongan (BPJS TK/KES,
  PPIP/PPh 21, Kebun/Unit) diisi manual per karyawan di daftar upah, bawaan 0.
- Absensi diunggah lewat Excel (3 bagian: Daftar Hadir, Lembur Reguler, Lembur DW). Tabel absensi backend dibuat TIDAK BERGANTUNG
  sumber (Excel / aplikasi mobile nanti / koreksi admin) dengan prioritas **manual > mobile > import Excel**; Excel tidak menimpa data
  mobile (dicatat sebagai konflik); periode yang dikunci tidak bisa berubah. Karyawan Casual & DW nanti absen lewat aplikasi mobile.
- Tahapan: (1) Data dasar upah ← sekarang, (2) Unggah Absensi, (3) Lembur DW otomatis, (4) Daftar Upah & dokumen (SPKL, ekspor).

**Tahap 1 — front end** (`features/skema-upah/`, `kelompok-upah/`, `cost-center/`, `pengaturan-lembur/`, `karyawan/detail/BankCostCenterTab.tsx`):
- **Skema Upah Karyawan**: Periode Data (bawaan bulan berjalan, tahun mulai `FIRST_WAGE_YEAR` 2026), kartu ringkasan, tabel
  (Nama + No. Reg, Status, Sub Unit + AFD, Objek, Jenis Upah / "Belum diatur", Gaji Pokok, HKE, Rp/hari, Batas Hari,
  Tunj. Operasional & Jabatan, Insentif, Uang Makan/hari, Kelompok, Berlaku Mulai); menu Aksi = Ubah/Atur Skema (`EditSkemaDialog`)
  & Riwayat (`SkemaHistorySheet`); centang baris → **Ubah Sekaligus** (`BulkSkemaDialog`, hanya isian yang dicentang dikirim; karyawan
  tanpa skema wajib diberi Jenis Upah + Gaji Pokok); **Unduh Template** & **Unggah Excel** (`ImportSkemaDialog`: periksa → pratinjau
  berubah/tidak berubah/salah → simpan, ditolak selama ada baris salah). Satu template untuk skema + rekening + cost center.
- Isian skema (`WageSchemeFields`, logika `skema-upah-form-values.ts`, aturan `lib/wage-rules.ts`): Jenis Upah (Harian / Flat Bulanan),
  Gaji Pokok, HKE (25), Dibatasi maks. N hari (20), Tunjangan Operasional & Jabatan (0), Insentif (0), Diberi Uang Makan + Uang Makan
  per Hari, Kelompok Daftar Upah (opsional), Berlaku Mulai, Keterangan. Setiap simpan = catatan riwayat baru (tidak pernah dihapus).
- **Rekening & Cost Center** untuk SEMUA karyawan: tab baru di detail karyawan (nilai berlaku + riwayat + dialog Ubah), dan tampil di
  tab Biodata (`bank_account`, `cost_center` di EmployeeProfileResource, opsional).
- Master **Kelompok Daftar Upah** & **Cost Center** (pola Bidang), **Pengaturan Lembur** (angka aturan + contoh perhitungan langsung
  `OvertimeExample` + jam mulai & uraian bawaan DW). Penandatangan SPKL/Daftar Upah yang dulu ada di sini dipindah ke menu
  **Penanda Tangan** (Tahap 4).
- Semua endpoint upah **tidak punya mock**: mode mock membalas 501 (`backendOnly()` di `mock-response.ts`).

**Tahap 2 — Unggah Absensi, front end** (`features/unggah-absensi/`, aturan `lib/attendance-rules.ts`, tipe `types/api/attendance.ts`):
- Satu halaman, pilihan Periode di atas, lalu **tab besar full width per kategori** (`EMPLOYEE_CATEGORIES` di attendance-rules):
  **Karyawan Casual** (tab kecil Daftar Hadir · Lembur Reguler · Lembur DW) dan **Karyawan Daily Worker** (Daftar Hadir tanpa
  kode DW & tanpa batas hari · Lembur Reguler; TIDAK ada Lembur DW). Tab disimpan di alamat (`?kategori=casual|daily-worker&tab=daftar-hadir|lembur-reguler|
  lembur-dw`; alamat lama tanpa kategori = Casual; halaman dibungkus Suspense karena `useSearchParams`). Semua permintaan absensi
  membawa `employee_category` (status unggahan kedua kategori diambil sekaligus untuk badge tab besar). Badge tab: ✓ sudah
  diunggah (lembur + jumlah baris) · ● Belum · ⚠ konflik. Status periode Draf / Dikunci (dikunci = unggah & koreksi mati).
- Setiap tab: `ImportSectionCard` (keterangan, terakhir diunggah, Riwayat → `ImportHistorySheet`, Unduh Template, Unggah File →
  `AttendanceImportDialog`: periksa → pratinjau baru/diubah/dihapus/tetap + salah/peringatan/konflik → simpan; salah menghalangi).
- Tab Daftar Hadir: `AttendanceRecapTable` (K, DW, I, S, M, C, L, Kosong, jam Lembur Reguler & DW, catatan peringatan/konflik) → klik
  nama → `AttendanceDetailSheet` (kalender bulan, warna per kode, ✎ manual, • mobile, tanggal tidak aktif abu-abu; daftar lembur; jejak
  perubahan) → klik tanggal → `AttendanceCorrectionDialog` (kode baru atau kosong, **alasan wajib**, sumber "manual").
- Tab Lembur Reguler / DW: `LemburTab` + `OvertimeEntryTable` (tanggal, karyawan, sub unit, objek, jam (+1 lewat tengah malam), durasi,
  uraian, sumber, catatan) + ringkasan jumlah baris · karyawan · jam.
- Dialog unggah umum **`components/shared/ExcelImportDialog.tsx`** (pilih → periksa → simpan, `extraFields`, `canSave`, `renderPreview`)
  dipakai Unggah Absensi DAN Unggah Excel Data Upah (`ImportSkemaDialog` sekarang hanya berisi tampilan pratinjaunya).
- Keputusan Tahap 2: koreksi manual per tanggal ada; >4 jam/hari, >18 jam/minggu, lembur di hari L/kosong, K melebihi batas, karyawan
  aktif tak ada di file = peringatan; lembur di hari I/S/M/C = salah; unggah ulang menggantikan data Excel bagian itu (termasuk
  mengosongkan); karyawan template = aktif minimal sehari dalam periode (tanggal tidak aktif diarsir); bulan s.d. bulan berjalan;
  lembur boleh beberapa baris per tanggal asal tidak tumpang tindih.
- Tabel rekap & daftar lembur juga menampilkan Jabatan, Kelompok Upah, Cost Center, Uraian Cost Center (nilai per akhir periode),
  sama dengan kolom template unggahan.

**Tahap 3 — Lembur DW otomatis, front end** (di tab Lembur DW; tipe `types/api/dw-overtime.ts`, aturan `lib/dw-overtime-rules.ts`):
- Hari DW = jumlah kode DW di daftar hadir. Target = hari DW × Rp/hari; Selisih = Upah Lembur DW − Target. Status: Sesuai (|selisih|
  ≤ upah 30 menit lembur), Kurang, Lebih, Belum ada lembur, Skema belum diatur.
- `DwTargetSection`: 4 kartu (karyawan ber-DW, total target, total upah, selisih) + `DwTargetTable` (centang baris, Jabatan, Sub Unit,
  Kelompok Upah, Hari DW, Rp/hari, Target, Jam DW, Upah, Selisih, Status, Sumber) + tombol **Hitung Rekomendasi** (semua / dicentang).
- `DwRecommendationDialog`: langsung menghitung pratinjau (tidak menyimpan) → per karyawan target, upah hasil, selisih, status, jumlah
  tanggal (klik = tanggal & jam), baris lama diganti / manual-mobile dipertahankan; yang dilewati + alasannya → **Acak Ulang** / **Simpan**
  (dikirim persis yang tampil).
- Penggantian sumber (keputusan 26 Okt 2026): **manual & mobile tidak pernah dihapus**; Hitung Rekomendasi menghapus baris Excel +
  rekomendasi lama karyawan yang dihitung; Unggah Excel Lembur DW menghapus SEMUA baris Excel + rekomendasi periode itu. Yang terakhir
  disimpan yang berlaku.
- Tab Lembur Reguler & DW: **Tambah Lembur** + menu Aksi per baris (Edit / Hapus) → `OvertimeEntryDialog` / `OvertimeDeleteDialog`,
  alasan wajib, hasilnya bersumber Manual; peringatan server (mis. > 4 jam) tampil di toast. Periode dikunci = semua tombol mati.
- Badge tab memakai `entry_count` (semua sumber), bukan hanya unggahan Excel.

**Tahap 4 — Daftar Upah & dokumen, front end** (`features/daftar-upah/`, `features/penanda-tangan/`; tipe `types/api/payroll.ts`,
`types/api/signature.ts`; aturan `lib/payroll-rules.ts`, `lib/signature-rules.ts`). Keputusan 26 Oktober 2026:
- Rumus (backend): Harian = min(K, batas) × Rp/hari (K > batas = peringatan); Flat = Gaji Pokok, prorata hari aktif; Lembur = reguler +
  DW; Uang Makan = K × per hari; Jumlah − Potongan (BPJS TK/KES, PPIP/PPh 21, Kebun/Unit; manual, bawaan 0) = Diterima.
- Pengelompokan HANYA **Kelompok Daftar Upah** atau **Bidang** (bidang jabatan utama); setiap karyawan tepat satu kelompok; tanpa →
  "Tanpa Kelompok"/"Tanpa Bidang". Objek/Segmen/Sub Unit & isian "Objek Daftar Upah" di skema DITUNDA.
- **Penanda tangan fleksibel** (menu Penanda Tangan ▾: Umum · Per Kelompok Daftar Upah · Per Bidang): susunan = bagian berurutan
  (nama bebas, mis. Dibuat/Diperiksa/Perhitungan Dibenarkan/Disetujui Oleh), tiap bagian ≥ 1 orang; orang = pilih karyawan (nama &
  jabatan selalu dari data terbaru, jabatan TIDAK bisa diubah) atau manual (nama + jabatan diketik). Dua susunan: Daftar Upah & SPKL,
  + Tempat. Kelompok/bidang tanpa susunan sendiri ("Pakai penanda tangan Umum") & sheet REKAP / Tanpa Kelompok/Bidang memakai Umum.
  Editor `SignatureSectionsEditor` (+ `signature-form-values.ts`, `useSignerEmployees` = karyawan aktif sekarang).
- Halaman Daftar Upah: Periode + status Draf/Dikunci + Kunci/Buka Kunci (alasan wajib; bulan berjalan belum bisa dikunci), Kesiapan
  (`PayrollReadinessCard`, hanya peringatan), 4 kartu, Kelompokkan berdasarkan (Tabs), rekap per kelompok (`PayrollGroupTable`, klik =
  filter rincian), rincian (`PayrollTable`: centang, Rincian Upah `PayrollDetailSheet`, Ubah Potongan `DeductionDialog` satu /
  sekaligus — isian kosong = tidak diubah), **Salin Potongan Bulan Lalu** (`CopyDeductionsDialog`: pratinjau → salin, hanya yang
  potongannya masih 0), riwayat kunci.
- **Satu tombol Ekspor** (`PayrollExportDialog`, keputusan 31 Okt 2026): Kategori (Casual / Daily Worker) · Jenis Dokumen
  (`PAYROLL_DOCUMENTS`: Daftar Upah · Payroll · SPKL Lembur Reguler + DW · SPKL Lembur Reguler · SPKL Lembur DW; yang memuat DW
  `casualOnly` -> Daily Worker hanya Daftar Upah, Payroll, SPKL Lembur Reguler)
  · Kelompok (centang banyak menurut pengelompokan halaman, jumlah karyawan per kelompok dihitung dari baris halaman lewat
  `rowInDocument`; kelompok kosong tidak bisa dicentang) · Format Excel/PDF. Setiap file = REKAP kelompok terpilih (tanda tangan
  Umum) lalu rincian per karyawan per kelompok (Excel: satu sheet per kelompok). SPKL Reguler + DW = satu blok per karyawan berisi
  semua tanggal; kolom **Jenis** hanya di Excel (rekap: baris Reguler/DW per kelompok; rincian: per baris lembur). Draf = bertanda
  DRAF; SPKL hanya karyawan yang dicentang kalau ada centang (tombol "SPKL yang Dicentang").
- Kunci periode membekukan angka (kedua pengelompokan) + penanda tangan; Tahap 2/3 & potongan ditolak selama dikunci.

---

## 7. Aturan Bisnis Penting

### Level BRM & pensiun
- BRM-1 = Manager (tertinggi). Angka BRM yang lebih kecil berarti level yang lebih tinggi.
- **Karpim** (BRM-1..3) pensiun pada usia **56**; **karpel** (BRM-4..6) pada **55**; karyawan yang belum ditempatkan dianggap 55 (`employee-rules.ts`).
- Tanggal pensiun = tanggal lahir + usia pensiun (sementara; mungkin nanti TMT tanggal 1 bulan berikutnya). **Hanya karyawan Tetap** yang punya masa pensiun (`hasRetirement`).
- Kategori pensiun (`RETIREMENT_PERIODS`, `getRetirementPeriod`): Sudah Pensiun, ≤ 1 bulan, > 1 ≤ 3 bulan, > 3 ≤ 6 bulan, > 6 bulan ≤ 1 tahun, > 1 ≤ 2 tahun, > 2 tahun (batas memakai bulan kalender, `addMonths`).

### Penugasan (jabatan karyawan)
- Status Jabatan: **Definitif, Penugasan, Pj, Plt, Plh, Ptr** (`assignment-rules.ts`).
- Masa tugas dihitung dari TMT mulai/selesai: **Akan Datang / Aktif / Selesai** (`getAssignmentPeriod`, `isAssignmentActive`).
- Atasan disimpan sebagai **id penugasan** (`supervisor_assignment_ids`), bukan id karyawan, karena satu orang bisa memegang beberapa jabatan.
- Atasan wajib untuk BRM-2 ke bawah dan harus ber-level BRM lebih tinggi serta sedang aktif (`needsSupervisor`, `canBeSupervisor`).
- Penugasan bawaan (seed) sah tanpa usulan dan tidak bisa dihapus.
- Jabatan utama karyawan: Definitif lebih dulu, kalau tidak ada maka BRM tertinggi (`findMainPosition`).

### Mutasi & Penempatan
| Jenis | Jabatan lama |
|---|---|
| Penempatan Awal | Tidak ada (khusus karyawan yang belum punya jabatan aktif) |
| Rotasi / Promosi / Demosi | **Wajib** dipilih, dan diakhiri sehari sebelum TMT Berlaku |
| Penugasan Sementara | Tidak mengakhiri jabatan lama; status bawaan Plt; ada TMT Selesai |

- **Status usulan:** `Draf` → `Menunggu Dokumen` (jalur template) → `Berlaku`; atau `Dibatalkan`.
- **Tidak ada fitur koreksi.** Kalau salah: hapus Draf lalu buat ulang, batalkan, atau buat usulan mutasi baru.
- **Tidak ada tahap persetujuan (approval).**
- **Pembatalan:**
  - Menunggu Dokumen: cukup dibatalkan; alasan opsional.
  - Berlaku: hanya bisa membatalkan **seluruh** usulan, dengan **alasan wajib**. Jabatan baru dihapus, jabatan lama aktif lagi, dan perubahan atasan dikembalikan.
  - Pembatalan Berlaku diblokir kalau karyawannya sudah dimutasi lagi, kalau ada usulan yang lebih baru mengubah bawahan yang sama, atau kalau ada orang lain yang kini melapor ke jabatan hasil usulan ini (`revertTransfer`).
- **Pengalihan atasan otomatis** (`planSupervisorChanges` di `transfer-plan.ts`): saat seseorang dipindah, bawahannya dialihkan
  - ke **pemegang baru** jabatan itu kalau jabatan tersebut diisi dalam usulan yang sama;
  - kalau tidak, **naik ke atasan orang yang dipindah** (mis. BRM-3 dipindah → BRM-4 melapor ke BRM-2).
- **"Kembalikan bawahan":** orang yang pindah ke jabatan yang dulu kosong bisa menarik kembali bawahan yang sebelumnya dialihkan dari jabatan itu (`vacated_position_id`).
- **Dokumen dasar mutasi:** sama dengan dokumen dasar Penambahan/Penonaktifan (isian berawalan `basis_`, diterjemahkan oleh
  `toStatusDocument` / `fromStatusDocument` di `transfer-rules.ts`): jenis SK/Memo/Nota Dinas/Disposisi/Surat Permohonan/Lainnya;
  opsional, tapi kalau salah satu isian diisi maka jenis, nomor, tanggal & file wajib; **penandatangan (`basis_signer_*`) wajib kalau SK**.
  SK mock mengutipnya di baris "Memperhatikan: ...".
- **Penandatangan SK mutasi** (wajib): Unit (pejabat yang sedang menjabat, bawaan Manager) / Kantor Regional / Head Office
  (nama & jabatan diketik) — komponen `SignerFields`, aturan `checkSigner`. Nomor & kop SK template tetap format unit.
- **Dokumen:**
  - nantinya dibuat backend; saat ini memakai file mock (`transfer-documents.ts`: PDF contoh dan Word berupa HTML `.doc`);
  - usulan baru berlaku setelah **scan SK kolektif** diunggah; backend nanti menyimpannya untuk semua karyawan;
  - petikan yang diunggah per karyawan **menggantikan** file SK kolektif untuk karyawan tersebut.
- Satu karyawan tidak boleh ada di dua usulan yang belum selesai (Draf / Menunggu Dokumen).
- Nomor SK harus unik antarusulan.
- Penandatangan dari Unit harus pejabat yang sedang menjabat (`unitSignerError` di `status-document-mock.ts`).

### Penambahan Karyawan (`lib/activation-rules.ts`, `lib/signer-rules.ts`)
- **Status karyawan dihitung saat dibaca** (`getEmployeeActiveStatus`): Aktif kalau ada item usulan Berlaku dengan TMT ≤ hari ini,
  selain itu Belum Aktif. (Nonaktif datang bersama fitur Penonaktifan.) Backend nanti memakai job harian pada TMT.
- Status usulan: **Draf → Berlaku**, atau Berlaku → **Dibatalkan** (alasan wajib). Hanya Draf yang bisa diubah/dihapus.
- Saat Berlaku: penugasan dibuat dari isian penempatan (nomor SK diambil dari dokumen kolektif / per orang).
  Pembatalan menghapus penugasan itu; diblokir kalau penugasannya sudah dimutasi lagi atau menjadi atasan orang lain.
- Syarat Simpan (Berlaku): data karyawan lengkap, belum aktif/terjadwal, tidak ada di usulan Draf lain atau mutasi terbuka,
  jenis sesuai status, TMT ≥ Tanggal Masuk, unit asal untuk Mutasi Masuk, aturan penempatan sama dengan Mutasi.
- **Dokumen dasar** (satu isian; jenis SK/Memo/Nota Dinas/Disposisi/Surat Permohonan/Lainnya): opsional; kalau satu isian diisi,
  jenis + nomor + tanggal + file wajib; **penandatangan wajib hanya untuk SK**. Usulan Berlaku boleh unggah/ganti dokumen kemudian.
- **Penandatangan** (`signer_source`): Unit (pilih pejabat aktif) / Kantor Regional / Head Office (nama & jabatan diketik).
- Karyawan Belum Aktif tidak bisa dimutasi (`checkEmployee` di `transfer-mock.ts` mewajibkan Aktif).
- Draf karyawan yang pernah masuk usulan non-Draf (termasuk yang **Dibatalkan**) tidak bisa dihapus permanen.

### Penonaktifan Karyawan (`lib/termination-rules.ts`, `lib/mock/termination-apply.ts`)
- Jenis: Pensiun, Pensiun Dini, Mengundurkan Diri, PHK, Kontrak Berakhir, Mutasi Keluar, Meninggal Dunia.
  Alasan wajib untuk PHK & Pensiun Dini; Unit Tujuan wajib untuk Mutasi Keluar. Dokumen dasar WAJIB (penandatangan wajib kalau SK).
- **TMT nonaktif = hari pertama tidak aktif.** Saat Berlaku (`applyTermination`):
  jabatan yang masih berjalan & keanggotaan regu diakhiri **sehari sebelum TMT**; bawahannya dialihkan ke atasan karyawan itu
  (`planSupervisorChanges` Mutasi, tanpa pemegang baru), tercatat di Riwayat Atasan dengan sumber "Penonaktifan {nomor}"
  (`supervisor_changes.termination_id`). Nilai lama disimpan di item (`ended_assignments`, `ended_memberships`) untuk pembatalan.
- Di mock dampak langsung diterapkan saat Berlaku (tanggalnya sudah benar); di backend job harian pada TMT. Akun login belum ada di mock.
- **Status karyawan** = kejadian TERAKHIR yang sudah tiba (Penambahan / Penonaktifan Berlaku): Aktif / Nonaktif / Belum Aktif.
  `inactive_since` = TMT nonaktif terakhir; `service_months` = jumlah masa aktif saja.
- Syarat Berlaku: karyawan sedang Aktif, belum terjadwal nonaktif, tidak di usulan Draf lain / mutasi terbuka,
  TMT > TMT aktif terakhir, tidak punya jabatan yang baru mulai pada/setelah TMT.
- **Pembatalan** mengembalikan jabatan, regu, dan atasan bawahan (yang belum diubah lagi); ditolak kalau karyawan sudah
  diaktifkan kembali lewat Penambahan (batalkan penambahan itu dulu).
- **Pengaktifan Kembali** (Penambahan, khusus Nonaktif): TMT aktif harus setelah TMT nonaktif terakhir.
- Mutasi & Penambahan menolak karyawan yang sedang di usulan Penonaktifan Draf.

### Shift & Jadwal (`lib/shift-rules.ts`, `work-pattern-rules.ts`, `schedule-rules.ts`, `schedule-period-rules.ts`)
- Rumus rotasi satu anggota pada satu tanggal (`slotOnDate`, `dayIndexOnDate`):
  `selisih_hari = tanggal − anchor_date`, `putaran_sekarang = floor(selisih / rotate_every_days)`,
  `putaran_bergabung = floor((start_date − anchor_date) / rotate_every_days)`, `langkah_maju = sekarang − bergabung`,
  `index_slot = (posisi slot awal + langkah_maju) mod jumlah slot bergilir`, `day_index = (selisih mod cycle_days) + 1`.
- `start_slot_id` = slot **saat bergabung** (bukan saat anchor); semua anggota pindah slot di hari yang sama.
- Mode Tetap / slot `rotates = false` → selalu slot awal. Hanya slot bergilir di regu Bergilir yang **hanya boleh 1 orang**;
  slot tetap boleh dipegang beberapa orang (mis. pola Reguler Kantor).
- Satu karyawan hanya di **satu regu aktif**. Tanggal bergabung ≥ anchor_date (Tanggal Mulai Berlaku Jadwal, hari apa pun).
- `active_member_count` = anggota Aktif + Akan Datang; anggota baru disimpan bersama regu (`members` + `members_start_date` di payload).
- Lowongan (`findVacancies`) = slot tanpa pemegang aktif; di jadwal tersimpan = shift yang jumlah orangnya < kebutuhan pola (`computeVacancies`).
- Jadwal menyimpan **salinan jam** (`planned_start/end`); shift malam selesai keesokan hari; absensi dicatat pada tanggal mulai shift.
- Jendela jadwal: bulan berjalan + bulan depan (`monthPosition`). Draf boleh dihapus; Terkunci tidak bisa diubah/dibuat ulang.

### Lainnya
- Objek penempatan (satu per penugasan, opsional) harus tersedia di sub unit yang dipilih. Jabatan rangkap boleh punya objek, tetapi yang dihitung hanya objek jabatan utama (`isPrimaryAssignment`).
- Ubah Atasan (tanpa SK) tercatat di Riwayat Atasan dengan sumber dan keterangan.

---

## 8. Daftar Route Handler (API BFF)

| Route | Method | Keterangan |
|---|---|---|
| `/api/auth/login` | POST | Login (NIK/Email + sandi), set cookie |
| `/api/auth/logout` | POST | Hapus cookie |
| `/api/auth/me` | GET | Data user login |
| `/api/organization` | GET | Data struktur organisasi |
| `/api/divisions`, `/api/divisions/[id]` | GET POST / GET PUT DELETE | Bidang |
| `/api/sub-units`, `/[id]` | GET POST / GET PUT DELETE | Sub Unit |
| `/api/placement-categories`, `/[id]` | GET POST / GET PUT DELETE | Kategori Objek |
| `/api/placement-objects`, `/[id]` | GET POST / GET PUT DELETE | Objek Penempatan |
| `/api/positions`, `/[id]` | GET POST / GET PUT DELETE | Jabatan |
| `/api/employees`, `/[id]` | GET POST / GET PUT DELETE | Karyawan (multipart; `save_mode=draft`, `activation_id`). GET daftar menerima `period=YYYY-MM` (status, jabatan, masa kerja per tanggal acuan; salah / masa depan = 422) |
| `/api/employees/[id]/files` | GET | File ijazah (`type=ijazah`, `education`) |
| `/api/employees/export` | GET | File Excel data karyawan (`active_status`; kosong = semua). `forwardFile`; mock = 501 |
| `/api/employees/[id]/status-history` | GET | Riwayat status kepegawaian |
| `/api/employee-activations` | GET POST | Daftar / buat usulan penambahan (multipart, `action` = draft/submit) |
| `/api/employee-activations/[id]` | GET PUT DELETE | Detail / ubah / hapus draf |
| `/api/employee-activations/[id]/documents` | POST | Unggah/ganti dokumen dasar usulan Berlaku (`item_id` kosong = kolektif) |
| `/api/employee-activations/[id]/cancel` | POST | Batalkan usulan Berlaku (alasan wajib) |
| `/api/employee-activations/[id]/files` | GET | File dokumen dasar (`item=` untuk per orang) |
| `/api/employee-terminations` | GET POST | Daftar / buat usulan penonaktifan (multipart, `action` = draft/submit) |
| `/api/employee-terminations/preview` | POST | Pratinjau Dampak (JSON `items: [{id, employee_id, effective_date}]`) |
| `/api/employee-terminations/[id]` | GET PUT DELETE | Detail (+ dampak per item) / ubah / hapus draf |
| `/api/employee-terminations/[id]/documents` | POST | Ganti dokumen usulan Berlaku (`item_id` kosong = kolektif) |
| `/api/employee-terminations/[id]/cancel` | POST | Batalkan usulan Berlaku (alasan wajib) |
| `/api/employee-terminations/[id]/files` | GET | File dokumen dasar (`item=` untuk per orang) |
| `/api/position-assignments` | GET | Daftar penugasan (Jabatan Karyawan); `?employee_id=` untuk satu karyawan |
| `/api/position-assignments/[id]` | GET | Detail penugasan |
| `/api/position-assignments/[id]/decree-file` | GET | File dokumen penugasan (PDF) |
| `/api/position-assignments/[id]/supervisor-history` | GET | Riwayat atasan |
| `/api/position-assignments/supervisors` | POST | Ubah atasan (banyak sekaligus) |
| `/api/shifts`, `/[id]` | GET POST / GET PUT DELETE | Shift |
| `/api/holidays`, `/[id]` | GET POST / GET PUT DELETE | Hari libur |
| `/api/work-patterns`, `/[id]` | GET POST / GET PUT DELETE | Pola kerja (slot + isi hari dalam satu payload) |
| `/api/cost-centers`, `/[id]` | GET POST / GET PUT DELETE | Master cost center (mock = 501) |
| `/api/payroll-groups`, `/[id]` | GET POST / GET PUT DELETE | Master Kelompok Daftar Upah (mock = 501) |
| `/api/overtime-settings` | GET PUT | Pengaturan Lembur (tanpa penandatangan sejak Tahap 4; mock = 501) |
| `/api/wage-schemes` | GET `?period=` | Karyawan Casual & DW aktif + skema, rekening, cost center yang berlaku (mock = 501) |
| `/api/wage-schemes/bulk` | POST | Ubah skema banyak karyawan (`fields` = isian yang diubah) |
| `/api/wage-schemes/template` | GET `?period=` | File Excel template data upah (`forwardFile`) |
| `/api/wage-schemes/import/preview`, `/import` | POST | Periksa / simpan file Excel data upah (multipart `file`) |
| `/api/employees/[id]/wage-schemes`, `/bank-accounts`, `/cost-centers` | GET POST | Riwayat & tambah catatan skema / rekening / cost center |
| `/api/attendance-imports` | GET `?period=&employee_category=` POST | Status unggahan per kategori + riwayat / simpan unggahan (multipart `file`, `period`, `type`, `employee_category`) (mock = 501) |
| `/api/attendance-imports/template` | GET `?period=&type=&employee_category=` | File Excel template absensi/lembur per kategori (`forwardFile`) |
| `/api/attendance-imports/preview` | POST | Periksa file absensi tanpa menyimpan |
| `/api/fingerprint-conversions` | GET `?period=&employee_category=&page=` POST | Riwayat konversi finger print + KPI / unggah & baca file (multipart `file`, `period`, `employee_category`, `sub_unit_id?`, `replace_conversion_id?`); 422 membawa `code` |
| `/api/fingerprint-conversions/sample-file` | GET | Contoh file "Daftar Catatan" (mock: CSV) |
| `/api/fingerprint-conversions/[id]` | GET | Detail konversi (+ `raw_preview`, `apply_result`) |
| `/api/fingerprint-conversions/[id]/matches`, `/suggestions`, `/preview` | GET | Pencocokan ID mesin, saran karyawan (`?machine_id=&search=`), pratinjau Daftar Hadir (`?search=&sub_unit_id=&flag=&page=&per_page=`) |
| `/api/fingerprint-conversions/[id]/apply`, `/cancel-apply` | POST | Terapkan ke Daftar Hadir / batalkan penerapan |
| `/api/fingerprint-conversions/[id]/export`, `/original-file` | GET | Hasil Excel template Daftar Hadir (mock = 501) / file asli |
| `/api/fingerprint-conversion-settings` | GET PUT | Aturan scan dini hari ikut hari sebelumnya (persisten) |
| `/api/machine-id-mappings` | GET `?filter=manual\|auto\|all` | Pemetaan ID Mesin + jumlah per saringan |
| `/api/machine-id-mappings/bulk`, `/employee-options` | POST / GET | Simpan banyak pemetaan / pilihan karyawan untuk Ubah Karyawan |
| `/api/machine-id-mappings/[id]`, `/[id]/history` | PUT DELETE / GET | Ubah / lepas pemetaan, riwayat |
| `/api/attendance-summaries` | GET `?period=&employee_category=casual\|daily_worker` | Rekap daftar hadir per karyawan satu kategori |
| `/api/overtime-entries` | GET `?period=&type=&employee_category=` POST | Daftar lembur reguler / DW per kategori / tambah baris manual (alasan wajib) |
| `/api/overtime-entries/[id]` | PUT DELETE `?reason=` | Ubah (jadi Manual) / hapus satu baris lembur (alasan wajib; DELETE lewat query) |
| `/api/dw-overtime-targets` | GET `?period=` | Target vs Upah Lembur DW per karyawan (→ `/overtime-dw/targets`) |
| `/api/dw-overtime-recommendations/preview` | POST | Hitung rekomendasi Lembur DW tanpa menyimpan (`period`, `employee_ids?`) |
| `/api/dw-overtime-recommendations` | POST | Simpan rekomendasi (persis hasil pratinjau) |
| `/api/signature-settings/general` | GET PUT | Penanda tangan Umum (tempat + susunan Daftar Upah & SPKL) |
| `/api/signature-settings/payroll-groups`, `/[id]` | GET / GET PUT | Penanda tangan per Kelompok Daftar Upah (null = pakai Umum) |
| `/api/signature-settings/divisions`, `/[id]` | GET / GET PUT | Penanda tangan per Bidang (null = pakai Umum) |
| `/api/payroll` | GET `?period=&group_by=payroll_group\|division` | Daftar Upah (status, kesiapan, ringkasan, kelompok, baris) |
| `/api/payroll/deductions` | PUT | Ubah potongan satu / sekaligus |
| `/api/payroll/deductions/copy-previous` | POST `{period, save}` | Salin potongan bulan lalu (save false = pratinjau) |
| `/api/payroll/lock`, `/unlock` | POST | Kunci / buka kunci periode (buka: alasan wajib) |
| `/api/payroll/export` | GET `?period=&group_by=&employee_category=&document=&group_keys=&format=xlsx\|pdf&employee_ids=&sign_date=&show_draft=` | File Daftar Upah / Payroll / SPKL (`forwardFile`); `/api/payroll/spkl` dihapus |
| `/api/employees/[id]/attendance` | GET `?period=` PUT | Detail absensi (kode per tanggal, lembur, jejak) / koreksi manual (alasan wajib) |
| `/api/work-groups`, `/[id]` | GET POST / GET PUT DELETE | Regu kerja (+ anggota di resource) |
| `/api/work-groups/[id]/members` | GET | Anggota (tambah anggota lewat POST/PUT `/api/work-groups` dengan `members`) |
| `/api/work-groups/[id]/members/[memberId]` | PUT | Akhiri keanggotaan (`end_date`) |
| `/api/work-groups/[id]/projection` | GET `?from&to` | Proyeksi jadwal + lowongan (maks. 62 hari, tidak disimpan) |
| `/api/schedule-periods` | GET `?group_id&month` POST | Daftar periode / buat jadwal (Draf) |
| `/api/schedule-periods/[id]` | GET DELETE | Detail (+ baris jadwal, lowongan, `outdated_count`) / hapus Draf |
| `/api/schedule-periods/[id]/publish`, `/lock` | POST | Terbitkan / kunci |
| `/api/schedule-periods/[id]/regenerate/preview`, `/regenerate` | POST | Pratinjau / terapkan buat ulang dari tanggal |
| `/api/schedules/[id]` | PUT | Ubah satu sel (alasan wajib bila Terbit) |
| `/api/schedules/[id]/changes` | GET | Riwayat perubahan satu sel |
| `/api/transfers` | GET POST | Daftar / buat usulan mutasi (multipart, `action` = draft/submit) |
| `/api/transfers/preview` | POST | Perkiraan perubahan atasan |
| `/api/transfers/[id]` | GET PUT DELETE | Detail / ubah / hapus draf |
| `/api/transfers/[id]/activate` | POST | Unggah scan SK, lalu Berlaku |
| `/api/transfers/[id]/cancel` | POST | Batalkan (alasan) |
| `/api/transfers/[id]/basis-document` | POST | Simpan dokumen dasar (multipart; Draf / Menunggu Dokumen) |
| `/api/transfers/[id]/documents` | GET | Unduh SK/petikan (`type=sk\|petikan\|scan\|scan-petikan\|dasar`, `item`, `format=pdf\|doc`) |
| `/api/transfers/[id]/items/[itemId]/excerpt` | POST | Unggah scan petikan |

Error validasi memakai status **422**, dengan key `errors` per isian. Untuk item mutasi, formatnya `items.<itemId>.<field>`.

---

## 9. Data Mock

- **Store bersama:** `src/lib/mock/organization-store.ts` (`globalThis`).
  - Berisi divisions, subUnits, placementCategories, placementObjects, positions, employees, assignments, supervisorChanges, transfers, activations, terminations.
  - **`STORE_VERSION = 41`**: naikkan angka ini untuk me-reset data mock tanpa restart dev server, mis. setelah mengubah bentuk data atau untuk membersihkan data uji.
  - Fungsi `to*Resource` mengubah record menjadi bentuk respons API.
- **Data awal** (`src/lib/mock/organization/`):
  - `01-manager.ts` … `09-marketing-sales.ts`: jabatan per lampiran SK (`position()` dari `helpers.ts`);
  - `employees.ts`: 210 karyawan dummy dengan biodata, pendidikan, dan batih (sebagian Casual/Daily tanpa NIK; sebagian punya WA berbeda);
    tanggal masuk contoh paling lambat 2021 (minimal usia 18), selalu sebelum penugasan pertama;
    3 karyawan diberi tanggal lahir tetap (`NEAR_RETIREMENT_BIRTH_DATES`) supaya kategori pensiun ≤ 1, ≤ 3, ≤ 6 bulan punya contoh (per Oktober 2026);
  - `placements.ts`: sub unit, kategori, objek;
  - `assignments.ts`: penugasan awal (atasan dibagi round-robin, ada contoh Ptr/Plh dan riwayat Plt BRM-3);
  - `supervisor-changes.ts`;
  - `activations.ts`: 1 usulan penambahan seed `penambahan-data-awal` (Berlaku, SK kolektif KEP/IV.2/1667/XI/2023,
    penandatangan Head Office) berisi semua karyawan seed dengan TMT = Tanggal Masuk;
  - `terminations.ts`: usulan penonaktifan (data awal kosong);
  - `transfers.ts`: 2 contoh usulan, `mutasi-contoh-1` (Rotasi, Menunggu Dokumen) dan `mutasi-contoh-2` (Promosi, Draf);
  - `helpers.ts` menyimpan state seed (`seedEmployees`, `seedHolders`) supaya tidak terduplikasi saat hot reload.
- **Store jadwal terpisah:** `src/lib/mock/schedule-store.ts` (`globalThis.mockScheduleStore`, **`SCHEDULE_STORE_VERSION = 14`**):
  shifts, holidays, workPatterns, workGroups, groupMembers, schedulePeriods, schedules, scheduleChanges.
  Data awal di `lib/mock/schedule/` (shifts, holidays, work-patterns, work-groups). Generator: `schedule-generator.ts`
  (`buildEntries`, `plannedTimes`, `computeVacancies`). Seed: 3 regu (HK Gunung Mas bergilir, Keamanan Kantor 24 jam tetap,
  Administrasi Kantor reguler; anchor September 2026), jadwal Oktober 2026 **Terbit** & November 2026 **Draf**.
  Mock: `shift-`, `holiday-`, `work-pattern-`, `work-group-`, `schedule-period-`, `schedule-regenerate-mock.ts`.
- **Mock per entitas:** `division-`, `sub-unit-`, `placement-category-`, `placement-object-`, `position-`, `employee-` (+ `employee-lists-mock.ts`), `assignment-`, `supervisor-`, `activation-mock.ts` (+ `activation-apply.ts`, `activation-resource.ts`, `status-document-mock.ts`), `termination-mock.ts` (+ `termination-apply.ts`, `termination-resource.ts`), `status-history-mock.ts`, `transfer-mock.ts` (+ `transfer-plan.ts`, `transfer-resource.ts`, `transfer-documents.ts`), `auth-mock.ts`, `current-user.ts`, `sample-pdf.ts`.

---

## 10. Komponen, Hook, dan Lib Bersama

**`components/shared/`**
- Halaman: `PageHeader`, `PageState` (`PageLoading`/`PageError`), `FormPageLayout` (form selebar kontainer, tombol Batal/Simpan), `ListSection`, `NumberCard`, `StatBarList`.
- Dialog:
  - `ConfirmDialog` (ikon, tone warning/info, `preventDefault` di tombol aksi);
  - `ConfirmDeleteDialog`;
  - `FormDialog` (`stopPropagation` saat submit, abaikan klik di luar, Escape diabaikan selama daftar pilihan terbuka).
- Isian:
  - `FormFields.tsx`: `TextField`, `TextAreaField`, `SelectField` (opsi `{value,label}`, `emptyLabel`), `DateField`, `SearchSelectField`, `SearchMultiSelectField`;
  - `SearchSelect` / `SearchMultiSelect` (Combobox Base UI; daftarnya diberi `pointer-events-auto` supaya bisa diklik di dalam Dialog; perubahan nilai beralasan `escape-key` diabaikan);
  - `DatePicker`, `FileUploadField`, `PhotoUploadField`, `PasswordInput`, `RequiredMark`, `FieldNote`.
- Lainnya: `RowActions` (opsional `viewHref` = menu Lihat Detail), `FreshOnEachVisit`, `CompanyName`, `WhatsAppIcon`.
- Logo: `MestakaraLogo.tsx` -> `MestakaraMark` (belah ketupat saja, warna = currentColor) & `MestakaraLogoTile` (belah ketupat oranye di kotak hijau tua, seperti ikon aplikasi). Logo PTPN tidak dipakai lagi.
- **`data-table/`** (port dari proyek referensi, mode client-only):
  - fungsi: cari per kolom, filter checklist (mendukung nilai berupa array), urut, paginasi;
  - **pilih baris** (`selection` prop + `selectColumn`);
  - preset kolom: `rowNumberColumn`, `actionsColumn`, `toFilterOptions`.

**`hooks/`**
- `useLoad(load, deps)` → `{data, loading, refreshing, error, reload}`: ambil data lewat repository fitur
  (`useApiGet(path)` lama sudah DIHAPUS sejak semua fitur memakai repository);
- `useFormSubmit` → `submit`, `check`, `clearError`, `saving`, `errors`, `formError`;
- `useDeleteConfirm`.

**`lib/`**
- Aturan bisnis: `assignment-rules.ts`, `position-rules.ts`, `transfer-rules.ts`, `employee-rules.ts`, `file-rules.ts` (PHOTO 2MB, DOCUMENT/CERTIFICATE pdf/jpg/png 5MB).
- Util:
  - `validation.ts`: `requireText`, `requireSelection`, `requireAtLeastOne`, `mustBeDigits`, `mustBePhone`, `mustBeEmail`, `mustBeNikOrEmail`;
  - `date.ts`: `parseDate`, `toDateText`, `daysBetween`, `addDays`, `isoWeekday`, `mondayOf`, `formatDayName`, `getAge`, `monthsSince`, `getAgeInMonths`, `formatMonths` ("55 tahun 7 bulan" / "5 bulan"), `addMonths`, `MONTH_NAMES`, `formatDate`, `formatDateTime`;
  - `contact-links.ts` (WA 08xx → 628xx), `initials.ts`, `active-menu.ts`.
- Absensi: `attendance-rules.ts` (`ATTENDANCE_CODES`, `ATTENDANCE_IMPORTS` = konfigurasi 3 tab, `findImportByTab`, `SOURCE_LABELS`, `formatMinutes`, `minutesToHours`).
- Upah: `wage-rules.ts` (jenis upah, Rp/hari, format & parse rupiah, `checkWageScheme`), `overtime-rules.ts` (tarif per jam, jam dibayar, upah lembur).
- Periode: `period-rules.ts` (`DataPeriod`, `currentPeriod`, `periodReferenceDate`, `toPeriodParam`, `parsePeriodParam`, `isFuturePeriod`, `periodLabel`, `periodYearOptions`, `firstYearOf`, `lastMonthOf`) — dipakai browser & mock.
- Klien & sesi: `http-client.ts` (fungsi `api*` + interface `HttpClient` & objek `httpClient` untuk disuntikkan ke repository), `api-client.ts`, `session-cookie.ts`.

---

## 11. Kendala Teknis yang Pernah Muncul & Solusinya

| Masalah | Solusi |
|---|---|
| Kartu/tombol React Flow tidak bisa diklik | `style.pointerEvents = "all"` pada node |
| Garis organisasi berkelok / hilang sesaat | Edge kustom siku; `useMemo`/`useCallback` untuk node |
| Halaman login glitch saat resize | `sizes="576px"` pada gambar, hapus backdrop-blur |
| `/api/organization` jadi statis saat build | `await connection()` di GET mock |
| Error tipe `RouteContext` di route baru | `npx next typegen` |
| Data mock lama tidak ikut berubah di dev server | Naikkan `STORE_VERSION` |
| Karyawan terduplikasi (420) saat hot reload | State seed dipindah ke `helpers.ts` |
| **Dev server kadang tidak membaca file baru/yang diubah** (404 di route baru, perubahan tidak tampil) | `touch <file>` lalu muat ulang; kalau tetap tidak terbaca, restart `npm run dev` |
| `.next/dev/types` rusak (typegen bentrok dengan dev server) | `touch` file halaman supaya tipe dibuat ulang |
| Form masih berisi data lama setelah disimpan (Activity) | `FreshOnEachVisit` |
| `AlertDialogAction` menutup dialog sebelum langkah berikutnya | `event.preventDefault()` di onClick |
| Form dalam Dialog ikut men-submit form luar | `event.stopPropagation()` |
| Combobox di dalam Dialog tidak bisa diklik / dialog tertutup saat mengetik | Daftar `pointer-events-auto`; `onInteractOutside` preventDefault |
| Halaman melebar ke samping karena tabel lebar | `min-w-0` pada `SidebarInset` dan `<fieldset>` |
| Nama jabatan kembar antarwilayah sulit dibedakan | Petunjuk opsi "JAB-xxx · BRM-n" |
| Badge sidebar tidak berubah setelah unggah/batal | Sinyal `notifyTransfersChanged()` |
| Avatar ukuran besar tidak berubah | `data-[size=lg]:size-20` |
| Route/halaman baru 404 atau 500 kosong saat dev | `touch` file route/halamannya, tunggu kompilasi selesai, lalu muat ulang |
| Sesi login habis (8 jam) saat uji di Chrome | Login lewat form dengan akun uji di `auth-mock.ts` (login lewat fetch saja tidak cukup) |
| Badge varian `brand`/`premium` tampil pekat (hitam) | Warna shift kini HEX bebas dengan teks hitam/putih otomatis (`readableTextColor`) |
| Kolom tabel perlu urutan khusus (mis. kategori pensiun) | TanStack Table v9 memakai `sortFn` (bukan `sortingFn`) |
| Escape pada combobox yang daftarnya sudah tertutup MENGHAPUS semua pilihan (bawaan Base UI) | `onValueChange` mengabaikan `details.reason === "escape-key"` (`SearchSelect.tsx`) |
| PDF dari `/api/.../documents` berstatus 204 saat di-fetch di Chrome pengujian | Intersepsi PDF di browser (server memberi 200, cek dengan `curl`); bukan bug kode |

**Catatan Prettier:** menjalankan `npx prettier --write` dari folder ini memakai lebar baris bawaan (80) dan akan memformat ulang seluruh file. Kode proyek ini ditulis dengan baris ±120 karakter, jadi **jangan jalankan prettier** sebelum konfigurasinya disepakati.

**Catatan `AGENTS.md`:** blok di file ini ditulis ulang otomatis oleh `next dev`. Biarkan saja.

---

## 12. Cara Menjalankan & Menguji

```bash
npm install
```

```bash
npm run dev
```

- Buka `http://localhost:3000`. Login memakai akun uji di `src/lib/mock/auth-mock.ts`.
- Pemeriksaan sebelum menyerahkan pekerjaan:

```bash
npx tsc --noEmit -p .
```

```bash
npx eslint src
```

```bash
npx next build
```

- **Pengujian di Chrome** (*Claude in Chrome*):
  - Saat tab tidak terlihat, animasi/toast tertunda dan klik bisa hilang. Klik yang dilakukan sebelum halaman selesai hydrate juga hilang.
  - Untuk upload file, pakai `DataTransfer` + event `change` lewat JavaScript.
  - Setelah menguji, kembalikan data mock dengan menaikkan `STORE_VERSION`.
- Skrip uji API lama (node + fetch + FormData) pernah ditaruh di scratchpad sesi sebelumnya (`transfer-test.mjs`, `supervisor-test.mjs`); skrip-skrip itu tidak ada di repo.

---

## 13. Pekerjaan yang Belum Dikerjakan / Ide Lanjutan

**Belum dibuat sama sekali**
- Dasbor: kartu statistik dan grafik SDM yang sebenarnya (saat ini placeholder).
- Menu Presensi, Kinerja, Pelatihan, Analitik SDM, Laporan, Pengaturan (sudah dihapus dari sidebar sampai halamannya dibuat).
- `README.md` masih bawaan create-next-app.

**Integrasi backend Laravel** (`AUTH_MOCK=false`)
- Setiap route handler sudah punya cabang `forward(...)`, tetapi endpoint backend belum ada atau belum diuji.
- Pembuatan dokumen SK/petikan (PDF/Word) nanti dilakukan backend; saat ini memakai file mock.
- Penyimpanan scan SK kolektif untuk semua karyawan dan penggantiannya oleh petikan juga nanti di backend.

**Penambahan / Penonaktifan Karyawan**
- Badge sidebar jumlah usulan Penambahan / Penonaktifan Draf belum dibuat.
- Tombol "Nonaktifkan" langsung dari detail karyawan belum ada (lewat menu Penonaktifan Karyawan).
- Mock tidak menonaktifkan/mengaktifkan akun login; itu tugas backend.
- Form Mutasi/Penempatan masih mengizinkan beberapa objek per penugasan; ke depan dibatasi 1 objek
  (Data Karyawan sudah hanya memakai objek pertama).
- Klik angka di kartu Sebaran Karyawan untuk memfilter tabel karyawan (ditunda).
- `docs/erd/ERD-Backend-HR-Mestakara.docx` = v1.5; `-v1.2.docx` disimpan sebagai arsip.
- Di Chrome pengguna, fetch file PDF bisa mendapat 204 karena dicegat ekstensi pengunduh; server sendiri mengirim 200 (cek dengan curl).

**Hal kecil yang perlu dikonfirmasi pemilik proyek**
- Kartu statistik "Menjelang pensiun (≤ 2 tahun)" masih menghitung SEMUA status karyawan (termasuk PKWT/Casual/Daily) dan yang sudah lewat tanggal pensiun, sedangkan kolom Status Pensiun hanya untuk karyawan Tetap. Perlu disamakan?
- Struktur Organisasi hanya menampilkan penugasan **Aktif**. Mutasi dengan TMT di masa depan baru terlihat di bagan setelah tanggalnya tiba (keterbatasan yang sudah diketahui).
- Backend `PositionResource.php` (bagan organisasi) masih mengisi `whatsapp` dengan nomor telepon kalau kosong; perlu diubah
  menjadi `''` supaya sama dengan aturan baru (lihat riwayat no. 66).

**Pengujian Chrome yang sudah lengkap untuk Mutasi** (9 Oktober 2026)
- Ubah Draf, Hapus Draf, unggah petikan, unggah scan SK sampai Berlaku.
- Batalkan Berlaku (alasan wajib) dan batalkan Menunggu Dokumen.
- Jalur "Sudah punya SK", pop-up "Tempatkan karyawan sekarang?".
- Badge sidebar, dan dokumen template disembunyikan untuk jalur "Sudah punya SK".

---

## 14. Riwayat Pekerjaan (kronologis)

1. **Login** dari mockup Stitch, dengan revisi teks/elemen, layar penuh, NIK/Email, dan mock login.
2. **Layout dashboard** sidebar-07 dan menu HR; nama perusahaan responsif.
3. **Review 3 prinsip SANGAT MUDAH** pada logika dan pemecahan komponen.
4. **Struktur Organisasi** (React Flow) dari SK 1667/2023:
   - tombol WA/Telepon/Email, panel detail;
   - BRM menggantikan Strata, satu baris per BRM, garis siku;
   - efek hover dibuat lalu di-rollback;
   - garis koordinasi dihapus; aturan kartu gabung/pisah.
5. **Grup Organisasi & Jabatan:** master **Bidang** dan **Jabatan** (statistik, aturan Bidang per BRM).
6. Breadcrumb tanpa nama grup, form selebar kontainer, **DataTable** dengan cari/filter/urut.
7. Catatan form ukuran xs "Catatan: ..."; Wilayah jabatan diganti Keterangan.
8. **Grup Kepegawaian:** Data Karyawan (statistik, tabel, form biodata, foto, dokumen dasar, pop-up).
9. Tab **Dasar Penambahan / Riwayat Pendidikan / Data Batih**.
10. **Status Karyawan** (aturan NIK); statistik per status; kolom Jabatan dihapus dari tabel.
11. **No. Telepon dan No. WhatsApp dipisah.**
12. **Penugasan Jabatan:**
    - master Sub Unit dan Objek Penempatan;
    - Atasan Langsung dipindah dari jabatan ke penugasan;
    - 6 status jabatan; jabatan bisa dipegang banyak orang.
13. Menu Impor Data Karyawan dihapus; kolom No. Dokumen dan Dokumen (PDF).
14. Objek Penempatan terhubung ke banyak Sub Unit; master **Kategori Objek**; kolom tabel penugasan dipisah.
15. Diskusi proses bisnis: nama **Jabatan Karyawan** dan **Mutasi & Penempatan**, alur SK, pembatalan, dan pengalihan atasan.
16. **Tahap 1:** Penugasan Jabatan diubah menjadi Jabatan Karyawan (hanya lihat).
17. **Tahap 2:** Ubah Atasan (banyak karyawan sekaligus) dan Riwayat Atasan.
18. **Tahap 3:** data dan API mutasi (rencana atasan, aktivasi, pembatalan, dokumen mock).
19. **Tahap 4:** UI Mutasi & Penempatan (daftar, wizard 4 langkah, detail), badge, sambungan ke Jabatan Karyawan dan Data Karyawan.
20. **Pengujian lanjutan dan perbaikan kecil:**
    - badge langsung diperbarui; keterangan Dokumen SK sesuai jalur/status;
    - "Alasan: –" disembunyikan; tanda wajib pada scan SK; label tombol "Ya, Tempatkan";
    - dokumen template disembunyikan untuk jalur "Sudah punya SK";
    - pesan "sedang ada di usulan lain" diperjelas.
21. **Dokumen dasar mutasi & objek penempatan multiple** (9 Oktober 2026):
    - isian Dokumen Dasar di langkah 3 wizard + kartu & dialog di halaman detail; peringatan saat Simpan Usulan dan saat Unggah Scan SK;
    - tombol Lanjut ter-disable + daftar isian yang kurang;
    - `placement_object_id` → `placement_object_ids` di penugasan, item mutasi, tipe API, mock, tabel Jabatan Karyawan, dan panel Struktur Organisasi;
    - perbaikan Escape menghapus pilihan di `SearchSelect`/`SearchMultiSelect`.
22. **Data Karyawan — pensiun** (9 Oktober 2026): usia "tahun bulan", kolom Tanggal Pensiun & Status Pensiun (7 kategori, khusus karyawan Tetap), filter rentang periode pensiun.
23. **Data Karyawan — detail** (9 Oktober 2026): kolom Email, Telepon, WhatsApp dipisah; aksi Lihat Detail; halaman detail bertab + histori jabatan; file dokumen & ijazah bisa dibuka; `AssignmentPeriodBadge` dipakai bersama.
24. **Data Karyawan — masa kerja & tampilan detail** (9 Oktober 2026): isian Tanggal Masuk, kartu Masa Kerja, kartu detail bergaya NumberCard, font detail lebih besar & tiga kolom, kolom nama tabel lebih lebar.
25. **Shift & Jadwal** (10 Oktober 2026): diskusi konsep (ERD, rotasi, anchor/slot awal, pengganti, jendela jadwal, cron), lalu 5 tahap: Shift & Hari Libur, Pola Kerja, Regu Kerja + rotasi, Jadwal Kerja (periode Draf/Terbit/Terkunci, proyeksi, ubah sel + riwayat), Buat Ulang dari Tanggal + peringatan jadwal usang.
26. **Penyempurnaan Shift & Jadwal** (10 Oktober 2026): kode shift boleh kembar + pemilih warna (palet tema / HEX-RGB-HSL); pola kerja memakai Hari ke-n + toolbar nama hari (hanya tampilan); ringkasan "jumlah slot"; regu kerja jadi wizard 2 langkah (Data Regu, Anggota & Slot) dengan Tanggal Mulai Berlaku Jadwal hari apa pun, Kelola Anggota, status Akan Datang.
27. **Regu Kerja dipisah** (10 Oktober 2026): Edit Regu hanya data regu (kembali ke daftar regu) + tombol Edit Anggota Regu; halaman baru Kelola Anggota (`/regu/{id}/anggota`) menampilkan anggota saat ini di daftar slot; wizard 2 langkah hanya untuk Tambah Regu.
28. **Daftar Jadwal Kerja** (10 Oktober 2026): halaman Jadwal Kerja menjadi tabel regu (cari/filter/urut) + aksi Lihat Detail Jadwal; tampilan jadwal per bulan pindah ke `/dashboard/jadwal/{id regu}`.
29. **ERD backend** (11–12 Oktober 2026): `docs/erd/` berisi `ERD-Backend-HR-Mestakara.docx` + gambar ERD 0–4 (PNG & SVG), 32 tabel dalam 4 modul (riwayat atasan: `supervisor_changes` + tabel detail `supervisor_change_details`, bukan JSON). Garis koordinasi antarjabatan dihapus dari ERD dan front end (`coordination_ids`, baris Koordinasi di panel bagan; `STORE_VERSION` organisasi = 29).
30. **ERD v1.1 — Penambahan & Penonaktifan Karyawan** (13 Oktober 2026): 37 tabel / 5 modul, ERD 5 baru. Tabel `employee_activations` (Penerimaan Awal / Pengaktifan Kembali; dokumen dasar penambahan pindah dari `employees`), `employee_terminations` + `employee_termination_items` (SK massal/per orang, alur Draf → Menunggu Dokumen → Berlaku / Dibatalkan; jenis Pensiun, Pensiun Dini, Mengundurkan Diri, PHK, Kontrak Berakhir, Mutasi Keluar, Meninggal Dunia), `termination_ended_assignments`, `termination_ended_memberships`; `employees.active_status`/`inactive_since`, `users.is_active`/`deactivated_at`, `supervisor_changes.termination_id`. **Front end fitur ini BELUM dibuat** (menunggu konfirmasi).
31. **ERD v1.2 — keputusan Penambahan & Penonaktifan** (14 Oktober 2026), 40 tabel. Front end BELUM dibuat; urutan kerja berikutnya: front end Penambahan → Penonaktifan → revisi penandatangan Mutasi.
   - **Penambahan** (`employee_activations` + `employee_activation_items` + `activation_item_placement_objects/_supervisors`): wizard 4 langkah — (1) Data Karyawan [Tambah Karyawan Baru (draf cukup Nama + Status Karyawan, status Belum Aktif) / Pilih Karyawan Nonaktif; tabel + kolom Kelengkapan], (2) Dasar Penambahan & Dokumen [jenis Penerimaan Baru / Mutasi Masuk (unit asal wajib) / Pengaktifan Kembali; TMT; satu isian "Dokumen Dasar Penambahan" jenis SK/Memo/Nota Dinas/Disposisi/Surat Permohonan/Lainnya, Kolektif atau Per Orang, OPSIONAL], (3) Penempatan (opsional), (4) Tinjau & Simpan. Status Draf → Berlaku / Dibatalkan; hanya unggah (tanpa template).
   - **Penonaktifan** (`employee_terminations` + `_items` + `termination_ended_*`): wizard 4 langkah — Pilih Karyawan → Dasar Penonaktifan & Dokumen (WAJIB, kolektif/per orang, satu isian dokumen) → Pratinjau Dampak → Tinjau & Simpan. 7 jenis; bawahan otomatis dialihkan ke atasan; akun login dinonaktifkan/diaktifkan kembali otomatis.
   - **Penandatangan** (semua fitur, termasuk Mutasi): `signer_source` Unit / Kantor Regional / Head Office; Unit = pilih penugasan aktif, Regional/HO = nama & jabatan diketik; wajib bila jenis dokumen SK. Template & Menunggu Dokumen tetap hanya di Mutasi.
   - TMT masa depan: status berubah pada TMT (job harian); karyawan Belum Aktif/Nonaktif tersembunyi di Data Karyawan (filter Status, bawaan Aktif); masa kerja dikurangi masa nonaktif.
32. **Front end Penambahan Karyawan** (13–14 Oktober 2026): menu baru Penambahan Karyawan (daftar, wizard 4 langkah, detail,
    form karyawan halaman terpisah dengan Simpan sebagai Draf), dokumen dasar kolektif/per orang + penandatangan Unit/Regional/HO,
    unggah/ganti dokumen & pembatalan usulan Berlaku, tab Riwayat Status Kepegawaian, filter Status Kepegawaian (bawaan Aktif) di Data Karyawan,
    tab Dasar Penambahan karyawan dihapus, `PlacementFields` dipakai bersama Mutasi. `STORE_VERSION` organisasi = 31.
    Diuji di Chrome (draf → lengkapi → Berlaku → Belum Aktif sampai TMT → batalkan) + `tsc`, `eslint`, `next build` lolos.
33. **Front end Penonaktifan Karyawan** (13 Oktober 2026): menu Penonaktifan Karyawan (daftar, wizard 4 langkah, detail),
    status Nonaktif + `inactive_since` + masa kerja tanpa masa nonaktif, Pratinjau Dampak (jabatan, bawahan, regu), pembatalan,
    Pengaktifan Kembali di Penambahan, riwayat status gabungan (`status-history-mock.ts`), komponen dokumen bersama
    (`DocumentScopeSection`, `UploadDocumentDialog`). Perbaikan tumpang tindih kolom Kelengkapan di langkah 1 Penambahan.
    `STORE_VERSION` organisasi = 33, jadwal = 14. Diuji API + Chrome; `tsc`, `eslint`, `next build` lolos.
34. **Revisi penandatangan Mutasi + ERD v1.3** (13 Oktober 2026): penandatangan SK mutasi memakai `SignerFields`
    (Unit / Kantor Regional / Head Office; `signer_source`, `signer_name`, `signer_position`), dokumen dasar mutasi disamakan
    dengan Penambahan/Penonaktifan (jenis SK + `basis_signer_*`, `BasisDocumentFields` membungkus `StatusDocumentFields`),
    tampilan Tinjau & detail memakai `formatSigner`. ERD v1.3: kolom `transfers.basis_signer_*`, jenis SK di dokumen dasar,
    tata letak ERD 3 diperbaiki; docx utama ditimpa. `STORE_VERSION` = 35. Diuji API + Chrome; `tsc`, `eslint`, `next build` lolos.
35. **Kode Afdeling di Sub Unit + ERD v1.4** (13 Oktober 2026): `sub_units.afdeling_code` (opsional, unik, huruf besar) di tipe, mock,
    form, dan tabel Sub Unit; data awal AFD02 Kantor Induk & AFD03 Gunung Mas. ERD 1 + docx v1.4. `STORE_VERSION` = 37.
36. **Job Grade Jabatan + ERD v1.5** (13 Oktober 2026): `positions.job_grade` (opsional, 1–99) di tipe, mock, form, dan semua tabel
    yang memuat jabatan (kolom tersendiri; bisa diurutkan di DataTable, "-" di bawah). ERD 1 + docx v1.5. `STORE_VERSION` = 39.
37. **Filter Job Grade** (13 Oktober 2026): kolom Job Grade bisa difilter di semua DataTable (pilihan dari data + "- (belum diisi)");
    `meta.filter.options` boleh fungsi. `STORE_VERSION` = 40.
38. **Disambungkan ke backend Laravel** (15 Oktober 2026): `.env.local` diubah ke `AUTH_MOCK=false` (cadangan mode mock:
    `.env.local.bak-mock`), `BACKEND_URL=http://127.0.0.1:8000/api/v1`. Dicek otomatis: semua route handler `src/app/api/**`
    punya cabang `forward`/`forwardFile`/`callBackend`, dan setiap alamatnya ada di `../api/routes/api.php`; bentuk respons login
    (`data.token`, `data.user`) cocok. Kembali ke mock: `AUTH_MOCK=true`.
    Diuji di Chrome (15 Oktober 2026): login akun seeder berhasil; 17 endpoint daftar = 200 (database masih kosong, seeder Laravel
    hanya membuat akun login); CRUD Bidang + validasi 422 berhasil (data uji dihapus lagi). Perbaikan: `OrgToolbar` memakai
    `formatDate` bersama dan menampilkan "SK struktur organisasi belum diisi." saat SK kosong (sebelumnya "Invalid Date").
39. **Uji E2E seluruh alur dengan backend Laravel** (15 Oktober 2026), lewat BFF dari Chrome (akun seeder):
    master (Bidang, Sub Unit + kode afdeling, Kategori, Objek, Jabatan + Job Grade), Penambahan (draf, karyawan via
    `activation_id`, submit kolektif HO / per orang Unit + Memo, Mutasi Masuk, unggah dokumen menyusul, lengkapi draf via PUT
    multipart), Ubah Atasan + riwayat, Mutasi (pratinjau, template → unduh SK → unggah scan → Berlaku, unggah langsung,
    batal Berlaku, draf + hapus), Penonaktifan (pratinjau dampak, Berlaku → Nonaktif + bawahan dialihkan, batal → kembali,
    Pengaktifan Kembali), Shift/Hari Libur/Pola/Regu/proyeksi, Jadwal (Draf → ubah sel → Terbit → ubah sel beralasan →
    buat ulang → Kunci), akhiri anggota, serta semua validasi 422/409 yang diuji — SEMUA sesuai.
    **Bug backend (belum diperbaiki, `../api` tidak disentuh):** `POST /employee-terminations/{id}/cancel` DITERIMA (200)
    walaupun karyawannya sudah diaktifkan kembali lewat Penambahan; mock front end menolaknya (409).
    Catatan: PDF di Chrome pengguna bisa 204 karena ekstensi pengunduh; Laravel langsung mengirim 200 application/pdf.
    Data uji (Rina, Euis, Budi, Asep, Dewi, dst.) masih ada di database lokal Laravel.
40. **Perbaikan Akhiri Keanggotaan Regu** (15 Oktober 2026): tombol di `MembersTable` kini tampil selama keanggotaan belum
    Selesai (sebelumnya hanya kalau `end_date` kosong, sehingga anggota dengan tanggal akhir di masa depan tidak bisa diubah).
    `EndMemberDialog` menjadi "Ubah Tanggal Terakhir" (terisi tanggal lama) untuk anggota yang sudah punya tanggal akhir.
41. **Perbaikan "Mengalihkan ke halaman login" yang macet** (15 Oktober 2026): kalau token di cookie ditolak backend
    (kedaluwarsa 8 jam / dicabut / database di-reset), `/api/auth/me` sekarang MEMBUANG cookie sesi saat 401. Sebelumnya
    RequireAuth mengarahkan ke /login, lalu proxy.ts (cookie masih ada) mengembalikan ke /dashboard tanpa henti.
42. **Tombol Ekspor Excel Data Karyawan — front end** (23 Oktober 2026): tombol "Ekspor Excel" di halaman Data Karyawan,
    route `GET /api/employees/export` (`forwardFile`, mock 501), `apiDownload` di `http-client.ts` (nama file dari
    Content-Disposition, cadangan dibuat di browser). Format & isi Excel diputuskan dikerjakan di backend Laravel
    (prompt spesifikasi lengkap diberikan ke sesi backend; endpoint `GET /employees/export` harus didaftarkan SEBELUM
    `apiResource('employees')`). Keputusan: ikut filter Status Kepegawaian; NIK REG = No. Registrasi, NIK SAP = NIK;
    REGIONAL "II", KOMODITI "AGROWISATA", KSO "NON KSO"; urut BRM tertinggi lalu nama; teks HURUF BESAR, email huruf kecil.
    `tsc`, `eslint`, `next build` lolos. Tombol dipindah ke dalam kartu, tepat di atas tabel (rata kanan).
    **Diuji di Chrome dengan backend Laravel** (23 Oktober 2026): unduhan ±5–8 detik (596 karyawan, 204 KB), nama file benar,
    toast muncul; filter Aktif / Semua / Belum Aktif / Nonaktif = 200 (Belum Aktif & Nonaktif hanya header karena semua
    karyawan Aktif), nilai salah = 422. Format dibandingkan otomatis dengan file acuan (Python/openpyxl): nama sheet, teks
    header, 70 sel gabung, lebar & kolom tersembunyi H–P, tinggi baris 30/54/30, warna 215F9A/00B050, Tahoma 11, freeze,
    zoom 55, autofilter, format tanggal — SAMA; satu-satunya beda: A1:A2 diberi border kanan (tidak terlihat, karena B1
    sudah ber-border kiri). Teks data huruf besar, NIK/KTP teks (0 di depan aman). Jabatan, pendidikan, batih, email kosong
    karena database belum berisi data itu (0 penugasan). Tanggal Pensiun kosong untuk karyawan Tetap yang belum ditempatkan
    — sama dengan aturan front end (`employee-retirement.ts`).
43. **Filter Periode Data di Data Karyawan — front end** (23 Oktober 2026): filter Bulan + Tahun (`PeriodFilter`,
    `lib/period-rules.ts`), tanggal acuan akhir bulan / hari ini, `GET /api/employees?period=` (mock: `toEmployeeProfileResource`
    + `findMainPosition` + `getServiceMonths` + `getActiveAssignments` menerima tanggal; 422 untuk format salah / bulan yang
    belum tiba), usia & pensiun di kartu statistik dan tabel per tanggal acuan, `useApiGet.refreshing`, tombol Ekspor Excel
    pindah sejajar filter periode dan mengirim `period` (nama file cadangan = bulan periode). Prompt untuk backend sudah
    diberikan (kontrak `GET /employees?period=` dan `GET /employees/export?period=&active_status=`).
    `tsc` & `eslint` lolos; `next build` berhasil compile + generate 80 halaman, lalu berhenti karena peringatan keamanan
    versi Next.js 16.4.0 (menunggu keputusan pemilik proyek). Aturan periode diuji dengan skrip (18 kasus, termasuk Februari
    kabisat).
    **Diuji di Chrome dengan backend Laravel** (23 Oktober 2026): tata letak (Periode Data kiri, Ekspor Excel kanan sebaris),
    November–Desember 2026 ter-disable, tahun 1990–2026, "Memuat data periode..." lalu "Data per 31 Desember 2025.", Bulan Ini
    kembali ke Oktober 2026. Data backend per periode cocok dengan Tanggal Masuk (Jun 2015 = 156 Aktif, Jan 2024 = 299,
    Des 2025 = 458, Jun 2026 = 474, Sep/Okt 2026 = 596; status & masa kerja 0 selisih), kartu statistik & tabel 458,
    rata-rata usia & usia baris per 31 Des 2025 benar; period salah / masa depan = 422. Ekspor Des 2025: nama file
    "… - Desember 2025.xlsx", 458 baris, tidak ada Tanggal Masuk > acuan, usia (O) per acuan benar.
    Format ekspor kini punya baris 3 KOSONG abu-abu D9D9D9 tinggi 20 di bawah header, autofilter A3:DD…, freeze di bawah
    baris 3, data mulai baris 4 — **DISENGAJA** (dikonfirmasi pemilik proyek 23 Oktober 2026), jangan dianggap selisih
    dari file acuan. Tampilan HP dicek 25 Oktober 2026 di browser bawaan (375 px): filter turun ke baris berikutnya,
    Ekspor Excel selebar layar di bawahnya, tanpa geser ke samping.
44. **Pengelompokan menu sidebar** (25 Oktober 2026): tiga dropdown baru di `navigation.ts` — Kepegawaian: Data Karyawan,
    Jabatan Karyawan, **Usulan Kepegawaian ▾** (Penambahan, Penonaktifan, Mutasi); Shift & Jadwal: Jadwal Kerja, Regu Kerja,
    **Pengaturan Jadwal ▾** (Pola Kerja, Shift, Hari Libur); Organisasi & Jabatan: Struktur Organisasi, **Master Organisasi ▾**
    (Bidang, Sub Unit, Kategori Objek, Objek Penempatan, Jabatan). Menu langsung 16 -> 8; alamat halaman tidak berubah.
    `NavGroupMenu`: badge di sub-menu + jumlahnya di menu induk saat tertutup; dropdown otomatis terbuka saat halaman di
    dalamnya dibuka. Diuji di browser bawaan (Chrome extension sedang tidak tersambung): struktur menu, buka otomatis saat
    datang dari link "Tambah Karyawan", breadcrumb "Dasbor › Master Organisasi › Bidang" / "… › Pengaturan Jadwal › Shift".
    Badge belum terlihat langsung karena saat diuji tidak ada usulan mutasi Menunggu Dokumen. `tsc` & `eslint` lolos.
45. **Menu yang belum dibuat dihapus dari sidebar** (25 Oktober 2026): Presensi, Kinerja, Pelatihan, dan grup Lainnya
    (Analitik SDM, Laporan, Pengaturan) dihapus dari `navigation.ts` beserta ikonnya; grup Menu Utama kini hanya Dasbor.
    Contoh di komentar `lib/active-menu.ts` disesuaikan dengan menu yang ada. Teks halaman login (LoginHeroPanel) yang
    menyebut "presensi, dan kinerja" dibiarkan. Dicek di browser bawaan; `tsc` & `eslint` lolos.
46. **Presensi & Upah — rancangan + Tahap 1 front end** (25 Oktober 2026): diskusi & analisis file Excel lama (Daftar Upah, Lembur
    Reguler, Lembur DW: rumus Rp/hari, jam pengali, cara Lembur DW dihitung, cost center, rekening). Keputusan dicatat di bagian 6.13.
    Front end Tahap 1: menu **Presensi & Upah › Pengaturan Upah ▾** (Skema Upah Karyawan, Kelompok Daftar Upah, Cost Center,
    Pengaturan Lembur), tab **Rekening & Cost Center** di detail karyawan, 13 route handler BFF (mock = 501), tipe `types/api/wage.ts`,
    `cost-center.ts`, `payroll-group.ts`, `overtime-setting.ts`, aturan `lib/wage-rules.ts` & `lib/overtime-rules.ts`, `EXCEL_RULE`.
    Prompt backend Tahap 1 (data dasar upah + fondasi tabel absensi tidak bergantung sumber) sudah diberikan.
    `tsc`, `eslint`, `next build` lolos. Dicek di browser bawaan: menu, breadcrumb, form & validasi Kelompok, tab Rekening & Cost Center
    tampil; **belum bisa diuji dengan data** karena endpoint backend Tahap 1 belum ada (404 "Alamat API tidak ditemukan").
    Nama isian kontrak (mis. `spkl_signers`, `payroll_signers`, `operational_position_allowance`) perlu dicocokkan dengan backend saat
    endpointnya selesai.
47. **Tahap 1 — dicocokkan dengan backend & diuji di Chrome** (25 Oktober 2026). Kontrak disesuaikan ke backend:
    pencatat `created_by` / `updated_by` (bukan `*_name`); penandatangan `role_label` (nama boleh null → dijadikan teks kosong);
    baris `/api/wage-schemes` DATAR (`id`, `name`, `registration_number`, `employment_status`, `position`, `sub_unit`,
    `placement_objects` [{id,name}], `wage_scheme`, `daily_rate`, `bank_account`, `cost_center`); skema berisi `payroll_group` (objek) +
    `daily_rate`, `cap_days` null kalau tidak dibatasi (front end mengirim null); pratinjau impor `row`, `errors` [{column,message}],
    `changes` {wage_scheme, bank_account, cost_center}, `summary.total_rows`. Tambahan: kolom **Jabatan** di tabel Skema Upah.
    Bug yang ditemukan & diperbaiki: nama penandatangan null dari server membuat isian tak terkendali dan `.trim()` error saat simpan.
    Diuji di Chrome: Cost Center (tambah + kode otomatis huruf besar, kode kembar ditolak di isiannya, edit, hapus), Kelompok (9 data
    awal, tambah dengan urutan, hapus), Pengaturan Lembur (contoh 3 jam → 5,5 jam → Rp 75.500; validasi; simpan uraian & 6 penandatangan
    dari file Excel; "Terakhir diubah … oleh Admin SDM"), Skema Upah (364 Casual & DW Oktober 2026; Atur Skema + validasi + Rp/hari
    langsung Rp 95.000; Ubah Sekaligus 2 karyawan + validasi + konfirmasi; Riwayat; isian awal Ubah Skema; Unduh Template 597 baris;
    Unggah Excel: file salah → 1 berubah/1 salah & Simpan terkunci, file benar → simpan 1 perubahan, hanya cost center yang bertambah),
    tab Rekening & Cost Center + Biodata, validasi dialog Rekening (No. Rekening angka saja) & isian awal dialog Cost Center.
    **Data uji yang tertinggal di database lokal** (riwayat tidak bisa dihapus): skema upah A. ROHMAN, A. SUKMANA, ACEP MAULANA
    (Harian, Rp 2.375.000, HKE 25, maks. 20 hari, Gunung Mas — sama dengan file Excel), cost center A. ROHMAN 4A44AGR007, isian
    Pengaturan Lembur. Cost center UJI001 & kelompok "Uji Kelompok" sudah dihapus. Simpan rekening bank tidak diuji (supaya tidak ada
    rekening palsu di riwayat). `tsc` & `eslint` lolos.
48. **Tahap 2 — Unggah Absensi, front end** (26 Oktober 2026): halaman `/dashboard/upah/absensi` dengan Tab Bar (Daftar Hadir, Lembur
    Reguler, Lembur DW), kotak unggah + riwayat + unduh template + dialog unggah berpratinjau, rekap daftar hadir + panel detail
    kalender + koreksi manual, daftar lembur per jenis, menu **Unggah Absensi**, 7 route handler BFF (mock = 501), dialog unggah umum
    `ExcelImportDialog` (ImportSkemaDialog ikut memakainya). Prompt backend Tahap 2 (termasuk `GET /overtime-entries`) sudah diberikan.
    `tsc`, `eslint`, `next build` lolos. Dicek di browser bawaan: menu, tab & `?tab=`, kotak unggah, dialog unggah (Periksa File mati
    sebelum file dipilih), pesan error rapi; **belum diuji dengan data** karena endpoint backend Tahap 2 belum ada (404).
49. **Tahap 2 — dicocokkan dengan backend & diuji di Chrome** (26 Oktober 2026). Kontrak disesuaikan: jejak perubahan
    `{id, date, action, source, reason, changed_by, created_at, items: [{field, old_value, new_value}]}` (front end menampilkan
    "K → S" dari item `status_code`, `describeChange`); batch unggahan + `deleted_count` & `status` ("aktif"/"diganti" → badge riwayat).
    Bagian lain (status, pratinjau, rekap, daftar lembur, detail) sudah sama.
    Diuji di Chrome: template Daftar Hadir (judul, tanggal + hari, Minggu diarsir, dropdown kode, COUNTIF, data tersimpan ikut terisi);
    unggah salah → 1 salah ("Kode X tidak dikenal") + 1 peringatan (K 22 > batas 20), Simpan terkunci; unggah benar → tersimpan, badge ✓,
    "Terakhir diunggah …", rekap; panel kalender (1 Okt = Kamis); koreksi manual 6 Okt K → S (validasi kode sama & alasan wajib; ✎;
    jejak; rekap K 21 S 1); unggah ulang → 1 konflik "Manual S → file K (tidak ditimpa)"; Lembur Reguler: tumpang tindih & hari berkode
    S = salah, lewat tengah malam (+1) benar, tersimpan (2 baris · 5 jam); Lembur DW: tumpang tindih dengan lembur reguler tersimpan =
    salah, 5 jam = peringatan tapi boleh disimpan (2 baris · 6,5 jam); rekap menampilkan jam lembur; riwayat unggahan; tab & `?tab=`.
    **Data uji yang tertinggal** (Oktober 2026): daftar hadir A. ROHMAN (K 1–26 Okt kecuali Minggu = L) & A. SUKMANA (1–10 Okt),
    **koreksi manual A. ROHMAN 6 Okt = S** (prioritas manual: TIDAK akan tertimpa unggahan Excel berikutnya — koreksi lagi kalau perlu),
    lembur reguler A. ROHMAN 5 Okt 17–19 & 7 Okt 22–01, lembur DW 8 Okt 17–18.30 & 9 Okt 17–22, beserta jejak perubahannya.
    Data Excel lain akan tergantikan saat unggah ulang. `tsc` & `eslint` lolos.
50. **Tahap 2 — kolom identitas upah di tabel** (26 Oktober 2026): rekap Daftar Hadir & daftar Lembur Reguler/DW ditambah kolom
    Jabatan (setelah Nama), Kelompok Upah, Cost Center, Uraian Cost Center (setelah Objek), urutan sama dengan template unggahan backend.
    Nilai per akhir periode (tanggal acuan). Kontrak: `AttendanceEmployeeWageInfo {position, payroll_group {id,name}, cost_center
    {id,code,name}}` di `AttendanceSummaryRow` & `OvertimeEntryRow`. Backend sudah mengirimnya; diuji di Chrome (Oktober 2026): kontrak
    cocok persis, rekap 364 karyawan (345 berjabatan, 341 berkelompok upah & cost center, sisanya "-"), filter Kelompok Upah benar,
    daftar Lembur Reguler (2 baris) & Lembur DW (2 baris) menampilkan keempat kolom.
51. **Tahap 3 — Lembur DW otomatis, front end** (26 Oktober 2026): keputusan — Hitung Rekomendasi mengganti baris Excel + rekomendasi
    lama karyawan yang dihitung, Unggah Excel DW mengganti semua baris Excel + rekomendasi periode, manual & mobile selalu tetap; ubah /
    hapus / tambah per baris (alasan wajib, jadi Manual) di kedua tab lembur; status "Sesuai" = selisih ≤ upah 30 menit; badge tab dari
    `entry_count`. Baru: `types/api/dw-overtime.ts`, `lib/dw-overtime-rules.ts`, `DwTargetSection`, `DwTargetTable`,
    `DwRecommendationDialog`, `OvertimeEntryDialog`, `OvertimeDeleteDialog`; `OvertimeEntryTable` + kolom Aksi; `LemburTab` + `locked` &
    `onChanged`; 5 route handler (lihat bagian 8). Prompt backend Tahap 3 sudah diberikan. `tsc` & `eslint` lolos.
52. **Tahap 3 — diuji di Chrome dengan backend** (26 Oktober 2026). Kontrak `/overtime-dw/targets`, pratinjau, simpan, `entry_count`,
    POST/PUT/DELETE `/overtime-entries` cocok. Diuji: ringkasan Target vs Upah (rumus 13.728/jam, 1,5 jam → 34.300, 5 jam → 130.400);
    Tambah Lembur (validasi 5 isian, simpan Manual, ringkasan ikut berubah); Hitung Rekomendasi semua karyawan (5× acak via API: semua
    tanggal K/DW, tidak bentrok reguler/manual, mulai 17.00, kelipatan 30 menit, ≤ 4 jam/hari, ≤ 18 jam/minggu, jumlah upah cocok;
    baris manual dipertahankan & dihitung; simpan persis pratinjau, Excel lama dihapus); Ubah baris rekomendasi → Manual + peringatan
    > 4 jam; Hapus (alasan wajib, `?reason=`); Unggah Excel DW 1 baris → 17 rekomendasi dihapus, manual tetap; Hitung Rekomendasi
    1 karyawan dicentang → baris Excel-nya diganti, batch Excel jadi "diganti", centang dikosongkan; badge tab dari `entry_count`.
    Perbaikan saat uji: jam berdetik dari Chrome ("18:00:00") dipotong ke "HH:MM" saat dikirim di `OvertimeEntryDialog` (memotong di
    `onChange` TextField merusak cara mengetik, jadi tidak dipakai); keterangan dialog unggah Lembur DW menyebut "dan hasil rekomendasi";
    kotak unggah menampilkan "Unggahan terakhir (…) sudah tergantikan seluruhnya" bila batch aktif tidak ada tapi riwayat ada.
    Catatan dev server: folder route bersarang baru (`/preview`) sempat 404 sampai filenya disentuh (watcher Turbopack di Windows).
    **Data uji yang tertinggal** (Oktober 2026): daftar hadir A. ROHMAN 22–24 Okt = DW (K lainnya tetap, 6 Okt S manual), A. SUKMANA
    12–13 K & 14–15 DW, ACEP MAULANA 1 K / 2 DW / 3 K, ADE HERMANSYAH 1 DW; lembur DW: 9 baris rekomendasi A. ROHMAN, manual
    A. SUKMANA 14 Okt 17–18, manual ACEP 1 Okt 17–22; lembur reguler A. ROHMAN 5 & 7 Okt; beserta jejaknya.
53. **Tahap 4 — Daftar Upah, Penanda Tangan, ekspor & SPKL, front end** (26 Oktober 2026). Format file lama dipelajari (sheet
    kelompok DU, REKAP DPU, PayRoll, blok DAFTAR LEMBUR). Keputusan lihat bagian 6.13 Tahap 4 (pengelompokan hanya Kelompok Daftar
    Upah / Bidang, penanda tangan fleksibel di menu tersendiri, Excel + PDF, salin potongan, kunci = potret). Penandatangan lama
    (`spkl_signers`, `payroll_signers`, `SignerSettingTable`) dihapus dari Pengaturan Lembur. Baru: menu Daftar Upah & Penanda Tangan ▾,
    6 halaman, 12 route handler (bagian 8). Prompt backend Tahap 4 sudah diberikan. `tsc` & `eslint` lolos; **belum diuji (menunggu
    backend)**.
54. **Tahap 4 — diuji di Chrome dengan backend** (26 Oktober 2026), memakai data September (DU INPUT ABSEN, blok SPKL CASUAL &
    SPL CASUAL dw) sebagai Oktober; 31 Okt dibuat dari 24 Okt (K jadi DW kalau K sudah mencapai batas). Kontrak semua endpoint cocok.
    Hasil: 341 karyawan berskema dicek ulang di browser (lembur per tanggal, batas hari, jumlah, diterima) = cocok semua; Gaji Upah
    254 sama dengan DU September + 64 bertambah karena 31 Okt + 4 beda karena data; total Rp 805,9 jt (Sept 797,7 jt). Penanda
    tangan Umum / per kelompok (Malabar) / per bidang (F&B) — editor, validasi, geser, karyawan → jabatan otomatis; tercetak benar
    di Excel & PDF. Daftar Upah: kesiapan, kartu, rekap + filter, Bidang, rincian, potongan satu & sekaligus, salin (kosong), kunci &
    buka kunci (September). Ekspor Excel DU (sheet kelompok = REKAP = PAYROLL = Rp 805.838.050) & SPKL Excel/PDF benar.
    Perbaikan front end saat uji: `useFormSubmit` menampilkan pesan 422 untuk isian yang tidak ada di form (mis. `employee_ids.0`)
    sebagai pesan umum; `apiDownload` menolak file kosong; Rincian Upah tidak lagi menulis "Rp -0"; salin potongan disesuaikan
    dengan backend (`employees` = daftar karyawan, bukan angka) + daftar namanya.
    **Masalah backend**: PDF besar (DU semua kelompok, SPKL semua) kehabisan memori dompdf (128 MB); tabel DU PDF terpotong di kanan
    (kolom Jumlah Potongan & Upah di Terima). Prompt perbaikan sudah diberikan. Catatan: di komputer owner, PDF diambil alih
    pengelola unduhan (kemungkinan IDM) sehingga fetch menerima 204 walau file tersimpan.
    **Keterbatasan data**: 23 karyawan tanpa No. Registrasi tidak bisa diisi lewat template lembur (kunci baris = No. Reg) dan juga
    belum punya skema upah.
    **Data uji Oktober 2026 masih ada** (menunggu konfirmasi owner untuk dihapus): daftar hadir, lembur reguler (236), lembur DW
    (1.698), potongan uji (A. ROHMAN BPJS 50.000; PPh 10.000 untuk A. ROHMAN, A. SUKMANA, ACEP MAULANA), perubahan penanda tangan
    Umum (bagian "Dibuat Oleh"), Malabar, Food and Beverage, dan riwayat kunci/buka September 2026.
55. **Perbaikan error Next** (31 Oktober 2026): (1) dev: `Route "/": Could not validate instant` karena halaman "/" hanya
    `redirect("/dashboard")` -> `export const instant = false` di `src/app/page.tsx`. (2) `next build`: "[backend] GET ... gagal:
    needs to bail out of prerendering ... nextUrl.search" — sinyal internal prerender tertangkap `try/catch` di `forward` /
    `forwardFile` (`lib/api-client.ts`) -> `unstable_rethrow(error)` di awal `catch`. Build bersih, semua `/api/*` dinamis (ƒ).
    Aturan: setiap `try/catch` di route handler / Server Component yang membungkus API Next (request, cookies, headers, redirect,
    notFound) WAJIB memanggil `unstable_rethrow(error)` dulu.
56. **Dashboard & Analitik SDM — Tahap A, front end** (31 Oktober 2026). Keputusan: tidak ada filter global; SETIAP kartu & grafik
    berdiri sendiri dengan periode rentang bulan (bawaan awal tahun s.d. hari ini, maks 24 bulan, `lib/period-range.ts`); grafik &
    matriks juga punya filter Sub Unit / Bidang / Segmen / Objek Penempatan / Cost Center / Kelompok Daftar Upah / Status
    (`lib/dashboard-filters.ts`); kartu ringkasan & KPI tanpa filter dimensi. Bagian: 1 Ringkasan Eksekutif, 2 Komposisi Tenaga
    Kerja, 3 Biaya Upah & Lembur (tanpa Target vs Upah Lembur DW), 4–7 (Kehadiran & Lembur, Pergerakan, Regenerasi & Pensiun,
    Organisasi) = Tahap B. Pilihan periode/filter tidak disimpan (kembali bawaan saat dibuka).
    Bentuk data widget seragam (`types/api/dashboard.ts`: kpi, series, distribution, matrix, table, list) -> komponen
    `components/shared/dashboard/` (WidgetCard, PeriodRangePicker, WidgetFilterDialog, FilterOptionsContext, KpiTile,
    SeriesChart [batang/garis/bertumpuk, mendatar otomatis, onSelect], DistributionChart [donat/batang], HeatMatrixTable
    [Jumlah/Persen], MiniTable, ActionList, DashboardSection); warna dari token `--chart-*` (`lib/chart-colors.ts`);
    `hooks/useDashboardWidget` (pakai data GET /api/dashboard selama bawaan, selain itu ambil ulang kartu itu saja).
    Halaman Analitik SDM (`/dashboard/analitik`, menu Menu Utama): Topik (Karyawan, Upah Casual & DW), Metrik, Periode, Lihat per,
    Pisah per (matriks), Filter (chip + telusuri dengan klik), Jumlah/Persen, Batang/Garis/Donat, Urutkan, Top N, Ekspor Excel
    (`features/analitik/`, `lib/analytics-rules.ts`, `types/api/analytics.ts`). Route BFF: `/api/dashboard`,
    `/api/dashboard/widgets/[key]`, `/api/dashboard/filter-options`, `/api/analytics`, `/api/analytics/export`.
    `tsc` & `eslint` lolos.
57. **Dashboard & Analitik SDM Tahap A — diuji dengan backend** (31 Oktober 2026). Kontrak disesuaikan ke backend: GET /dashboard
    `widgets` = DAFTAR (dipetakan per `key` di DashboardPage) + `from`, `to`, `period_label`; filter-options `employment_statuses`
    = [{id, name}]; GET /analytics = { topic, metric, group_by, split_by, unit, from, to, filters, type: "rows"|"matrix", summary,
    rows? , data? (matriks) } -> dirapikan `toAnalyticsView` (lib/analytics-rules.ts); `summary.count` = jumlah KELOMPOK (kartu
    "Jumlah Kelompok" & "Rata-rata per Kelompok"). 23 widget lengkap & bentuknya cocok; angka upah = Daftar Upah.
    Diuji: periode per kartu (hanya kartu itu diambil ulang, "Periode khusus", ↺), grafik bertumpuk + filter Sub Unit + Lihat per
    Segmen, Analitik (ringkasan, telusuri klik baris -> filter + Lihat per berikutnya, topik Upah + Pisah per = matriks, ekspor Excel).
    Perbaikan tampilan: kepala kartu (judul & tombol satu baris, keterangan selebar kartu), SeriesChart otomatis mendatar bila nama
    kategori panjang, ujung sumbu dibulatkan "cantik", tanpa desimal di sumbu, "Periode khusus" hanya bila periode diubah, kalimat
    "▲ x% dibanding periode sebelumnya". **Masalah backend**: `to` = hari ini ditolak ("Tanggal tidak boleh melewati hari ini") karena
    `Carbon::parse` memakai UTC sedangkan `DataPeriod::today()` WIB -> semua kartu dengan periode bawaan gagal; analitik Upah dengan
    Pisah per + filter butuh ±16 detik. Prompt perbaikan sudah diberikan; uji ulang periode bawaan, matriks, donat, tabel, dan
    Perlu Tindakan menunggu perbaikan itu.
58. **Dashboard & Analitik — rapikan tampilan** (31 Oktober 2026). Backend zona waktu sudah diperbaiki; periode bawaan, matriks,
    donat, tabel, dan Perlu Tindakan tampil. Pilihan Jumlah/Persen (matriks dashboard & "Tampilan" Analitik) dan "Lihat per"
    Analitik jadi dropdown (`NativeSelect size="sm"`). Semua tabel dashboard & Analitik memakai `COMPACT_TABLE`
    (components/shared/dashboard/table-style.ts, huruf 12px, baris rapat); satuan orang/jam/hari ditulis sekali (judul kolom atau
    "Satuan: orang"), sel cukup angka (`formatCell`, `unitCaption` di lib/dashboard-format.ts). Donat: bertumpuk bila KARTU sempit
    (container query `@md`), daftar berupa grid dengan nama dipotong "..." sehingga angka/persen tidak keluar kartu. Biaya Upah per
    Kelompok & 10 Cost Center Terbesar kini selebar halaman (tidak berdampingan). Label sumbu grafik 11px. Diuji di 1526, 1280,
    768, dan 375 px: tidak ada geser horizontal halaman (tabel lebar bergeser di dalam kartunya). **Catatan backend**: GET /dashboard
    masih 7,7–15 detik; label rincian KPI Lembur dari backend memuat "(jam)" sehingga satuannya tampil dua kali.
59. **Data Karyawan — filter Status Kepegawaian di tabel** (31 Oktober 2026). Kolom baru "Status Kepegawaian" (badge
    `EmployeeActiveStatusBadge`, filter corong, bawaan Aktif) menggantikan dropdown di atas tabel. DataTable bersama mendapat
    `defaultColumnFilters` (TableConfig; dipakai saat tampil pertama & Reset) dan prop `onColumnFiltersChange`. Kartu statistik
    tetap hanya karyawan Aktif. Ringkasan Eksekutif Dasbor dicek: backend sudah menghitung karyawan Aktif saja (575; 22 Nonaktif
    sejak 30 September 2026 tidak ikut), jadi tidak perlu perubahan. Diuji di Chrome: bawaan 575 Aktif, pilih Nonaktif = 22,
    Reset kembali ke Aktif.
60. **Absensi & ekspor per kategori karyawan** (31 Oktober 2026). Unggah Absensi: tab besar Karyawan Casual / Karyawan Daily
    Worker (lihat 6.13 Tahap 2); Daily Worker hanya Daftar Hadir, kode DW salah, tanpa batas hari, tanpa lembur; unggah ulang hanya
    mengganti data kategori itu; Tambah Lembur hanya Casual. Daftar Upah: satu tombol Ekspor dengan Kategori, Jenis Dokumen (Daftar
    Upah, Payroll, SPKL Reguler + DW, SPKL Reguler, SPKL DW), centang Kelompok, Format (lihat 6.13 Tahap 4). Front end selesai &
    tampilannya dicek; **menunggu backend** (`employee_category`, satu endpoint ekspor `document`/`group_keys`, `/payroll/spkl`
    dihapus). Sebelum backend selesai, tab Daily Worker masih berisi semua karyawan dan ekspor masih memakai susunan lama.
61. **Revisi: Daily Worker juga punya Lembur Reguler** (31 Oktober 2026). Tab Karyawan Daily Worker = Daftar Hadir (tanpa kode DW)
    + Lembur Reguler; Lembur DW tetap hanya Casual (`hasDwOvertime`). Daftar lembur & Tambah Lembur per kategori
    (`/api/overtime-entries?...&employee_category=`). Rekap Daily Worker punya kolom Lembur Reguler, tanpa DW & Lembur DW. Ekspor
    Daily Worker: Daftar Upah, Payroll, SPKL Lembur Reguler. Diuji tampilannya di Chrome; menunggu backend (prompt revisi).
62. **Uji absensi & ekspor per kategori dengan backend** (31 Oktober 2026, data dummy lalu DIHAPUS). Kontrak cocok: status/rekap/
    daftar lembur per `employee_category` (Casual 323, Daily Worker 15 karyawan Okt 2026), kategori salah/kosong 422, Lembur DW &
    kode DW untuk Daily Worker 422, template per kategori (Lembur DW Daily Worker 422), pemeriksaan unggahan menolak karyawan
    kategori lain. Ekspor: 10 kombinasi kategori × dokumen (SPKL yang memuat DW + Daily Worker = 422), nama file & sheet (REKAP +
    satu sheet per kelompok), `group_keys`, `employee_ids`, SPKL Reguler + DW (Excel: kolom Jenis di rekap & rincian, JUMLAH karyawan
    unik). PDF diuji langsung ke backend (200, file valid); di browser fetch PDF bisa 204 kalau download manager (IDM) mencegat.
    **Catatan backend**: template Lembur Reguler/DW ikut memuat baris MANUAL, sehingga template yang diunggah ulang apa adanya
    ditolak "Tumpang tindih dengan Lembur ... manual tersimpan".
63. **Ekspor: tanggal tanda tangan & sakelar DRAF** (1 November 2026). Dialog Ekspor punya bagian "Pengaturan Dokumen":
    **Tanggal Tanda Tangan** (`DateField` + tombol "Bawaan"; bawaan = tanggal kunci WIB kalau dikunci, selain itu hari ini WIB,
    `defaultSignDate`; paling awal tanggal 1 bulan periode, `firstSignDate`; boleh diubah walau periode dikunci) dan sakelar
    **Tulisan DRAF** (hanya selama periode belum dikunci, bawaan ON; dikunci = tidak pernah DRAF). Dikirim sebagai `sign_date` &
    `show_draft`. `DatePicker`/`DateField` mendapat `minDate`. **Diuji dengan backend** (Okt 2026, draf): tanggal kustom tercetak
    di rekap & setiap kelompok (Daftar Upah, Payroll, SPKL), show_draft=0 menghapus DRAF di isi & nama file (SPKL menulisnya sebagai
    "BULAN : ... (DRAF)"), tanggal sebelum tanggal 1 periode / tidak valid / show_draft selain 1|0 = 422. Periode dikunci belum diuji
    (belum ada periode dikunci; tidak mengunci periode sungguhan hanya untuk uji).
64. **Unggah Absensi: kartu ringkasan biaya per tab** (1 November 2026). Angka upah diambil dari Daftar Upah (`/api/payroll?period=`,
    sekali per periode di `UnggahAbsensiPage`, dimuat ulang setelah unggah/koreksi/lembur berubah; disaring per kategori lewat
    `payrollRowsOf`), hitungan di `lib/attendance-summary.ts`. Daftar Hadir (`AttendanceCostCards`): Karyawan (Harian/Flat, tanpa
    skema -> tautan Skema Upah) · Hari Kerja K (rata-rata, K di atas batas) · Upah Hari Kerja · **Upah per Sub Unit / Afdeling**
    (daftar + batang porsi, jumlahnya = Upah Hari Kerja). Lembur Reguler (`OvertimeCostCards`): Total Jam · Upah Lembur Reguler ·
    Porsi terhadap Upah Hari Kerja · Biaya Lembur Terbesar. Lembur DW (kartu di `DwTargetSection`): Total Jam · Upah Lembur DW ·
    Target · Selisih. Kalimat "N baris · N karyawan · N jam" di atas tabel lembur dihapus. Tab besar kategori boleh turun baris di HP.
    Dicek di Chrome (Okt 2026: angka = Daftar Upah; 375 px tanpa geser horizontal).
65. **Data Karyawan: penempatan & sebaran per status** (11 November 2026). Tipe `EmployeePlacement`; `position` diperluas
    (`assignment_id`, `assignment_status`, `division`, `sub_unit`, `placement_object` = objek pertama) + `active_positions`.
    Mock: `findActivePlacements` + `toEmployeePlacement` (urutan Definitif lalu BRM tertinggi, sama dengan backend), `STORE_VERSION` = 41.
    Kartu `EmployeeBreakdownCard` + kolom Jabatan (+1 popover), Level BRM, Sub Unit, Bidang, Objek Penempatan; Telepon/WhatsApp kosong "-".
66. **Aturan WhatsApp diseragamkan** (11 November 2026): No. WhatsApp kosong = "-" / tidak ada, TIDAK lagi diganti No. Telepon,
    di semua tempat: tabel & tab Biodata Data Karyawan, `EmployeeContactButtons` (tombol Telepon/WhatsApp disembunyikan kalau kosong),
    `EmployeeDetailSheet` bagan organisasi (tombol WhatsApp nonaktif, baris "-"), mock `toPositionResource`, komentar tipe, dan
    catatan form ("kosongkan kalau tidak punya WhatsApp"). Data lama yang WhatsApp-nya kosong kini tampil "-".
67. **Grafik SeriesChart tidak lagi bertumpuk saat datanya banyak** (11 November 2026; berlaku di Analitik SDM & Dasbor).
    Ukuran dihitung di `components/shared/dashboard/series-chart-layout.ts` (`calculateChartSize`, angka-angka bisa diubah di atas file):
    mendatar = tinggi 32 px per kategori, lebar label kiri mengikuti nama terpanjang (64–200 px), nama > 28 huruf dipotong "…";
    tegak = lebar minimum per kategori (28 px, + 10 px per batang berdampingan), grafik bisa DIGESER ke samping kalau lebih lebar dari kartu,
    semua label bawah ditulis dan dimiringkan 40° (dipotong 18 huruf) kalau tidak muat di lebar kartu sebenarnya (`hooks/useElementWidth`).
    Legenda & tooltip buatan sendiri (`SeriesChartParts.tsx`): legenda di bawah grafik (bisa digulir, maks ±4 baris);
    tooltip menulis nama kategori lengkap, hanya seri bernilai ≠ 0 (maks. 10 + "+N lainnya") dan Total kalau serinya > 1.
68. **Analitik SDM: lebar kolom tabel lebih proporsional** (11 November 2026). `AnalitikTable`: No sempit, kolom <Lihat per> 2/5
    (min. 10rem, nama panjang turun baris), kolom metrik selebar angkanya (tidak turun baris), Porsi 2/5 (min. 10rem) — sebelumnya
    Porsi dikunci 12rem sehingga sisa ruang di layar lebar melebarkan kolom nama & angka. `HeatMatrixTable` (juga dipakai Dasbor):
    kolom nama 1/4 (min. 10rem), kolom angka min. 5rem, judul kolom panjang boleh turun baris.
69. **Logo PTPN diganti logo Mestakara** (12 November 2026). Sumber: ikon aplikasi di figcraft (`design/app-icon/web`).
    Favicon: `src/app/favicon.ico`, `src/app/icon.svg`, `src/app/apple-icon.png` (konvensi file ikon Next). Komponen baru
    `components/shared/MestakaraLogo.tsx` dipakai di SidebarBrand, LoginHeroPanel, dan LoginPage (versi HP). `public/images/logo-ptpn1.png` dihapus.
70. **Clean Architecture: pilot fitur Bidang** (16 November 2026). Hasil diskusi arsitektur `Presentation → Domain ← Data` per fitur
    (lihat "Pedoman Arsitektur Fitur" di bagian 3). `features/bidang/` kini berisi `domain/` (`division.ts` pindahan dari
    `types/api/division.ts`, `division-repository.ts`), `data/division-api-repository.ts`, `presentation/` (halaman, form, tabel,
    `bidang-form-values.ts`), `bidang.factory.ts`, `index.ts`. Bagian bersama: `HttpClient`/`httpClient` di `lib/http-client.ts`,
    hook `useLoad` (`useApiGet` dibuat di atasnya), aturan ESLint lintas fitur (`MIGRATED_FEATURES`). Impor tipe bidang di
    `jabatan/*`, `jabatan-karyawan/*`, dan `lib/mock/*` diarahkan ke `@/features/bidang`. Pengujian browser kini memakai `agent-browser`.
71. **Clean Architecture untuk SEMUA fitur** (16 November 2026). Lanjutan pilot Bidang (entri 70), perilaku aplikasi tidak berubah.
    - Semua file fitur dipindah ke `domain/` atau `presentation/`; tipe `types/api/*` dan aturan `lib/*-rules.ts` milik satu fitur dipindah ke
      `features/<pemilik>/domain/` (mis. `employee.ts` + `employee-rules.ts` -> karyawan, `organization.ts` dipecah: jabatan `position.ts` +
      organisasi `organization.ts`, `brm-level.ts` -> jabatan, `types/auth.ts` -> `auth/domain/auth-user.ts`). Yang tetap shared: lihat Pedoman aturan 8.
    - Setiap fitur punya repository (`domain/*-repository.ts` + `data/*-api-repository.ts`), `<fitur>.factory.ts`, `index.ts`;
      `ui.ts` untuk komponen yang dipakai fitur lain (mis. `@/features/karyawan/ui` -> KaryawanForm, PeriodFilter).
    - Semua halaman memakai `xModule.<repository>.<method>()` + `useLoad`; tidak ada lagi URL `/api/...` di presentation.
      `useApiGet` dihapus. `ExcelImportDialog` (prop `preview`/`save`), `UploadFileDialog` mutasi & `UploadDocumentDialog` penambahan
      (prop `upload`) kini menerima fungsi, bukan URL. `SIGNATURE_OWNERS[*].apiPath` dihapus.
    - `lib/http-client.ts`: `HttpClient` + `download`, `withQuery(path, params)`. ESLint menjaga pintu depan, kemurnian domain, dan data/ tanpa tampilan.
72. **Objek penempatan tunggal** (17 November 2026). Keputusan pemilik: satu penugasan paling banyak satu objek; jabatan rangkap
    boleh punya objek (tetap bisa CRUD) tetapi yang dihitung (upah, absensi, analitik, data karyawan) hanya objek JABATAN UTAMA
    (Definitif, atau Level BRM tertinggi). Data lama: objek pertama dipertahankan + laporan untuk Admin SDM (dikerjakan backend).
    - Kontrak: `placement_object_ids[]` -> `placement_object_id` (payload, "" = tanpa objek); `placement_objects[]` -> `placement_object | null`;
      `placement_object_names[]` -> `placement_object_name | null`; `AssignmentResource.is_primary` baru.
    - `isPrimaryAssignment()` di `jabatan-karyawan/domain/assignment-rules.ts`; `keepObjectIfAvailable()` menggantikan `keepObjectsAvailableIn()`;
      `PlacementFields` memakai satu pilihan objek + prop `isPrimary` (hanya mengubah catatan); mutasi `willBePrimary()`.
    - Mock: `STORE_VERSION` = 42, data awal satu objek per penugasan, `is_primary` dihitung dari `findActivePlacements`.
    - Prompt/kontrak untuk tim backend (Bagian A objek tunggal + Bagian B RBAC sub unit): `docs/prompt-backend-rbac-objek-tunggal.md`.
      Sampai backend menyesuaikan, tampilan objek di mode backend asli (AUTH_MOCK=false) akan kosong/berbeda.
73. **RBAC front end: Admin SDM vs Admin Sub Unit** (17 November 2026). Backend dikerjakan tim backend sesuai
    `docs/prompt-backend-rbac-objek-tunggal.md` (Bagian B); front end hanya menyembunyikan / mengunci, penolakan sebenarnya di server.
    - `auth/domain/abilities.ts`: `USER_ROLE`, `ABILITY` (nama = string dari backend), `ALL_ABILITIES`. `AuthUser` + `role`, `subUnit`,
      `abilities`; `can()`, `canAny()`, `lockedSubUnitId()`; `useAuth().can`. Masa peralihan: respons tanpa `abilities` = Admin SDM (semua).
    - `config/access.ts`: alamat halaman -> ability (aturan pertama yang cocok). Dipakai sidebar (`visibleNavigation`) dan
      `components/layout/AccessGuard.tsx` ("Tidak punya akses" di dalam DashboardShell).
    - Admin Sub Unit: Dasbor, Analitik, Data Karyawan (lihat + ubah data diri), Jadwal Kerja, Regu Kerja, Unggah Absensi, Struktur Organisasi.
      Data penting karyawan (`IMPORTANT_EMPLOYEE_FIELDS`: NIK, No. Reg, status, tanggal masuk) terkunci & TIDAK dikirim; rekening &
      cost center tanpa tombol ubah; Tambah/Hapus karyawan & link ke mutasi disembunyikan; sub unit regu terkunci ke sub unitnya.
    - Absensi & lembur tanpa riwayat: "Jejak Perubahan" diganti "Perubahan Terakhir" per tanggal; lembur + kolom "Terakhir Diubah"
      (`updated_by` nama + `updated_at`).
    - Halaman baru (khusus Admin SDM, menu "Pengaturan Sistem"): `features/akun` Manajemen Akun (`/dashboard/akun`, CRUD, `/api/users`)
      dan `features/log-audit` Log Audit (`/dashboard/log-audit`, rentang tanggal, `/api/audit-logs`).
    - Mock: akun `admin.gunungmas@agrowisata.test` (Admin Sub Unit Gunung Mas); daftar akun mock bisa diubah lewat Manajemen Akun
      (akun nonaktif tidak bisa login); `mock-scope.ts` menyaring daftar Karyawan, Jabatan Karyawan, Regu per sub unit; log audit mock
      mencatat perubahan akun. `RowActions`/`actionsColumn` kini `onDelete` opsional; `TextField` mendukung `type="password"`.
74. **Integrasi backend RBAC + objek tunggal** (17 November 2026). Backend tim backend selesai; front end disesuaikan dengan kontrak
    yang benar-benar dikirim Laravel (beberapa berbeda dari prompt awal):
    - Login / `me`: `id` user kini UUID (string), `nik` boleh null, `role` / `sub_unit` / `abilities` wajib. Cadangan masa peralihan
      (tanpa `abilities` = Admin SDM) DIHAPUS: tanpa `abilities` = tidak boleh apa pun.
    - Akun (`/users`): resource `{ employee: {id, name, registration_number} | null, nik | null, sub_unit {id, name, afdeling_code},
      is_active, deactivated_at, ... }`; payload TANPA `nik` (disalin server dari karyawan) dan TANPA `is_active`. Aktif / nonaktif lewat
      `POST /users/{id}/activate|deactivate` (`akunModule.repository.setActive`, route handler baru). Form: NIK hanya dibaca, saklar
      aktif hanya saat edit (dikirim setelah data akun tersimpan). Akun sendiri & Admin SDM aktif terakhir tidak bisa dinonaktifkan/dihapus.
    - Log audit (`/audit-logs`): BERHALAMAN `{ items, meta }`, saringan `from, to, search, action, entity_type, page, per_page`; pelaku =
      objek `user {id, name, role, sub_unit_name}`; `entity_type` = kode + `entity_type_label`. Halaman memakai tabel biasa + halaman
      server (bukan DataTable). Pilihan saringan di `log-audit/domain/audit-log-rules.ts` (sama dengan enum backend).
    - Absensi & lembur: `updated_by` = objek `LastEditor {id, name, role, sub_unit_name} | null` (`describeEditor()`); `reason` DIHAPUS
      dari koreksi absensi dan tambah/ubah/hapus lembur (hapus lembur = konfirmasi saja). Detail absensi: `is_accessible` per tanggal
      (Admin Sub Unit: tanggal saat karyawan bertugas di sub unit lain dikosongkan, tampil garis putus-putus, tidak bisa dikoreksi).
      Periode terkunci = 422 (bukan 423) di isian `period`, ditampilkan di kotak merah dialog.
    - Unggah absensi: baris karyawan sub unit lain (`outside_sub_unit`, satu-satunya error) ditandai "Dilewati" dan TIDAK menghalangi
      simpan (`blockingRowCount`, `isSkippedOutsideRow`).
    - Hak akses yang disamakan dengan route backend: kartu biaya (Rp) Unggah Absensi hanya untuk `upah.kelola` (Daftar Upah tidak
      diambil untuk Admin Sub Unit); ubah cost center karyawan butuh `upah.kelola`, ubah rekening butuh `karyawan.ubah-data-penting`.
75. **Tampilan halaman detail mengikuti mockup figcraft** (18 November 2026). Acuan: frame "Data Karyawan – Detail (Biodata)" di
    `design/hr-web-admin.figcraft` (page 02 · Kepegawaian). Komponen bersama baru `components/shared/InfoPanel.tsx`: `InfoPanel`
    (kotak bergaris, judul ber-ikon opsional), `InfoRow` (label kiri, isi kanan, dipisah garis; isi kosong = "-"), `InfoList`,
    `InfoColumns` (dua kolom), `InfoNote`, `InfoChip`.
    - Tab Biodata: empat kotak (Data Pribadi, Data Kepegawaian, Keuangan & Penempatan, Kontak & Alamat); No. KTP & rekening
      dikelompokkan per 4 angka, chip usia / masa kerja / jumlah batih, telepon / WhatsApp / email bisa diklik.
      `DetailList` / `DetailItem` di `karyawan/presentation/detail/DetailParts.tsx` dihapus (tidak dipakai lagi).
    - Ikut memakai InfoPanel: kartu Data Usulan & Dokumen Dasar (Detail Mutasi), info regu (Detail Regu Kerja, dua kolom), info
      karyawan di Rincian Upah (Daftar Upah), dan Sheet Detail Pegawai (Struktur Organisasi).
76. **Fitur penunjang aplikasi mobile Tahap 1 & 2** (18–20 November 2026). Branch `feat/mobile-support` (web, api, mobile).
    Laporan lengkap: `docs/laporan-mobile-support.md`; kontrak backend: `../api/docs/laporan-mobile-support.md`.
    - Menu baru: Akun & Perangkat, Lokasi Absen (Pengaturan Jadwal), Absensi Mobile (Absen Bertanda, Mood & Curhat, Verifikasi
      Pengajuan), Layanan Mandiri (Jenis Izin & Cuti, Rekap Izin & Cuti, Aturan Pengajuan, Slip Upah di Aplikasi), bagian
      dasbor Absensi Mobile & Kesejahteraan, kolom/tab Akun Mobile di Data Karyawan, lokasi absen di Regu Kerja.
    - Keputusan: satu akun users per karyawan (tanpa role = mobile saja); Casual TIDAK punya saldo cuti (hanya akumulasi);
      Admin Sub Unit hanya lihat/reset/lepas HP untuk sub unitnya dan bukan akun berperan web.
    - Peta: ArcGIS SDK (`@arcgis/core` 5.1.27) di `components/shared/map`; API key opsional `NEXT_PUBLIC_ARCGIS_API_KEY`.
    - Komponen bersama baru: PageControls, FilterChip, types/api/paged.ts (`toItems` menerima array atau `{items, meta}`).
    - Typecheck saat memori PC sempit: `node --max-old-space-size=4096 --no-opt node_modules/typescript/bin/tsc --noEmit -p .`.
77. **Desain v2 — Tahap A: menu sidebar & label peran** (23 November 2026). Acuan: `design/prompt-update-web-desain-v2.md`
    (ringkasan `design/hr-web-admin.figcraft.v2.figcraft`). Pekerjaan desain v2 dikerjakan per bagian A–L dengan action plan.
    - `config/navigation.ts` disusun ulang: grup Menu Utama, Approval, Kepegawaian, Shift & Jadwal, Absensi Mobile, Kehadiran,
      Rekap, Upah, Organisasi & Jabatan, Pengaturan Sistem. Ganti nama: Verifikasi Pengajuan → Approval Izin/Cuti, Absen Bertanda →
      Rekap Daftar Hadir, Layanan Mandiri → Pengaturan Pengajuan, Manajemen Akun → Manajemen Role (judul halaman ikut). Lokasi
      Absen jadi menu sendiri; Akun & Perangkat pindah ke Absensi Mobile; Unggah Absensi di dropdown Unggah File. URL tidak berubah.
    - Menu Mood & Curhat dan Slip Upah di Aplikasi dibuang dari sidebar. Halamannya MASIH ADA sampai tab penggantinya dibuat
      (bagian E dan J); setelah itu `/absensi-mobile/mood` → `bertanda?tab=mood`, `/upah/slip-mobile` → `daftar-upah?tab=slip`.
    - Field `tag?: "Baru" | "Tahap 2"` di NavItem/NavSubItem (`MenuTag` di `NavGroupMenu.tsx`). Angka antrean absen bertanda
      bulan ini di menu Rekap Daftar Hadir (`useUnreviewedFlaggedCount`, `features/absen-bertanda/ui.ts`).
    - Peran "Admin SDM" tampil sebagai **Superadmin** lewat `roleLabel()` (`features/auth/domain/abilities.ts`); nilai `role` dari
      API tetap. Footer sidebar: "Superadmin · Semua subunit" / "Admin Sub Unit · {sub unit}". Teks UI & data mock ikut diganti;
      status `pending_hr` berlabel "Menunggu Verifikasi".
    - Draf kontrak backend desain v2: `docs/prompt-backend-desain-v2.md` (dilengkapi setiap bagian selesai).
    - Keputusan pemilik: rute usulan desain disetujui; hanya Superadmin yang boleh menyesuaikan jam lembur.
    - Breadcrumb kini memuat judul grup (desain v2), mis. `Dasbor › Rekap › Rekap Daftar Hadir`; grup "Menu Utama" dilewati
      (`groupLabel` di `MenuLink`, `lib/active-menu.ts`). Tag "Baru" oranye, "Tahap 2" kuning; angka menu bulatan oranye.
      Diuji dengan agent-browser (Superadmin): menu, tag, angka antrean, breadcrumb, judul halaman, label peran.
78. **Desain v2 — Tahap B: komponen bersama** (23 November 2026). Belum dipakai halaman; dipakai mulai tahap C.
    - Tabel geser: `meta.sticky` (`{ left: "left-0" | "left-10", edge }`) dan `meta.minWidth` di DataTable; `stickyLabel` di
      TableConfig; keterangan "Geser ke samping untuk melihat N kolom" (`data-table/ScrollHint.tsx`, tampil hanya bila tabel
      melebar). Tabel biasa (dihalamankan server): `stickyHeadClass` / `stickyCellClass` (`data-table/sticky.ts`).
    - Kolom identitas seragam: `employeeColumns({ getEmployee, nameHref, sticky })` (9 kolom) + `EmployeeNameCell`
      (`data-table/employeeColumns.tsx`); tipe `EmployeeIdentity` (`types/api/employee-identity.ts`, = Bagian A prompt backend).
    - `SummaryCard` + `SummaryCardGrid` + `ProportionBar` (kartu KPI v2: nilai+satuan, keterangan, bilah, 3–4 rincian).
    - `DateRangeFilter` (Periode awal–akhir + saringan lain + "Bulan Ini") dan `lib/date-range-rules.ts`
      (`currentMonthRange`, `normalizeDateRange`, `toDateRangeParams` → `date_from`/`date_to`, `dateRangeLabel`); `MonthPicker`.
    - Peta: `map/MapPreview.tsx` (tombol Perbesar Peta), `map/MapDialog.tsx` (pop up 960 px: keterangan, informasi, Buka di
      Google Maps), `map/MapPickerDialog.tsx` (Atur Titik Lokasi: tempel koordinat, klik/geser pin, Lat/Long/Radius, Lokasi
      Saya; TANPA cari alamat — keputusan pemilik), `map/useDeviceLocation.ts`. Diimpor lewat path file (bukan `map/index`)
      supaya tidak berputar. `LocationMap.tsx` tidak diubah. Aturan koordinat pindah ke `lib/coordinates.ts`.
    - Aksi massal: `BulkConfirmDialog` (kotak angka, rincian, dampak, peringatan, centang wajib, catatan), `BulkActionBar`
      (bilah hijau tua "N dipilih"), `lib/bulk-result.ts` (`showBulkResult`: sukses / sebagian gagal / semua gagal).
    - JANGAN jalankan `npx prettier` di proyek ini: tidak ada config prettier, hasilnya memformat ulang ke 80 kolom.
79. **Desain v2 — Tahap C: Akun & Perangkat** (23 November 2026). Diuji agent-browser (Superadmin & Admin Sub Unit) dengan
    backend Laravel tersambung (`AUTH_MOCK=false`).
    - Daftar: chip saringan cepat, kolom Kemampuan, `QUICK_FILTERS`/`matchesQuickFilter`/`capabilityBadges` dihapus. Tabel 11 kolom
      (Karyawan tetap saat digeser, Email + username, Objek Penempatan) memakai `employeeColumns({ only })`. Tombol "Ekspor"
      (`GET /api/mobile-accounts/export`, mock 501). Empat kartu `MobileAccountSummaryCards`.
    - Detail: kartu Kemampuan & Ringkasan Absen Bulan Ini dihapus; Pengenal Login + Perangkat Terikat berdampingan, riwayat di bawah.
    - `MobileAccountRow.employee` = `EmployeeIdentity`. Penyesuai `lib/employee-identity.ts` (`toEmployeeIdentity`) menerima bentuk
      lama backend (`sub_unit_name`) di repository; hapus setelah backend mengikuti Bagian A. Mock: `mock/employee-identity-mock.ts`
      (`toEmployeeIdentity`, `workGroupOf`), dipakai juga tahap berikutnya.
    - `MobileAccountSummary`: field v2 (`active_by_status`, `inactive_accounts`, `casual`, `devices`, `needs_help`) opsional;
      selama backend belum mengirim, kartu menampilkan "-" / "belum tersedia dari server", bukan 0.
    - Keputusan pemilik: baris "Minta Reset Kata Sandi" dibuang; `min_app_version` = pengaturan backend (mock 1.0.3).
80. **Desain v2 — Tahap D: Lokasi Absen** (23 November 2026). Diuji agent-browser (Superadmin, backend Laravel tersambung).
    - Daftar: 4 kartu `LocationSummaryCards`; kartu `LocationMapCard` di atas tabel (ikut saringan tabel lewat
      `TableConfig.onFilteredRowsChange`, tombol Layar Penuh); tabel 9 kolom (Absen Bulan Ini, Di Luar Area, "Perlu ditinjau");
      aksi: tombol Lihat di Peta + menu Edit / Lihat di Peta / Nonaktifkan-Aktifkan / Hapus. Hapus ditolak 422 -> dialog
      Nonaktifkan ditawarkan. Pop up `LocationMapDialog` (lokasi + lokasi lain ≤ 3 km + pin `recent_events`).
    - Form: satu kartu selebar halaman (kolom "Cara kerja" & "Urutan kerja" dihapus); tombol Perbesar Peta -> `MapPickerDialog`;
      tempel koordinat & Lokasi Saya memakai `lib/coordinates.ts` + `useDeviceLocation`.
    - Domain: field v2 opsional di `AttendanceLocationResource` / `AttendanceLocationSummary`, `LocationReviewReason`,
      `REVIEW_REASON_LABEL`, `payloadFromLocation`. Helper peta `presentation/location-map-items.ts`.
    - Backend Laravel BELUM punya `GET /attendance-locations/{id}` (405) -> halaman Edit Lokasi juga gagal sebelumnya. Repository
      memakai cadangan (cari di daftar) sampai backend menambahkannya (prompt backend Bagian G).
    - Keputusan pemilik: ambang perlu ditinjau = pengaturan backend (2% luar area, 30 hari, tanpa regu, akurasi > 50 m);
      pin contoh absen tetap dibuat (kosong selama backend belum mengirim).
81. **Desain v2 — Tahap E0 & E1: ServerDataTable + tab Daftar Hadir** (23 November 2026). Diuji agent-browser dengan backend
    Laravel (backend sudah membuat /attendance-records & /summary).
    - `ServerDataTable` (`data-table/ServerDataTable.tsx`): tampilan sama dengan DataTable, data satu halaman; `DataTableProvider`
      punya mode `server` (`ServerTableQuery` { page, per_page, sort, filters per id kolom } lewat `onQueryChange`, `rowCount`).
      Pilihan saringan di mode server harus daftar tetap (bukan fungsi dari isi halaman). `lib/query-string.ts` (`withListQuery`,
      daftar sebagai `key[]=`).
    - Fitur baru `features/rekap-hadir`: domain `AttendanceRecord` / `Summary`, aturan & label, repository (menormalkan clock tanpa jam
      -> null), presentation: `RekapHadirPage` (tab Daftar Hadir | Mood & Curhat via ?tab=mood), `DaftarHadirTab` (filter periode +
      subunit + regu), `RecordSummaryCards`, `SubUnitAttendanceCard`, `RankingCards`, `RecordsTableSection` (23 kolom, pilih baris,
      `BulkActionBar` Tandai Sudah Ditinjau / Koreksi Manual -> endpoint flagged lama), `AttendanceDayDialog`, `record-query.ts`.
      Mock: `mock/mobile/attendance-record-mock.ts` (menempel absen bertanda dari flagged-mock lewat `flaggedEventsInRange`).
    - Halaman `/dashboard/absensi-mobile/bertanda` kini RekapHadirPage (dibungkus Suspense). `AbsenBertandaPage.tsx` lama tidak
      dipakai lagi. Tab Mood sementara memakai `MoodPage embedded` (dirapikan di E2).
    - Peran: backend mengganti nilai role "Admin SDM" -> "Superadmin" (23 Nov). `USER_ROLE.adminSdm = "Superadmin"`; pakai
      `isSuperadminRole()` / `roleLabel()` (nilai lama tetap dikenali).
    - Keputusan pemilik: ServerDataTable dipakai; alasan absen manual = teks bebas wajib (+ tombol jawaban cepat).
    - Koordinasi: sesi backend `api-f2` dikabari setiap prompt backend berubah (SendMessage).
82. **Desain v2 — Tahap E2: tab Mood & Curhat** (23 November 2026). Diuji agent-browser dengan backend Laravel.
    - `MoodPage.tsx` dihapus; diganti `mood/presentation/MoodTab.tsx` (dipakai lewat `@/features/mood/ui`): kotak data sensitif,
      `DateRangeFilter` dengan reset "Minggu Ini" (`currentWeekRange`, prop `reset` baru), subunit + regu, `MoodSummaryCards`
      (4 kartu; cadangan dari isian lama bila blok v2 belum ada), Mood per Hari (pakai `by_day` bila ada, Masuk/Pulang dihitung
      di browser), Mood per Regu Kerja, `NotesTableSection` (ServerDataTable 15 kolom; baris anonim hanya subunit), `NoteSheet` lama.
    - `/dashboard/absensi-mobile/mood` -> redirect ke `bertanda?tab=mood`.
    - Domain wellbeing: blok v2 opsional (`mood_coverage`, `mood_distribution`, `follow_up`, `by_day`, `notes.new/read/...`),
      `work_group_id`, `employee` = EmployeeIdentity (repository menormalkan bentuk lama), `sub_unit_name` di item. Repository
      mengirim `date_from/date_to` + `from/to`.
    - Saringan curhat dikirim sebagai daftar (`status[]`, `mood[]`, `tag[]`, `anonymous[]` 1/0); backend menerima sejak commit 6eea8e7.
83. **Desain v2 — Tahap E3: Tambah Absen Karyawan (absen manual)** (23 November 2026). Diuji agent-browser dengan backend
    (context & group-preview); simpan & batalkan TIDAK dijalankan ke backend supaya data tidak bertambah.
    - Halaman `/dashboard/absensi-mobile/bertanda/tambah` (`manual/TambahAbsenPage.tsx`, tab ?mode=regu): `PerKaryawanForm`
      (karyawan dari anggota regu, panel jabatan/subunit/regu/atasan dari `/context`, jadwal, Jenis Absen, jam + keterangan,
      lokasi kerja / dinas luar, alasan, lampiran ≤ 2 MB, catatan; samping: Ringkasan, Absen di Tanggal Ini, Aturan) dan
      `PerReguForm` (regu, tanggal, lokasi, alasan, "Isi semua yang dicentang", tabel anggota dari `/group-preview`, anggota yang
      dilewati tidak bisa dicentang, jam dari aplikasi dikunci). Keduanya lewat `BulkConfirmDialog` lalu toast.
    - Alasan = teks bebas wajib 5–500 + tombol jawaban cepat (`ReasonField`, `QUICK_REASONS`). `ManualFormParts.tsx`:
      ReasonField, RadioRow, TimeField (keterangan terlambat/pulang cepat dari `clockNote`).
    - `ManualAttendanceSheet` (detail + dialog Batalkan dengan alasan wajib) dibuka dari menu "Detail Absen Manual" di baris
      bertanda Manual. Tombol "Tambah Absen Karyawan" di header Rekap Daftar Hadir (ability `absen-manual.kelola`).
    - Domain/data: `manual-attendance.ts`, `manual-attendance-rules.ts`, repository (`rekapHadirModule.manualRepository`, simpan
      multipart `entries[i][...]`). Route handler `/api/manual-attendances` (+ context, group-preview, [id], [id]/cancel,
      [id]/attachment). Mock `mock/mobile/manual-attendance-mock.ts`; baris manual ikut tampil di attendance-record-mock.
    - Ability baru di front end: `attendanceRecapView`, `manualAttendanceManage`, `overtimeApproval`, `overtimeAdjust`,
      `overtimeRecap`. Akses `/bertanda` kini `rekap-hadir.lihat`; `/bertanda/tambah` butuh `absen-manual.kelola`.
    - Breadcrumb: `SPECIAL_SUB_PAGES` di `lib/active-menu.ts` untuk "Tambah Absen Karyawan". Aturan file `MANUAL_PROOF_RULE`.
84. **Desain v2 — Tahap E4: Detail Absensi Karyawan** (24 November 2026). Diuji agent-browser dengan backend Laravel
    (kalender, daftar, pop up detail, Koreksi Manual terisi otomatis).
    - Rute `/dashboard/absensi-mobile/bertanda/[employeeId]?date_from=&date_to=` (rentang dibawa dari Rekap Daftar Hadir).
      Breadcrumb "Detail Absensi Karyawan" lewat `SPECIAL_DETAIL_PAGES` di `lib/active-menu.ts`.
    - Domain `rekap-hadir/domain/employee-attendance.ts` (+ repository); `rekapHadirModule.employeeRepository`
      (`calendar`, `records`, `day` → null bila 404). Route handler `api/employees/[id]/attendance-calendar`,
      `attendance-records`, `attendance-records/[date]`; mock `mock/mobile/employee-attendance-mock.ts`.
    - `presentation/employee/EmployeeAttendanceHistory` (kalender + daftar + pop up) DIPAKAI ULANG untuk tab Histori Absensi
      di Data Karyawan (tahap K); halaman memberi `header` (judul + EmployeeProfileCard).
    - `AttendanceDayDialog` kini menerima `target {employee, date, record?, code?}` dan memuat detail per tanggal (perangkat,
      integritas, jeda server, durasi, mood). Tombol Koreksi Manual → `manualCorrectionHref()` (`manual/manual-links.ts`):
      form Per Karyawan terisi `employee_id` & `date`, `back` = alamat asal.
    - `DateRangeFilter` punya prop `embedded` (tanpa kartu). Tombol Ekspor di layar ini belum ada (endpoint diusulkan ke backend).
85. **Desain v2 — Tahap F: Approval Izin/Cuti** (24 November 2026). Diuji agent-browser dengan backend (daftar, kartu Alur,
    detail cuti). Approval massal belum diuji di backend (tidak ada data Menunggu Verifikasi).
    - Keputusan pemilik: tabel server (`ServerDataTable`, 18 kolom), tampilan awal semua status diurutkan permohonan terbaru
      (`-submitted_at`), angka hari di dialog massal = `duration.days` backend (hari kerja menurut jadwal).
    - Halaman `VerifikasiPengajuanPage` ditulis ulang: DateRangeFilter + subunit + regu, `ApprovalFlowCard` (klik tahap =
      saring status; menggantikan saringan kolom Status), `RequestsTableSection` (+ BulkConfirmDialog "Setujui N pengajuan",
      centang lampiran wajib bila ada lampiran, toast sebagian gagal), tombol Ekspor. Query: `presentation/request-query.ts`.
    - Detail: kartu Akumulasi dibuang, alasan di kotak abu-abu, dinas luar memakai `MapPreview` (Perbesar Peta). Breadcrumb
      "Detail Pengajuan" (`SPECIAL_DETAIL_PAGES`).
    - Kontrak: "Tambahan B" di prompt backend (submitted_at, duration, saringan banyak nilai, sort, flow tambahan, export).
    - E4 susulan: tombol Ekspor Daftar Kehadiran (`api/employees/[id]/attendance-records/export`) + kartu Lembur dari
      `summary.overtime_minutes` (kartu Tidak Hadir bila belum dikirim).
86. **Desain v2 — Tahap G: Approval Lembur (halaman baru)** (24 November 2026). Diuji agent-browser dengan backend (daftar,
    kartu, 4 kartu peringkat, detail). Sesuaikan / Setujui / Tolak belum diuji di backend (tidak ada data Menunggu Verifikasi).
    - Rute `/dashboard/absensi-mobile/lembur` (+ `/[id]`), menu Approval › Approval Lembur (Tahap 2), hak `lembur.approval`;
      tombol Sesuaikan hanya bila `lembur.sesuaikan`. Breadcrumb "Detail Lembur".
    - Fitur baru `src/features/approval-lembur/` (domain/data/presentation + factory). Biaya TIDAK dihitung di FE: form Sesuaikan
      memanggil `POST /overtime-requests/{id}/calculate` (jeda 350 ms) — pengali/pembulatan dari Pengaturan Lembur.
    - Presentation: `ApprovalLemburPage`, `OvertimeFlowCard` (+ lencana Disesuaikan admin dari `summary.adjusted`),
      `CostBreakdownCards`, `OvertimeTableSection` (26 kolom, ServerDataTable, bilah massal "N lembur · jam · biaya" Tolak/Setujui),
      `AdjustOvertimeDialog` (2 langkah: form → "Penyesuaian lembur sudah sesuai?"), `DecisionDialogs` (Setujui 1/N, Tolak 1/N),
      `OvertimeDetailPage`, `CalculationBreakdown`.
    - Keputusan pemilik: alasan penyesuaian = pilihan cepat + "Lainnya" (teks bebas, yang dikirim teksnya); tolak massal lewat
      endpoint `reject-bulk`; tampilan awal semua status, terbaru dulu. Kontrak "Tambahan C" (backend a7e7efc).
    - Bersama: `components/shared/ApprovalTimeline.tsx` (dipindah dari detail pengajuan), `BulkActionBar` prop `summary`.
    - Perbaikan: kolom saringan di tabel server (E1, F, G) tidak bisa diurutkan lagi (server hanya mengurutkan kolom tertentu).
87. **Desain v2 — Tahap I: Rekap Lembur (halaman baru)** (24 November 2026). Diuji agent-browser dengan backend (kartu,
    biaya per subunit/minggu, tabel + Total periode, Rincian Karyawan, dialog ekspor; ekspor rekap 200). Unduh PDF tampak
    gagal (204 kosong) karena Internet Download Manager di mesin pemilik mengambil alih unduhan PDF; bukan bug. Pesan galat
    `apiDownload` untuk file kosong kini menyebut kemungkinan ini.
    - Rute `/dashboard/upah/rekap-lembur` (+ `/[employeeId]?date_from=&date_to=`), menu Rekap › Rekap Lembur (Tahap 2), hak
      `lembur.rekap` (aturan akses sebelum `/dashboard/upah`). Breadcrumb "Rincian Karyawan".
    - Fitur baru `src/features/rekap-lembur/`. Keputusan pemilik: pembanding = tanggal sama bulan lalu; tombol Unduh PDF &
      Ekspor Excel membuka Dialog Ekspor dengan format terpilih; urutan bawaan Total Biaya tertinggi. Kontrak "Tambahan D"
      (backend 6c57f44).
    - Pilihan "Urut:" di atas tabel + klik judul kolom: yang terakhir diubah yang berlaku (`RecapTableSection`).
    - Bersama: `TableConfig.footerRow` (baris total di DataTable/ServerDataTable), `components/shared/RankingBarCard.tsx`
      (dipakai Approval Lembur & Rekap Lembur).
    - Catatan: `.next/dev/types/*.d.ts` kadang terpotong saat dev server & `next typegen` menulis bersamaan → `tsc` menampilkan
      galat sintaks di folder itu saja; bukan galat kode.
88. **Desain v2 — Tahap J: Unggah File & Daftar Upah** (24 November 2026). Diuji agent-browser dengan backend.
    - J1: `UnggahAbsensiPage` punya `mode` (`attendance` = hanya Daftar Hadir, tanpa tab kecil; `overtime` = Lembur Reguler &
      Lembur DW). Halaman baru `/dashboard/upah/lembur` (menu Kehadiran › Unggah File › Unggah Lembur, hak `absensi.kelola`
      seperti Unggah Absensi). Tombol "Rekap Daftar Hadir (N)" di kanan atas kedua halaman. Tautan Kesiapan Daftar Upah ikut
      diarahkan ke rute baru. Endpoint tidak berubah.
    - J2: Daftar Upah bertab `DaftarUpahTabs` (tautan; `?tab=slip`), dipasang lewat slot `tabs` di `DaftarUpahPage` &
      `SlipMobilePage`. `/dashboard/upah/slip-mobile` dialihkan ke `?tab=slip`. Tab Slip: tabel 18 kolom (identitas bentuk A),
      saringan "Semua status slip", aksi Lihat Slip (Sheet + Unduh PDF) & lonceng kirim ulang per karyawan (`employee_ids`).
      Tabel belum terlihat di data dev (tidak ada periode dikunci).
    - J3: Detail Upah Karyawan `/dashboard/upah/daftar-upah/[employeeId]` (klik nama di tabel Daftar Upah; Rincian Upah periode
      tetap lewat menu aksi). `presentation/employee/PayrollHistorySections` (tren + daftar per periode + pop up Rincian Upah)
      DIPAKAI ULANG untuk tab Histori Upah (tahap K). Grafik tren = batang sederhana (bukan SeriesChart: perlu gaya per batang).
      `daftarUpahModule.historyRepository`; route `api/employees/[id]/payroll-history(/trend|/[period]|/export)` tanpa mock (501).
    - Kontrak: Tambahan F2 & I2 (backend 2834713).
    - Unduhan PDF di mesin pemilik diambil alih Internet Download Manager (respons 204 kosong di browser); pesan galat
      `apiDownload` menyebutkannya.
89. **Desain v2 — Tahap K: tab baru di detail Data Karyawan** (24 November 2026). Diuji agent-browser dengan backend.
    - Urutan & nama tab: Biodata, **Status Kerja**, **Pendidikan**, Data Batih, Histori Jabatan, **Histori Absensi** (hak
      `rekap-hadir.lihat`), **Histori Upah** (hak `upah.kelola`), Rekening & Cost Center, Akun Mobile.
    - Histori Absensi = `EmployeeAttendanceHistory` (pintu `@/features/rekap-hadir/ui`) + tombol "Lihat di Rekap Daftar Hadir"
      (prop `recordsAction`). Karyawan tanpa fitur absen (`has_attendance_feature=false`): kalender menjelaskan, Daftar Kehadiran
      tidak ditampilkan.
    - Histori Upah = `PayrollHistorySections` (pintu `@/features/daftar-upah/ui`). Isi tab dimuat saat dibuka.
90. **Desain v2 — Tahap L: Regu Kerja & grid jadwal** (25 November 2026). Diuji agent-browser dengan backend. Ini tahap
    terakhir desain v2 (A–L selesai).
    - Tabel daftar Regu Kerja 11 kolom (desain "Regu Kerja – Tabel Lengkap"): No* | Nama Regu* | Ketua Regu (+ NIK dari daftar
      anggota) | Subunit | Objek Penempatan | Pola Kerja | Rotasi | Lokasi Absen ("N lokasi" / "Belum Diatur") | Anggota | Slot |
      Aksi (* tetap saat digeser).
    - Detail regu, tabel Anggota: Karyawan (avatar + NIK) | Status Kepegawaian (`members[].employee.employment_status`, backend
      Bagian L) | Shift Hari Ini (dihitung FE dengan `shiftOnDate` dari pola & rotasi: kode berwarna, nama, jam · durasi; "L"
      = libur sesuai pola; "–" + belum bergabung / keanggotaan selesai) | Status | Aksi. Kolom Slot Awal, Bergabung, Sampai dihapus.
    - `ScheduleGrid` (Jadwal Kerja & pratinjau rotasi): sel hanya inisial shift (B.5); kode slot pindah ke tooltip sel.
91. **QA menyeluruh setelah desain v2** (25 November 2026). Semua halaman dashboard (62 statis + detail dengan id nyata) dibuka
    agent-browser dengan backend; dicatat galat JS, panggilan API gagal, dan pesan galat di layar. Interaksi utama v2 dicoba
    (pop up, saringan kolom, kartu tahap, ekspor, tab). Bug yang diperbaiki:
    - Lokasi Absen crash: `area.avg_accuracy_m/avg_distance_m` null -> pemformat angka tahan null; pola sama diterapkan ke kartu
      ringkasan lain (Akun & Perangkat, Mood, Rekap Daftar Hadir, Approval, Rekap Lembur, Regu, Dasbor mobile).
    - Peta (`LocationMap`): banyak titik kini diberi ruang tepi (tidak terpotong); satu lingkaran dimuat utuh (radius 2 km
      sebelumnya tidak terlihat karena zoom tetap 16). Zoom tetap hanya untuk satu pin tanpa lingkaran.
    - Kartu "Absen di Dalam Area": pembagi = absen yang dicek area (inside + outside), "-" bila 0.
    - Pesan tabel kosong ditempel ke area tabel yang terlihat (dulu terpotong di tabel lebar) — `DataTableContent`.
    - Akun Aktif: rincian = `active_by_status` (akun terikat HP) + Belum Login + Menunggu HP Baru (cocok dengan total);
      `label: null` = "Belum diisi" (penjelasan backend api-22, c55789d).
    - Nilai persen "0%" untuk pembagi 0 diganti "-" (Mood, Kehadiran, Ketepatan Waktu).
    - Kartu peringkat Rekap Daftar Hadir: nama tidak terlipat lagi (keterangan kanan dibatasi lebarnya).
    - Rekap Daftar Hadir: tombol **Ekspor** ditambahkan (endpoint & repository sudah ada sejak E1 tetapi belum dipakai).
    - Catatan: isian jam menampilkan `--:--:--` juga di form Shift lama (bukan kode baru) -> perilaku Chrome headless lokal id.
92. **Isian jam "HH:MM"** (2026-11-26). Backend memvalidasi jam dengan `date_format:H:i` / regex `HH:MM`, sedangkan
    sebagian browser mengirim `HH:MM:SS` -> simpan ditolak. Perbaikan: `lib/time.ts` `toHourMinute()` dan komponen bersama
    `components/shared/TimeInput.tsx` (nilai masuk/keluar selalu "HH:MM"). Semua isian jam memakainya: `TextField type="time"`
    (Shift, Pengaturan Lembur, Entri Lembur), `TimeField` (Koreksi Manual per karyawan), Koreksi Manual per regu (4 isian),
    Sesuaikan Lembur. Pengaman kedua di lapisan data/isian awal: manual-attendance repository, overtime-request
    calculate/approve, shift-form-values, pengaturan-lembur-form-values. **Jangan pakai `<Input type="time">` langsung.**
    Lanjutan (permintaan owner): `TimeInput` kini komponen sendiri, BUKAN `<input type="time">` bawaan browser (yang bisa
    menampilkan detik / AM-PM tergantung locale). Tanpa library luar: InputGroup + Popover @mestakara/ui. Ketik bebas
    ("730", "7", "0730", "7.30" -> 07:30; huruf dibuang; ketikan tidak sah dikembalikan saat blur) atau klik ikon jam ->
    dua kolom Jam (00–23) | Menit (00–59, `minuteStep` opsional). Hanya jam & menit, 24 jam. Parser: `parseTypedTime()` di lib/time.ts.
93. **Alamat halaman = nama fitur + badge sidebar** (2026-11-26, keputusan owner). Alamat lama DIHAPUS (404, tanpa redirect):
    absensi-mobile/bertanda -> `rekap-daftar-hadir` (+ `/[employeeId]`, `/tambah`); absensi-mobile/pengajuan -> `approval-izin-cuti`;
    absensi-mobile/lembur -> `approval-lembur`; absensi-mobile/mood -> `rekap-daftar-hadir?tab=mood` (halaman alih dihapus);
    akun-mobile -> `akun-perangkat`; jadwal/lokasi-absen -> `lokasi-absen`; upah/absensi -> `unggah-absensi`;
    upah/lembur -> `unggah-lembur`; upah/rekap-lembur -> `rekap-lembur`; upah/slip-mobile -> `upah/daftar-upah?tab=slip`
    (halaman alih dihapus); layanan-mandiri/{jenis-izin-cuti,aturan-pengajuan} -> `pengaturan-pengajuan/...`;
    layanan-mandiri/rekap-izin-cuti -> `rekap-izin-cuti`; akun -> `manajemen-role`. Semua di bawah /dashboard.
    Tidak diubah (sudah cocok / dipakai backend di widget Dasbor): karyawan, penambahan, penonaktifan, mutasi, upah/skema, dst.
    `access.ts` disusun ulang per kelompok menu. Nama folder fitur (src/features/absen-bertanda, akun-mobile, ...) tetap.
    Sidebar: label "Baru"/"Tahap 2" (NavTag/MenuTag) DIHAPUS — badge hanya angka yang perlu ditindaklanjuti:
    Approval Izin/Cuti & Approval Lembur (Menunggu Verifikasi, semua tanggal; list `status[]=pending_hr&per_page=1` ->
    `meta.total`, hook umum `hooks/useMenuCount.ts`, query `PENDING_HR_COUNT_QUERY` di rules masing-masing), Mutasi, Rekap Daftar Hadir.
94. **Kolom nama dibekukan di semua tabel + lebar kolom cari** (2026-11-26). DataTable kini membekukan kolom nama dan
    kolom di depannya (centang, No) OTOMATIS: `TableConfig.freezeColumn` (bawaan kolom pertama ber-id "employee"/"name";
    `false` = mati; diabaikan bila tabel memakai `meta.sticky` lama). Jarak kiri diukur dari lebar judul kolom
    (`useFrozenColumns.ts`, ResizeObserver) — lebar kolom centang/No tidak perlu dikunci. Keterangan ScrollHint dibuat
    otomatis ("Kolom Nama tetap terlihat"). Diatur manual: Jabatan (`title`), Penambahan/Penonaktifan/Mutasi (`employees`).
    Kolom ber-kotak cari tanpa lebar sendiri otomatis `min-w-44` (DataTableContent `widthClass`); NIK & No. Registrasi di
    `employeeColumns` `min-w-44`. Kotak cari NIK/No. Reg dikembalikan di 4 tabel server (Rekap Daftar Hadir, Approval
    Izin/Cuti, Approval Lembur, Rekap Lembur): dikirim sebagai `search` (server sudah mencari nama/NIK/No. Reg) — urutan:
    kotak Karyawan, lalu NIK, lalu No. Reg yang terisi.
    Lanjutan: TABEL BIASA (tanpa DataTable) yang berisi nama karyawan juga dibekukan lewat `useFrozenTable(ids, "employee")`
    (`head()/cell()` props): Penambahan (Step Data Karyawan, Step Tinjau, Detail), Penonaktifan (Step Pilih, Step Tinjau,
    Detail), Mutasi (Step Tinjau, Detail), Anggota Regu, Koreksi Manual per Regu, Rekomendasi Lembur DW, pratinjau impor
    Skema Upah & Absensi (Baris + No. Reg + Nama). Tidak dibekukan (bukan nama karyawan): Log Audit (Pelaku), Riwayat Keluarga.
    Ukur ulang otomatis saat judul kolom baru muncul (tabel yang tampil setelah data dimuat).

### 95. Kolom beku hanya di layar ≥ md (2026-11-26)
- Owner: di ponsel kolom nama yang dibekukan menutupi kolom lain. `sticky.ts`: `sticky` → `md:sticky`, garis tepi → `md:shadow-…`; berlaku untuk semua DataTable, `useFrozenTable`, dan `meta.sticky` lama (gaya `left` tidak berpengaruh selama sel statis).
- `ScheduleGrid` (jadwal): kolom Karyawan juga `md:sticky`.
- `ScrollHint`: kalimat "Kolom … tetap terlihat." disembunyikan di bawah md.
- Diuji agent-browser: 390px → static (rekap-daftar-hadir, karyawan); 1366px → sticky (rekap-daftar-hadir).

### 96. URL API & BFF mengikuti nama fitur (2026-11-26)
- Daftar final dari backend (api-ac, commit 146b3e8, path lama masih alias): self-service-requests -> leave-requests, self-service-settings -> request-settings, employee-activations -> employee-additions, employee-terminations -> employee-deactivations, transfers -> employee-transfers, position-assignments -> employee-positions, users -> admin-accounts. Tetap: leave-recap, overtime-entries, flagged-attendances, dll. Nama izin RBAC tidak berubah.
- FE: folder `src/app/api/<lama>` dipindah ke `<baru>` (BFF lama dihapus, 404), target `forward()`, repository, mock, dan komentar diganti (script scratchpad `api_rename.py`, baris import modul mock `./organization/transfers` dikecualikan).
- Catatan: dev server tidak mendeteksi folder hasil `cp -r` sampai file route di-`touch`.
- Diuji agent-browser: 8 endpoint baru 200, lama 404; halaman Approval Izin/Cuti, Aturan Pengajuan, Penambahan, Penonaktifan, Mutasi, Jabatan Karyawan, Manajemen Role memuat data tanpa galat.
- URL file di respons backend (dokumen penambahan/penonaktifan/mutasi, SK jabatan, lampiran pengajuan) diminta backend diganti ke path baru.
- Langkah 4 backend (b0831bb): path lama dihapus, URL file di respons memakai path baru. Dicek: 9 URL file dari detail penambahan/penonaktifan/mutasi/jabatan semuanya path baru (0 path lama), semua 204 kosong, sama seperti PDF route yang tidak diganti (`overtime-recap/export?format=pdf`) -> diambil alih Internet Download Manager di browser uji, bukan 404. Lampiran leave-requests belum terlihat (2 pengajuan di data dev tanpa lampiran).

### 97. Keterangan rekap hadir, kembali setelah login, Rekap Lembur = Daftar Upah (2026-11-27)
- Rekap Daftar Hadir (Daftar Kehadiran karyawan, `EmployeeRecordsCard.noteOf`): L -> "Libur" (bukan "Libur sesuai jadwal"); K/DW tanpa jam absen (mis. Unggah Absensi Excel, sebelumnya jatuh ke "Tidak hadir") -> "Kerja"; K/DW dengan absen mobile tetap Tepat waktu/Terlambat. Saringan keterangan + "Kerja".
- Sesi habis: `RequireAuth` (token kedaluwarsa, cookie masih ada) kini ke `/login?callbackUrl=<path+query>` (dulu `/login` polos -> Dasbor); `proxy.ts` (cookie hilang) kini ikut menyimpan query. Setelah Keluar -> `/login` polos (`signedOut` di AuthProvider). Diuji agent-browser kedua jalur (cookie palsu `session_token`).
- Rekap Lembur kosong padahal Daftar Upah Oktober ada uang lembur: backend rekap hanya membaca pengajuan disetujui, Daftar Upah membaca `overtime_entries` semua sumber (Oktober = Unggah Lembur Excel), rumus rupiah juga beda. Prompt backend Bagian N. FE siap: `source`/`overtime_type` opsional di rincian karyawan (kolom Disetujui Oleh -> "Unggah Lembur (Excel)" … "Tanpa pengajuan").
- Ditunda (owner konfirmasi dulu): kolom judul tabel di sisi kanan detail pengajuan izin/cuti & lembur.
- Backend 354f232 (api-e5): rekap dari `overtime_entries` semua sumber, rupiah dibagi dari baris Daftar Upah, item + `source`/`overtime_type`, `id` = id entri, `payroll_status` tidak lagi `not_included`. Diuji agent-browser: Oktober total Rp99.213.200 (214 karyawan) = Daftar Upah; rincian ASEP SOPANDI 13 baris Rp954.400, kolom Disetujui Oleh "Rekomendasi sistem (DW)/Unggah Lembur (Excel) · Tanpa pengajuan". Teks disesuaikan: judul rincian "lembur yang dibayar di Daftar Upah", kartu "13 tanpa pengajuan", catatan halaman Rekap Lembur.

### 98. Lapisan memuat di badan tabel (2026-11-27)
- Owner: saat menekan Sebelumnya/Berikutnya (mis. Rekap Lembur) tanda memuat hanya kecil di pojok kanan atas. Baru: `TableBusyOverlay` (data-table) — badan tabel diburamkan (`bg-surface/60 backdrop-blur`), tidak bisa diklik, judul kolom & kotak cari tetap jelas (mulai di bawah `<thead>`), pil "Memuat data..." diletakkan di tengah bagian tabel yang terlihat di layar (ikut scroll).
- Dipasang: `DataTableContent({ loading })` → semua `ServerDataTable` (Rekap Lembur, Rekap Daftar Hadir, Approval Izin/Cuti, Approval Lembur, Catatan Mood; tanda pojok lama dihapus) dan `DataTable` prop `loading` (Data Karyawan, Daftar Upah, Skema Upah saat ganti periode); tabel biasa: Daftar Kehadiran karyawan, Riwayat Upah karyawan, Log Audit (sebelumnya tanpa tanda saat pindah halaman).
- Diuji agent-browser (fetch diperlambat): Data Karyawan ganti periode → badan buram + pil di tengah area terlihat dekat tombol halaman.

### 99. Karyawan dikelola, Unggah Lembur Tetap & PKWT, jenis upah "Bulanan" (2026-11-29)
- Sumber: pesan sesi desain (design-98) atas `design/hr-web-admin.figcraft.v2.figcraft`; kontrak backend `docs/prompt-backend-role-dikelola.md` (dikirim ke api-39; A, B, D, E1 sudah di backend branch `feat/role-dikelola`).
- Keputusan owner: Lembur DW tetap HANYA Casual; akun role wajib punya akun mobile (kata sandi = akun mobile); data Admin Sub Unit di web & mobile = daftar karyawan dikelola; karyawan nonaktif keluar otomatis, mutasi tetap, karyawan baru dicentang manual; Tetap & PKWT = Bulanan, Casual = Harian/Bulanan ("Flat" dihapus), DW = Harian. DITUNDA (owner mencari data): skema upah Tetap & PKWT dan Tetap & PKWT di Daftar Upah.
- Keputusan owner lewat backend: DELETE akun = cabut peran (akun mobile tetap); nonaktif akun role memengaruhi web & mobile; akun Admin Sub Unit lama tidak diisi otomatis (total 0).
- **Manajemen Role** (`features/akun`): Tambah Akun = wizard 2 langkah (`AkunCreatePage`; Superadmin langsung Simpan), field nama/email/NIK/kata sandi abu-abu (`AccountFields`); Edit Akun (`AkunEditPage`) + kartu ringkas daftar dikelola; halaman baru `/dashboard/manajemen-role/[id]/karyawan-dikelola` (`ManagedEmployeesEditPage`); tabel centang `ManagedEmployeesCard`/`ManagedEmployeesTable` (chip Semua/Dipilih/Belum dipilih — isi tampilan dikunci saat chip diklik, Pilih Semua = baris lolos saringan, Kembalikan bawaan); kolom Dikelola + menu kebab `AkunRowActions`; aturan `domain/managed-employee-rules.ts`; BFF `admin-accounts/employee-options` & `admin-accounts/[id]/managed-employees`; mock ditulis ulang. Breadcrumb "Tambah Akun"/"Edit Akun"/"Edit Karyawan Dikelola" (`MENU_ITEM_NAMES` di `lib/active-menu.ts`). `AkunForm.tsx` dihapus.
- **Unggah Lembur**: kategori `permanent_pkwt` (`PERMANENT_PKWT_CATEGORY`, `categoriesForPage`), urutan Tetap & PKWT | Casual | Daily Worker, hanya Lembur Reguler (kartu "Lembur Reguler Karyawan Tetap & PKWT"), tanpa kartu biaya (skema ditunda). `EmployeeCategoryConfig.employmentStatus` → `employmentStatuses[]`. Nama di tabel lembur: "No. Reg · Status".
- **Upah**: `WAGE_TYPE.flat = "Bulanan"`, `normalizeWageType`/`isMonthlyWage` tetap mengenali "Flat Bulanan". Pengaturan Lembur: teks seluruh karyawan + "Rekomendasi Lembur DW (khusus Karyawan Casual)". Ekspor Daftar Upah: checkbox Status Karyawan (Casual, Daily Worker; Tetap & PKWT menyusul), kirim `employment_statuses[]` (+ `employee_category` bila satu status), SPKL DW hanya bila Casual dicentang.
- Diuji agent-browser dengan backend Laravel: daftar akun + kolom Dikelola, validasi karyawan tanpa akun mobile, Edit Akun (Staf SDM sementara jadi Admin Sub Unit lalu dikembalikan ke Superadmin), Edit Karyawan Dikelola (lepas/tambah centang lintas subunit, simpan, ringkasan "383 karyawan · 382 dari Gunung Mas, 1 dari subunit lain"), Unggah Lembur tab Tetap & PKWT, Pengaturan Lembur, dialog Ekspor. BELUM diuji: langkah 2 Tambah Akun sampai simpan (DB dev belum punya akun mobile).

### 100. Konversi Finger Print → Daftar Hadir (2026-11-30)
- Sumber: pesan sesi desain (design-af), desain v2 page "06 · Kehadiran" + generator `09-konversi-finger-print.mjs`. Kontrak dibahas dengan backend api-2e: `docs/prompt-backend-konversi-finger-print.md` (analisis file contoh mesin & VLOOKUP DU Casual oleh backend).
- Keputusan owner: menu tanpa tag "Baru"; mock khusus fitur ini (pembacaan file sungguhan di backend); Admin Sub Unit = karyawan dikelola; scan tunggal = K tanpa tanda; tanpa scan + Jadwal Kerja libur = L (tampil di pratinjau & ditulis saat diterapkan) — semua jadwal tersimpan (termasuk Draf, sama dengan mobile), semua baris jadwal hari itu libur, ringkasan `l_days_from_schedule`, tanpa scan lainnya = kosong; scan 00.00–03.00 ikut hari sebelumnya, pengaturan disimpan sampai diganti user; Unggah Excel & Finger Print saling menggantikan (yang terakhir berlaku; mobile/manual tidak ditimpa); K melebihi batas = peringatan; badge sumber "Finger Print" (◆) di kalender Unggah Absensi; rute berawalan `/kehadiran`; pemetaan ID mesin unik global; pencocokan otomatis = No. Registrasi persis.
- **Fitur** `features/konversi-finger-print/`: domain (`fingerprint-conversion.ts`, `machine-id-mapping.ts`, repository, `fingerprint-rules.ts` = label, langkah, alamat, format jam/periode, logika pemetaan belum disimpan), data (`conversion-api-repository`, `mapping-api-repository`), factory `konversiFingerPrintModule.conversions|mappings`.
- **Halaman** `/dashboard/kehadiran/konversi-finger-print` (`KonversiFingerPrintPage`, tab `?tab=pemetaan`): Riwayat Konversi (`ConversionHistoryTab` KPI + periode + `ConversionHistoryTable`: Lanjutkan/Lihat, kebab Unduh Hasil Excel/Unduh File Asli/Batalkan Penerapan + konfirmasi) dan Pemetaan ID Mesin (`MachineIdMappingTab`: alert "Pemetaan baru tersimpan" dari toast `?baru=&konversi=`, pil Manual/Otomatis/Semua, `MachineIdMappingTable` klik ID = `MappingHistorySheet`, kebab Ubah Karyawan/Abaikan/Lepas atau Pakai Lagi).
- **Wizard** `/dashboard/kehadiran/konversi-finger-print/baru?id=&langkah=` (`ConversionWizardPage` + `WizardSteps`; konversi Diterapkan/Tergantikan = hanya lihat): 1 `UploadStep` (file langsung dibaca saat dipilih, isian dikunci setelah dibaca, Ganti File = `replace_conversion_id`; `PeriodMismatchDialog`, `FileNotRecognizedDialog`; `ConversionRulesCard` dengan toggle persisten; `FileReadResultCard`), 2 `MatchStep` (KPI, pil, `MatchTable`, pilihan belum disimpan + Urungkan + bilah oranye, `PickEmployeeDialog`, `SaveMappingDialog` + centang, toast "Lihat"), 3 `PreviewStep` (KPI, `AttendanceGrid` kolom No/Karyawan sticky + popover jam scan `HoverCard`, Tampilkan jam scan, saringan cari/subunit/tanda, `ScanCalendarSheet`, `ApplyConfirmDialog`), 4 `DoneStep`.
- Lain-lain: `ApiError.body` (JSON mentah, untuk `code`/`file_period`); `AttendanceSource` + `finger_print`; Log Audit entitas `konversi-finger-print`, `pemetaan-id-mesin`, `pengaturan-finger-print`; `config/access.ts` (hak `absensi.kelola`); breadcrumb "Konversi File Baru".
- Mock `src/lib/mock/attendance/` (data contoh desain, state `globalThis`). Pemicu galat unggah: nama file mengandung "salah"/"bukan" → file tidak dikenali; nama bulan lain (mis. "September") → periode berbeda; CSV dibaca baris "Daftar Catatan" & "Periode:". Ekspor Excel mock = 501.
- Lolos `tsc` & `eslint`. Backend api-2e branch `feat/fingerprint-conversion` (7 commit, belum di-push); penyesuaian FE: `errors.conversion` untuk galat status apply/cancel, KPI `needs_action` = jumlah draf, `raw_preview` maks. 20 ID (ditampilkan 5), Pemetaan per_page 100 + tombol halaman, label Log Audit `diterapkan`/`dibatalkan`, riwayat pemetaan `origin` = objek `{id, label}`; backend menjadikan `employee_category` opsional di riwayat.
- Diuji agent-browser dengan backend Laravel (Admin SDM, file CSV sintetis "Daftar Catatan" November 2026, 6 ID): riwayat & KPI, unggah → Hasil Pembacaan File, Cocokkan (Benar, Pilih → saran nama mirip → Abaikan, bilah belum disimpan, Simpan Pemetaan + centang → hasil dimuat ulang), Pratinjau (grid, sel "K?" shift malam tanpa jadwal, kalender jam scan), Terapkan → Selesai, Batalkan Penerapan dari Riwayat (kembali Draf), Pemetaan (riwayat, Lepas Pasangan, Pakai Lagi). Uji lanjutan: pop up Periode di File Berbeda + "Pakai Periode Oktober 2026", File Tidak Dikenali + Unduh Contoh File, unduh hasil Excel & file asli, toggle pengaturan (mati lalu nyala). SEMUA data uji dihapus sesuai permintaan owner (konversi + scan + file unggahan, riwayat pemetaan, baris pengaturan, 9 log audit, token login uji, 2 file unduhan); dicek kembali ke kondisi awal (tabel finger print 0, attendance_days 8.788, audit_logs 10 + 1 login owner). BELUM diuji: Admin Sub Unit (DB dev tanpa akun Admin Sub Unit), mode mock.
- Keputusan lanjutan owner: pengaturan hanya Superadmin (toggle aktif untuk `master.kelola`, mock 403 untuk Admin Sub Unit); file maks. 10 MB; tanggal tanpa scan TIDAK menghapus kode Unggah Excel selain K (urutan: kode Excel ≠ K → L jadwal → kosong). Scan dini hari: TANPA jam batas — scan pulang di tanggal d ikut d-1 bila Jadwal Kerja d-1 shift malam (melewati tengah malam); `carry_over_until` dihapus; mock memakai pola `night_shift` sebagai pengganti jadwal. Aturan rinci backend (ShiftWindow mobile: jadwal d-1 lintas tengah malam, s ≤ planned_end + checkout_window_after, s < planned_start(d) − checkin_window_before) + flag peringatan `night_scan_no_schedule` (sel kuning "K?", saringan, `summary.night_scan_no_schedule`).
- **Tambahan "Semua karyawan" (30 Nov 2026):** Kelompok Daftar Hadir + `all` = Casual & Daily Worker sekaligus (Tetap & PKWT punya file absen sendiri, tidak ikut). `ConversionCategory = ConversionTargetCategory | "all"`, `exportTargetsOf` → hasil Excel DUA file per kategori (`?employee_category=`), komponen `ResultDownloadButtons` (Pratinjau, Selesai, kebab Riwayat). Supersede "mencakup": all menggantikan all/casual/DW; casual hanya casual. Mock: `inGroup`, `covers`, `also_superseded_ids`. Backend api-2e commit 1d1b88a (`superseded_conversions`, `reactivated_conversions` ikut dipakai FE). Diuji agent-browser dengan backend: konversi Casual diterapkan → konversi Semua (2 Casual + 2 DW, 1 Tetap dilewati) diterapkan dan menggantikan Casual → dua unduhan Excel per kategori (200) → KPI riwayat tidak dobel → batalkan Semua (50 tanggal dipulihkan, Casual kembali Diterapkan) → batalkan Casual. Data uji dihapus; dicek kembali ke kondisi awal (pengaturan & log audit milik owner dipertahankan).
- Revisi owner: pil saringan Perlu Tindakan / Cocok / Dilewati / Semua di langkah Cocokkan Karyawan DIHAPUS. Tabel menampilkan semua ID (yang perlu tindakan di atas); saring lewat corong kolom Hasil Pencocokan.
- Revisi owner: pil saringan Manual & Diabaikan / Otomatis / Semua di tab Pemetaan ID Mesin juga dihapus; tabel memuat semua (`filter=all`, 100 per bagian), ringkasan jumlah di atas tabel, saring lewat corong kolom Cara Cocok.
- Tombol unduh (hasil Excel per kategori, contoh file) memakai tanda memuat "Mengunduh..." + spinner; unduhan dari menu ⋮ Riwayat memakai toast memuat (`downloadWithToast`, `SampleDownloadButton`).

### 101. Keterangan jabatan di semua tampilan jabatan (2026-12-01)
- Permintaan owner: dua jabatan "Supervisor" (bidang F&B & Operasional) harus bisa dibedakan, jadi keterangan jabatan (`positions.description`) ikut ditulis di setiap tampilan jabatan.
- Keputusan owner: format satu baris **"Supervisor (F&B)"** (tanpa keterangan tetap "Supervisor"); filter Jabatan di Rekap Hadir/Rekap Lembur/Approval/Pengajuan TETAP per nama (`position_title[]`), kedua Supervisor boleh muncul saat dicari (ada kolom Bidang); Bagan Organisasi: kartu TIDAK diubah, keterangan hanya di panel detail.
- Fungsi format tunggal `formatPositionTitle(title, description)` / `formatOptionalPositionTitle` di `src/lib/position-title.ts`, diekspor ulang `@/features/jabatan` (ada di lib karena `lib/signer-rules.formatSigner` juga memakainya). Helper `assignmentPositionLabel` & `supervisorPositionLabel` di `jabatan-karyawan/presentation/assignment-options.ts` (status + jabatan + keterangan, mis. "Plt Supervisor (F&B)").
- Tipe: `description` di `AssignmentResource.position` & `EmployeePlacement`; `position_description` di `AssignmentSupervisor`, Transfer (from/to/person ref/supervisor change), `SignerResource`, `PlacementPlanResource`, dampak penonaktifan, `EmployeeIdentity`, `PayrollRow`, baris Skema Upah, `AttendanceEmployeeWageInfo`, `DwRecommendationEmployee`, `MatchEmployee`.
- Tampilan diubah: pilihan jabatan Penempatan/Mutasi/Penambahan (`toPositionOptions`), Jabatan Karyawan (kolom + filter + atasan, Atur Atasan, Riwayat Atasan), Mutasi (pilih karyawan, jabatan lama, tinjau, detail, perubahan atasan, penandatangan), Penambahan (tinjau, detail), Penonaktifan (pilih, dasar, tinjau, dampak), Karyawan (tabel, popover jabatan aktif, detail, riwayat jabatan), Bagan Organisasi (panel detail), Regu Kerja, Penanda Tangan, semua tabel/halaman identitas desain v2 (`employeeColumns` dll.), Daftar Upah, Skema Upah, Unggah Absensi, Konversi Finger Print, Mood, Akun, Akun Mobile, konfirmasi hapus master Jabatan. Tabel master Jabatan sudah menampilkan keterangan di baris kedua (tidak diubah).
- Mock: jabatan contoh baru `10-supervisor.ts` (Supervisor F&B & Operasional, file terakhir supaya JAB-xxx/karyawan lama tidak bergeser); semua resource mock ikut mengirim keterangan.
- Kontrak backend `docs/prompt-backend-keterangan-jabatan.md`, dikirim ke sesi api-b4.
- Lolos `tsc` & `eslint`. BELUM diuji di browser: dev server owner memakai backend Laravel (bukan mock) dan login akun contoh mock ditolak; backend juga belum mengirim isian baru.
- Keputusan owner (1 Des 2026): isi dokumen SK / petikan buatan backend TIDAK perlu menulis keterangan jabatan dulu.

### 102. Unggah Absensi & Lembur mengganti data semua sumber (2026-12-01)
- Keputusan owner: isi file unggahan (Daftar Hadir, Lembur Reguler termasuk Tetap & PKWT, Lembur DW) MENGGANTI data sumber apa pun (finger print, mobile, atasan, koreksi manual, pengajuan, rekomendasi) untuk karyawan yang ada di file; sel kosong ikut mengosongkan. Tidak ada pilihan "lewati / pertahankan". Data lama yang diganti TIDAK dihapus, disimpan sebagai referensi (tidak dihitung di rekap/upah). Karyawan yang tidak ada di file: perilaku lama.
- Revisi owner (1 Des 2026): TANPA prioritas sumber, yang berlaku DATA TERAKHIR dari metode apa pun (Excel, finger print, mobile/atasan, pengajuan, koreksi manual); setiap data yang diganti sumber lain jadi referensi. Konversi Finger Print: tanggal ada scan -> K mengganti pengajuan/mobile/manual (`flag: "conflict"` kini berarti MENGGANTI, `code` K); tanpa scan -> data mobile/pengajuan/manual tetap. Lembur: tumpang tindih jenis sama dari sumber lain tidak ditolak, lembur lama jadi referensi. Tidak berubah: Hitung Rekomendasi DW, jam absen manual (`attendance_events`).
- Tipe `unggah-absensi/domain/attendance.ts`: `AttendanceConflict` diganti `AttendanceReplacement` (`rows[].replacements`, `summary.replacements`); `conflict_count` diganti `replaced_count` (batch & baris rekap); `AttendanceDayDetail.references` (`AttendanceDayReference`); `EmployeeAttendanceDetail.replaced_overtime`; sumber `supervisor` ("Atasan (Mobile)"). Semua isian baru opsional (backend lama tetap jalan).
- Tampilan: dialog unggah (badge/keterangan "Mengganti", info penggantian), detail absensi (tanda ʀ di kalender, bagian "Referensi Data Lama", referensi di dialog koreksi), Catatan rekap "n tanggal ada data lama", tanda ⚠ konflik di tab dihapus, teks aturan lembur & koreksi manual. Konversi Finger Print: aturan 5 "Yang berlaku data terakhir", aturan 6, legenda/filter/kartu "Mengganti Data Lain", dialog terapkan, langkah Selesai; mock pratinjau ikut aturan baru.
- Kontrak backend `docs/prompt-backend-unggah-mengganti-sumber.md`. Lolos `tsc` & `eslint`; belum diuji di browser (menunggu backend).
- Backend api-35 selesai (1 Des 2026): commit 9464757 branch `feat/unggah-mengganti-sumber` (belum merge/push), 537 tes lolos. Selisih kontrak: penggantian lembur ditaruh di baris karyawan pada tanggal sama (atau baris pertamanya) dan SEMUA lembur jenis itu dari mobile/manual milik karyawan di file diganti; Excel <-> FP juga membuat referensi; `from_mobile` juga tanpa scan; cancel-apply FP memulihkan isi lama; PUT/DELETE lembur yang sudah diganti -> 404; app mobile: `replaced_by_admin` + notifikasi `overtime_adjusted`. FE web sudah cocok, tidak perlu ubahan. Terbuka (keputusan owner): `POST /mobile/overtimes` masih menolak `overtime_conflict` bila tumpang tindih lembur tersimpan; Approval Lembur web: badge "Diganti" + peringatan detail dari isian `replaced` (bagian G prompt backend), mock ikut; biaya disetujui tidak menghitung yang diganti; saringan Status punya "Diganti" (`status[]=replaced`), "Disetujui (berlaku)" = approved tanpa yang diganti.
- Tambahan owner via api-35 (commit 39f03ba): `POST /mobile/overtimes` & candidates tidak lagi `overtime_conflict` untuk tumpang tindih dengan pengajuan yang sudah disetujui / lembur reguler tercatat; saat disetujui, lembur reguler lama yang tumpang tindih diganti (referensi). Tetap ditolak: pengajuan masih menunggu (`already_submitted`) & Lembur DW tercatat (`already_recorded`). Tanpa isian baru. Web tidak terdampak. Sesi mobile tidak aktif saat itu: belum diteruskan (cek `mock_attendance.dart` `already_recorded`, alasan kandidat di `overtime_entities.dart`).
- Backend bagian G selesai (api-35, commit 71b10bf, branch `feat/unggah-mengganti-sumber`, belum merge/push): `replaced` di daftar/detail/approve/reject & `/mobile/admin/overtime-requests` (null selain approved; `by_number` null untuk penggantian oleh unggahan & penggantian lama); `status[]=replaced`; summary `by_status.approved.count/minutes` tetap menghitung yang diganti, `estimated_cost` & `approved_cost_by.*` tidak. Cocok dengan FE, tanpa ubahan.
