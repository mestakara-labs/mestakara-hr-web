"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Map as MapIcon, MapPinCheck, MapPinOff, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mestakara/ui/dropdown-menu";
import { toast } from "@mestakara/ui/sonner";

import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { createDataTableColumnHelper, DataTable, defineTableConfig, toFilterOptions } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { useLoad } from "@/hooks/useLoad";
import { ApiError } from "@/lib/http-client";

import type { AttendanceLocationResource } from "../domain/attendance-location";
import { formatCoordinates, payloadFromLocation, REVIEW_REASON_LABEL } from "../domain/attendance-location-rules";
import { lokasiAbsenModule } from "../lokasi-absen.factory";
import { LocationMapCard } from "./LocationMapCard";
import { LocationMapDialog } from "./LocationMapDialog";
import { LocationSummaryCards } from "./LocationSummaryCards";

export const LOKASI_LIST_URL = "/dashboard/lokasi-absen";

const editHref = (location: AttendanceLocationResource) => `${LOKASI_LIST_URL}/${location.id}/edit`;

const col = createDataTableColumnHelper<AttendanceLocationResource>();

/** Aksi per baris yang dijalankan dari tabel. */
interface RowHandlers {
  onShowMap: (location: AttendanceLocationResource) => void;
  onToggleActive: (location: AttendanceLocationResource) => void;
  onDelete: (location: AttendanceLocationResource) => void;
}

/**
 * Halaman LOKASI ABSEN (desain v2 "Lokasi Absen – Daftar"):
 *
 *   Lokasi Absen                                                              [+ Tambah Lokasi]
 *   [Lokasi Aktif] [Regu Terhubung] [Absen di Dalam Area] [Lokasi Perlu Ditinjau]
 *   ┌ Peta Lokasi Absen (lokasi yang lolos saringan tabel)          [⤢ Layar Penuh] ┐
 *   ┌ Nama Lokasi | Subunit | Koordinat | Radius | Regu | Absen Bulan Ini | Di Luar Area | Status | [🗺][⋯] ┐
 *
 * Aksi: Lihat di Peta (pop up), Edit, Nonaktifkan / Aktifkan (dialog + toast), Hapus. Lokasi yang sudah pernah
 * dipakai absen tidak bisa dihapus: bila server menolak, dialog Nonaktifkan langsung ditawarkan.
 */
