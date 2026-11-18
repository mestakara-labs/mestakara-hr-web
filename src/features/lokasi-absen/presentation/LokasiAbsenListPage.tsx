"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flag, MapPin, Plus, Smartphone, UsersRound } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";

import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  toFilterOptions,
} from "@/components/shared/data-table";
import { LocationMap } from "@/components/shared/map";
import { NumberCard } from "@/components/shared/NumberCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { useLoad } from "@/hooks/useLoad";

import type { AttendanceLocationResource } from "../domain/attendance-location";
import { formatCoordinates } from "../domain/attendance-location-rules";
import { lokasiAbsenModule } from "../lokasi-absen.factory";

export const LOKASI_LIST_URL = "/dashboard/jadwal/lokasi-absen";

const col = createDataTableColumnHelper<AttendanceLocationResource>();

/**
 * Halaman LOKASI ABSEN (desain figcraft "Lokasi Absen – Daftar"):
 *
 *   [Lokasi Aktif] [Regu Terhubung] [Absen Mobile Bulan Ini] [Di Luar Area]
 *   ┌ Tabel lokasi (cari, filter status) ─────────┐ ┌ Peta Lokasi ┐
 *   │ Nama | Koordinat | Radius | Regu | Status    │ │  ◯   ◯      │
 *   └──────────────────────────────────────────────┘ └─────────────┘
 *
 * Klik lingkaran di peta = buka form ubah lokasinya.
 */
export function LokasiAbsenListPage() {
  const router = useRouter();
  const locations = useLoad(() => lokasiAbsenModule.repository.list(), []);
  const summary = useLoad(() => lokasiAbsenModule.repository.summary(), []);

  const hapus = useDeleteConfirm<AttendanceLocationResource>({
    onDelete: async (location) => {
      await lokasiAbsenModule.repository.remove(location.id);
    },
    onSuccess: () => {
      locations.reload();
      summary.reload();
    },
    successMessage: (location) => `Lokasi "${location.name}" berhasil dihapus`,
  });

  const config = useMemo(() => createTableConfig(hapus.ask), [hapus.ask]);
  const circles = (locations.data ?? []).map((location) => ({
    id: location.id,
    latitude: location.latitude,
    longitude: location.longitude,
    radius_m: location.radius_m,
    label: location.name.split("–").pop()?.trim(),
    inactive: !location.is_active,
  }));

  return (
    <>
      <PageHeader
        title="Lokasi Absen"
        description="Titik dan radius untuk absen mandiri karyawan Casual dari aplikasi mobile. Lokasi dipasangkan ke Regu Kerja."
        action={
          <Button asChild>
            <Link href={`${LOKASI_LIST_URL}/create`}>
              <Plus />
              Tambah Lokasi
            </Link>
          </Button>
        }
      />

      {summary.data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <NumberCard title="Lokasi Aktif" icon={MapPin} value={summary.data.active} note={`${summary.data.inactive} lokasi nonaktif`} />
          <NumberCard
            title="Regu Terhubung"
            icon={UsersRound}
            value={`${summary.data.work_groups_with_location} / ${summary.data.work_groups_total}`}
            note={`${summary.data.work_groups_total - summary.data.work_groups_with_location} regu belum punya lokasi absen`}
          />
          <NumberCard
            title="Absen Mobile Bulan Ini"
            icon={Smartphone}
            value={summary.data.mobile_events_this_month.toLocaleString("id-ID")}
            note={`dari ${summary.data.casual_employees} karyawan Casual`}
          />
          <NumberCard
            title="Di Luar Area"
            icon={Flag}
            value={`${summary.data.outside_area.rate.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`}
            note={`${summary.data.outside_area.count} absen bulan ini`}
          />
        </div>
      )}

      {locations.loading && <PageLoading label="Memuat lokasi absen..." />}
      {locations.error && <PageError message={locations.error} />}

      {locations.data && (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
          <Card>
            <CardContent>
              <DataTable config={config} data={locations.data} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Peta Lokasi</CardTitle>
              <CardDescription>Lingkaran = radius absen. Klik lingkaran untuk membuka lokasinya.</CardDescription>
            </CardHeader>
            <CardContent>
              <LocationMap
                className="h-[26rem]"
                circles={circles}
                onCircleClick={(id) => router.push(`${LOKASI_LIST_URL}/${id}/edit`)}
              />
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDeleteDialog
        open={hapus.target !== null}
        title={`Hapus lokasi "${hapus.target?.name}"?`}
        description="Hanya lokasi yang belum pernah dipakai absen yang bisa dihapus. Lokasi lain cukup dinonaktifkan lewat Edit, supaya riwayat absennya tetap ada."
        deleting={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </>
  );
}

function createTableConfig(onDelete: (location: AttendanceLocationResource) => void) {
  return defineTableConfig<AttendanceLocationResource>({
    getRowId: (location) => location.id,
    emptyMessage: "Belum ada lokasi absen yang cocok.",
    tableClassName: "min-w-180",
    columns: col.columns([
      col.accessor((location) => `${location.name} ${location.sub_unit?.name ?? ""} ${location.notes ?? ""}`, {
        id: "name",
        header: "Nama Lokasi",
        meta: { search: { placeholder: "Cari lokasi..." } },
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-fg-heading">{row.original.name}</p>
            <p className="typo-body-s text-fg-tertiary">
              {[row.original.sub_unit?.name, row.original.notes].filter(Boolean).join(" · ") || "-"}
            </p>
          </div>
        ),
      }),
      col.accessor((location) => formatCoordinates(location.latitude, location.longitude), {
        id: "coordinates",
        header: "Koordinat",
        meta: { nowrap: true, cellClassName: "tabular-nums text-fg-secondary" },
      }),
      col.accessor("radius_m", {
        header: "Radius",
        meta: { nowrap: true, cellClassName: "tabular-nums" },
        cell: ({ getValue }) => `${getValue()} m`,
      }),
      col.accessor("work_groups_count", {
        header: "Regu",
        meta: { nowrap: true },
        cell: ({ row }) => (
          <Badge variant="neutral" dot={false} title={row.original.work_groups.map((group) => group.name).join(", ")}>
            {row.original.work_groups_count} regu
          </Badge>
        ),
      }),
      col.accessor((location) => (location.is_active ? "Aktif" : "Nonaktif"), {
        id: "status",
        header: "Status",
        meta: { filter: { options: toFilterOptions(["Aktif", "Nonaktif"]) } },
        cell: ({ getValue }) => <Badge variant={getValue() === "Aktif" ? "success" : "neutral"}>{getValue()}</Badge>,
      }),
      actionsColumn<AttendanceLocationResource>({
        label: (location) => `Aksi untuk lokasi ${location.name}`,
        editHref: (location) => `${LOKASI_LIST_URL}/${location.id}/edit`,
        onDelete,
      }),
    ]),
  });
}
