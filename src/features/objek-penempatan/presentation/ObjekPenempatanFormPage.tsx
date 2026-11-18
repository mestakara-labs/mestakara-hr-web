"use client";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { kategoriObjekModule } from "@/features/kategori-objek";
import { objekPenempatanModule } from "../objek-penempatan.factory";
import { subUnitModule } from "@/features/sub-unit";

import { ObjekPenempatanForm } from "./ObjekPenempatanForm";

/**
 * Halaman tambah / edit objek penempatan.
 * Ambil dulu daftar kategori dan sub unit (untuk pilihan di form), lalu tampilkan form.
 *
 * @param objectId  id objek yang diedit. Kosongkan untuk menambah objek baru.
 */
export function ObjekPenempatanFormPage({ objectId }: { objectId?: string }) {
  const categoriesRequest = useLoad(() => kategoriObjekModule.repository.list(), []);
  const subUnitsRequest = useLoad(() => subUnitModule.repository.list(), []);
  const objectsRequest = useLoad(() => objekPenempatanModule.repository.list(), []);

  const requests = [categoriesRequest, subUnitsRequest, objectsRequest];

  if (requests.some((request) => request.loading)) {
    return <PageLoading label="Memuat data objek penempatan..." />;
  }

  const categories = categoriesRequest.data;
  const subUnits = subUnitsRequest.data;
  const placementObjects = objectsRequest.data;

  if (!categories || !subUnits || !placementObjects) {
    const error = requests.find((request) => request.error)?.error;
    return <PageError message={error ?? "Data gagal dimuat."} />;
  }

  // Mode tambah
  if (objectId === undefined) {
    return <ObjekPenempatanForm categories={categories} subUnits={subUnits} />;
  }

  // Mode edit: cari objek yang diedit di daftar objek
  const placementObject = placementObjects.find((item) => item.id === objectId);
  if (!placementObject) return <PageError message="Objek penempatan tidak ditemukan." />;

  return <ObjekPenempatanForm placementObject={placementObject} categories={categories} subUnits={subUnits} />;
}