export function LokasiAbsenListPage() {
  const locations = useLoad(() => lokasiAbsenModule.repository.list(), []);
  const summary = useLoad(() => lokasiAbsenModule.repository.summary(), []);
  const [filtered, setFiltered] = useState<AttendanceLocationResource[] | null>(null);
  const [mapTarget, setMapTarget] = useState<AttendanceLocationResource | null>(null);
  const [toggleTarget, setToggleTarget] = useState<AttendanceLocationResource | null>(null);
  const [toggling, setToggling] = useState(false);

  function reloadAll() {
    locations.reload();
    summary.reload();
  }

  const hapus = useDeleteConfirm<AttendanceLocationResource>({
    onDelete: async (location) => {
      try {
        await lokasiAbsenModule.repository.remove(location.id);
      } catch (error) {
        // Sudah pernah dipakai absen -> tawarkan nonaktifkan (pesan alasannya tetap tampil sebagai toast).
        if (error instanceof ApiError && error.status === 422 && location.is_active) setToggleTarget(location);
        throw error;
      }
    },
    onSuccess: reloadAll,
    successMessage: (location) => `Lokasi "${location.name}" berhasil dihapus`,
  });

  async function toggleActive() {
    if (!toggleTarget) return;
    const activate = !toggleTarget.is_active;
    setToggling(true);
    try {
      await lokasiAbsenModule.repository.update(toggleTarget.id, payloadFromLocation(toggleTarget, { is_active: activate }));
      toast.success(`Lokasi "${toggleTarget.name}" ${activate ? "diaktifkan" : "dinonaktifkan"}`);
      setToggleTarget(null);
      reloadAll();
    } catch (error) {
      toast.error("Status lokasi gagal diubah", {
        description: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi.",
      });
    } finally {
      setToggling(false);
    }
  }

  const config = useMemo(
    () =>
      createTableConfig(
        { onShowMap: setMapTarget, onToggleActive: setToggleTarget, onDelete: hapus.ask },
        setFiltered,
      ),
    [hapus.ask],
  );

  const all = locations.data ?? [];
  const activating = toggleTarget !== null && !toggleTarget.is_active;

  return (
    <>
      <PageHeader
        title="Lokasi Absen"
        description="Master titik lokasi dan radius untuk absen mandiri karyawan Casual dari aplikasi mobile. Lokasi dipasangkan ke Regu Kerja."
        action={
          <Button asChild>
            <Link href={`${LOKASI_LIST_URL}/create`}>
              <Plus />
              Tambah Lokasi
            </Link>
          </Button>
        }
      />

      {summary.data && <LocationSummaryCards summary={summary.data} />}

      {locations.loading && <PageLoading label="Memuat lokasi absen..." />}
      {locations.error && <PageError message={locations.error} />}

      {locations.data && (
        <>
          <LocationMapCard shown={filtered ?? all} total={all.length} onOpenLocation={setMapTarget} />
          <Card>
            <CardContent>
              <DataTable config={config} data={locations.data} />
            </CardContent>
          </Card>
        </>
      )}

      <LocationMapDialog location={mapTarget} allLocations={all} editHref={editHref} onClose={() => setMapTarget(null)} />

      <ConfirmDialog
        open={toggleTarget !== null}
        icon={activating ? MapPinCheck : MapPinOff}
        tone={activating ? "info" : "warning"}
        title={`${activating ? "Aktifkan" : "Nonaktifkan"} lokasi "${toggleTarget?.name}"?`}
        description={
          activating
            ? "Lokasi aktif dikirim lagi ke aplikasi dan dipakai pengecekan area untuk regu yang memakainya."
            : "Lokasi nonaktif tidak dikirim lagi ke aplikasi dan tidak dipakai pengecekan area. Riwayat absen yang memakai lokasi ini tetap tersimpan."
        }
        confirmLabel={toggling ? "Menyimpan..." : activating ? "Ya, Aktifkan" : "Ya, Nonaktifkan"}
        cancelLabel="Batal"
        onConfirm={toggleActive}
        onCancel={() => !toggling && setToggleTarget(null)}
      />

      <ConfirmDeleteDialog
        open={hapus.target !== null}
        title={`Hapus lokasi "${hapus.target?.name}"?`}
        description="Hanya lokasi yang belum pernah dipakai absen yang bisa dihapus. Lokasi lain cukup dinonaktifkan, supaya riwayat absennya tetap ada."
        deleting={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </>
  );
}

function createTableConfig(handlers: RowHandlers, onFilteredRowsChange: (rows: AttendanceLocationResource[]) => void) {
  const groupNames = (location: AttendanceLocationResource) => location.work_groups.map((group) => group.name);

  return defineTableConfig<AttendanceLocationResource>({
    getRowId: (location) => location.id,
    emptyMessage: "Belum ada lokasi absen yang cocok.",
    tableClassName: "min-w-[72rem]",
    onFilteredRowsChange,
    columns: col.columns([
      col.accessor("name", {
        header: "Nama Lokasi",
        meta: { search: { placeholder: "Cari lokasi..." }, minWidth: "min-w-52" },
        cell: ({ row }) => (
          <div>
            <button
              type="button"
              className="text-left font-medium text-fg-link hover:underline"
              onClick={() => handlers.onShowMap(row.original)}
            >
              {row.original.name}
            </button>
            {row.original.notes && <p className="typo-body-s text-fg-tertiary">{row.original.notes}</p>}
          </div>
        ),
      }),
      col.accessor((location) => location.sub_unit?.name ?? "", {
        id: "subUnit",
        header: "Subunit",
        meta: { filter: { options: (values) => toFilterOptions([...new Set(values.filter(Boolean))].sort()) }, minWidth: "min-w-36" },
        cell: ({ getValue }) => getValue() || "-",
      }),
      col.accessor((location) => formatCoordinates(location.latitude, location.longitude), {
        id: "coordinates",
        header: "Koordinat",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="typo-body-s tabular-nums text-fg-secondary">
            <p>{row.original.latitude.toFixed(6)}</p>
            <p>{row.original.longitude.toFixed(6)}</p>
          </div>
        ),
      }),
      col.accessor("radius_m", {
        header: "Radius",
        meta: { nowrap: true, cellClassName: "tabular-nums" },
        cell: ({ getValue }) => `${getValue()} m`,
      }),
      // Accessor berupa daftar: baris lolos saringan kalau SALAH SATU regunya dicentang.
      col.accessor((location) => (groupNames(location).length > 0 ? groupNames(location) : ["Belum ada regu"]), {
        id: "workGroups",
        header: "Regu Terhubung",
        enableSorting: false,
        meta: { filter: { options: (values) => toFilterOptions([...new Set(values)].sort()) }, minWidth: "min-w-44" },
        cell: ({ row }) =>
          row.original.work_groups.length > 0 ? (
            <span className="typo-body-s">{groupNames(row.original).join(", ")}</span>
          ) : (
            <span className="typo-body-s text-fg-tertiary">Belum ada regu</span>
          ),
      }),
      col.accessor((location) => location.events_this_month ?? -1, {
        id: "events",
        header: "Absen Bulan Ini",
        meta: { alignRight: true, nowrap: true, cellClassName: "tabular-nums" },
        cell: ({ getValue }) => (getValue() < 0 ? "-" : getValue().toLocaleString("id-ID")),
      }),
      col.accessor((location) => location.outside_area_this_month?.rate ?? -1, {
        id: "outsideArea",
        header: "Di Luar Area",
        meta: { nowrap: true },
        cell: ({ row }) => <OutsideAreaCell location={row.original} />,
      }),
      col.accessor((location) => (location.is_active ? "Aktif" : "Nonaktif"), {
        id: "status",
        header: "Status",
        meta: { filter: { options: toFilterOptions(["Aktif", "Nonaktif"]) }, nowrap: true },
        cell: ({ row, getValue }) => (
          <div className="flex flex-col items-start gap-1">
            <Badge variant={getValue() === "Aktif" ? "success" : "neutral"}>{getValue()}</Badge>
            {row.original.needs_review && (
              <span
                className="typo-body-s text-fg-warning"
                title={(row.original.review_reasons ?? []).map((reason) => REVIEW_REASON_LABEL[reason]).join(", ")}
              >
                Perlu ditinjau
              </span>
            )}
          </div>
        ),
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => <LocationActions location={row.original} handlers={handlers} />,
      }),
    ]),
  });
}

