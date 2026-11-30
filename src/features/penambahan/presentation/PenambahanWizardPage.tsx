"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { isActivationEditable } from "../domain/activation-rules";
import { jabatanKaryawanModule } from "@/features/jabatan-karyawan";
import { karyawanModule } from "@/features/karyawan";
import { jabatanModule } from "@/features/jabatan";
import { objekPenempatanModule } from "@/features/objek-penempatan";
import { subUnitModule } from "@/features/sub-unit";
import { penambahanModule } from "../penambahan.factory";

import { PenambahanWizard } from "./PenambahanWizard";
import type { PenambahanData } from "./penambahan-form-values";

interface PenambahanWizardPageProps {
  /** Id usulan Draf yang dilanjutkan. Kosongkan untuk usulan baru. */
  activationId?: string;
  /** Langkah yang dibuka pertama kali (?langkah=) */
  initialStep: number;
}

/** Data pilihan yang jarang berubah (jabatan, sub unit, objek) disimpan sebentar di memori browser. */
const LOOKUP_TTL_MS = 5 * 60_000;
const lookupCache = new Map<string, { at: number; value: Promise<unknown> }>();

/** Ambil dari cache kalau masih baru; kalau gagal, cache dibuang supaya dicoba lagi. */
function cachedLookup<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = lookupCache.get(key);
  if (hit && Date.now() - hit.at < LOOKUP_TTL_MS) return hit.value as Promise<T>;
  const value = load();
  lookupCache.set(key, { at: Date.now(), value });
  value.catch(() => lookupCache.delete(key));
  return value;
}

/**
 * Semua data wizard, diambil BERURUTAN (bukan 6 request serentak) supaya tidak dianggap bot oleh
 * firewall hosting (Imunify360). Data yang sering berubah (karyawan, penugasan, usulan) selalu diambil ulang;
 * jabatan, sub unit, dan objek penempatan memakai cache, jadi kembali dari form karyawan tidak memuat ulang semuanya.
 */
async function loadPenambahanData(): Promise<PenambahanData> {
  const employees = await karyawanModule.repository.list();
  const assignments = await jabatanKaryawanModule.repository.list();
  const activations = await penambahanModule.repository.list();
  const positions = await cachedLookup("positions", () => jabatanModule.repository.list());
  const subUnits = await cachedLookup("sub-units", () => subUnitModule.repository.list());
  const placementObjects = await cachedLookup("placement-objects", () => objekPenempatanModule.repository.list());
  return { employees, assignments, positions, subUnits, placementObjects, activations };
}

/**
 * Halaman tambah / lanjutkan usulan Penambahan Karyawan.
 * Ambil dulu semua data pilihan (karyawan, jabatan, sub unit, objek, penugasan, usulan), lalu tampilkan wizard.
 */
export function PenambahanWizardPage({ activationId, initialStep }: PenambahanWizardPageProps) {
  const { data, loading, error } = useLoad(loadPenambahanData, []);

  if (loading) return <PageLoading label="Memuat data penambahan karyawan..." />;
  if (!data) return <PageError message={error ?? "Data gagal dimuat."} />;

  if (activationId === undefined) return <PenambahanWizard data={data} initialStep={1} />;

  const activation = data.activations.find((item) => item.id === activationId);
  if (!activation) return <PageError message="Usulan penambahan tidak ditemukan." />;
  if (!isActivationEditable(activation.status)) {
    return <PageError message={`Usulan berstatus ${activation.status} tidak bisa diubah.`} />;
  }

  return <PenambahanWizard activation={activation} data={data} initialStep={initialStep} />;
}
