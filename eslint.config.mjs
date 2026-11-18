import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/*
 * ARSITEKTUR FITUR (lihat docs/CHECKPOINT.md, "Pedoman Arsitektur Fitur").
 *
 *   Presentation ──► Domain ◄── Data
 *
 * Aturan-aturan di bawah dijaga lewat `no-restricted-imports`.
 * Catatan: aturan yang sama di beberapa blok TIDAK digabung oleh ESLint (blok terakhir menang),
 * jadi setiap blok menyebut ulang semua larangan yang berlaku untuk file-filenya.
 */

/** Fitur lain hanya boleh diimpor lewat "@/features/<fitur>" (domain + factory) atau "@/features/<fitur>/ui" (tampilan). */
const FRONT_DOOR_ONLY = {
  regex: "^@/features/[^/]+/(?!ui$).+",
  message:
    'Impor fitur lain hanya lewat pintu depannya: "@/features/<fitur>" atau "@/features/<fitur>/ui". Bagian fitur sendiri pakai path relatif.',
};

/** Domain = tipe, interface, dan aturan murni: tidak kenal React, Next, HTTP, maupun tampilan. */
const DOMAIN_STAYS_PURE = [
  {
    regex: "^(react|react-dom|next)(/.*)?$",
    message: "Domain tidak boleh bergantung pada React / Next.",
  },
  {
    regex: "^@/(components|hooks)/",
    message: "Domain tidak boleh mengimpor komponen atau hook.",
  },
  {
    regex: "^@/lib/(http-client|api-client)$",
    message: "Domain tidak boleh memanggil HTTP; itu tugas data/ (repository).",
  },
  {
    regex: "^@/features/[^/]+/ui$|^\\.\\./(data|presentation)/",
    message: "Domain tidak boleh mengimpor data/ atau tampilan (presentation/ui).",
  },
];

/** Data = repository: tidak mengimpor tampilan. */
const DATA_HAS_NO_UI = [
  {
    regex: "^(react|react-dom)(/.*)?$|^@/(components|hooks)/|^@/features/[^/]+/ui$|^\\.\\./presentation/",
    message: "data/ tidak boleh mengimpor React atau tampilan.",
  },
];

const restrict = (patterns) => ({ "no-restricted-imports": ["error", { patterns }] });

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Semua kode, kecuali halaman (src/app) dan backend palsu (src/lib/mock) yang boleh masuk lebih dalam.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/app/**", "src/lib/mock/**"],
    rules: restrict([FRONT_DOOR_ONLY]),
  },
  {
    files: ["src/features/*/domain/**/*.{ts,tsx}"],
    rules: restrict([FRONT_DOOR_ONLY, ...DOMAIN_STAYS_PURE]),
  },
  {
    files: ["src/features/*/data/**/*.{ts,tsx}"],
    rules: restrict([FRONT_DOOR_ONLY, ...DATA_HAS_NO_UI]),
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