/** Sel DI LUAR AREA: "21" + "1,6%" di bawahnya; merah bila melewati ambang. "-" bila belum ada datanya. */
function OutsideAreaCell({ location }: { location: AttendanceLocationResource }) {
  const outside = location.outside_area_this_month;
  if (!outside || (location.events_this_month ?? 0) === 0) return <span className="text-fg-tertiary">-</span>;
  const overThreshold = location.review_reasons?.includes("outside_over_threshold");

  return (
    <div className="tabular-nums">
      <p className={overThreshold ? "text-fg-danger" : "text-fg-primary"}>{(outside.count ?? 0).toLocaleString("id-ID")}</p>
      <p className="typo-body-s text-fg-tertiary">{(outside.rate ?? 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</p>
    </div>
  );
}

/**
 * AKSI satu baris (desain v2 "Menu/Aksi Lokasi"):
 *
 *   [🗺] [⋯]  ->  Kebun Kertamanah – Blok Teh 12
 *                 ✎ Edit
 *                 🗺 Lihat di Peta
 *                 ⊘ Nonaktifkan / Aktifkan
 *                 🗑 Hapus
 */
function LocationActions({ location, handlers }: { location: AttendanceLocationResource; handlers: RowHandlers }) {
  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="tonal"
        size="icon-sm"
        aria-label={`Lihat ${location.name} di peta`}
        title="Lihat di Peta"
        onClick={() => handlers.onShowMap(location)}
      >
        <MapIcon />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Aksi untuk lokasi ${location.name}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuLabel className="typo-body-s font-normal text-fg-tertiary">{location.name}</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <Link href={editHref(location)}>
              <Pencil />
              Edit
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => handlers.onShowMap(location)}>
            <MapIcon />
            Lihat di Peta
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => handlers.onToggleActive(location)}>
            {location.is_active ? <MapPinOff /> : <MapPinCheck />}
            {location.is_active ? "Nonaktifkan" : "Aktifkan"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => handlers.onDelete(location)}>
            <Trash2 />
            Hapus
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
