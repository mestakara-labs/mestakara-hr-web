"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, UserPlus, Users } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";

import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  employeeColumns,
  toFilterOptions,
} from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime } from "@/lib/date";
import { ApiError } from "@/lib/http-client";

import { akunMobileModule } from "../akun-mobile.factory";
import type { MobileAccountRow } from "../domain/mobile-account";
import {
  accountStatusOf,
  MOBILE_ACCOUNT_STATUS_LABEL,
  MOBILE_ACCOUNT_STATUS_TONE,
  shortEmploymentStatus,
} from "../domain/mobile-account-rules";
import { BulkCreateDialog } from "./BulkCreateDialog";
import { CreateAccountDialog } from "./CreateAccountDialog";
import { MobileAccountSummaryCards } from "./MobileAccountSummaryCards";

export const AKUN_MOBILE_URL = "/dashboard/akun-perangkat";

const col = createDataTableColumnHelper<MobileAccountRow>();

/**
 * Halaman AKUN & PERANGKAT (desain v2 "Akun & Perangkat – Daftar"):
 *
 *   Akun & Perangkat                                   [Ekspor] [Buat Akun Massal] [Buat Akun]
 *   [Akun Aktif] [Casual Siap Absen] [Perangkat Terikat] [Perlu Bantuan Admin]
 *   ┌ Karyawan* | NIK | No. Registrasi | Email | Jabatan | Subunit | Objek Penempatan | Status |
 *   │ Perangkat Terikat | Status Akun | Aksi                         (* tetap saat tabel digeser)
 *
 * Desain v2: chip saringan cepat dan kolom Kemampuan dihapus; saring lewat judul kolom.
 * Superadmin: buat akun (satu / massal). Admin Sub Unit: lihat, lalu reset sandi & lepas HP di halaman detail.
 */
export function AkunMobileListPage() {
  const { can } = useAuth();
  const canManage = can(ABILITY.mobileAccountManage);
  const rows = useLoad(() => akunMobileModule.repository.list(), []);
  const summary = useLoad(() => akunMobileModule.repository.summary(), []);
  const [creatingFor, setCreatingFor] = useState<MobileAccountRow | "pick" | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  function reloadAll() {
    rows.reload();
    summary.reload();
  }

  const config = useMemo(
    () => createTableConfig(canManage ? (row) => setCreatingFor(row) : null),
    [canManage],
  );
  const withoutAccount = useMemo(() => (rows.data ?? []).filter((row) => row.account === null), [rows.data]);

  return (
    <>
      <PageHeader
        title="Akun & Perangkat"
        description="Akun login aplikasi Mestakara HR mobile. Satu akun hanya aktif di satu HP; pindah HP lewat pelepasan ikatan di halaman detail."
        action={
          <div className="flex flex-wrap gap-2">
            <ExportButton />
            {canManage && (
              <>
                <Button variant="outline" onClick={() => setBulkOpen(true)} disabled={!rows.data}>
                  <Users />
                  Buat Akun Massal
                </Button>
                <Button onClick={() => setCreatingFor("pick")} disabled={!rows.data}>
                  <UserPlus />
                  Buat Akun
                </Button>
              </>
            )}
          </div>
        }
      />

      {summary.data && <MobileAccountSummaryCards summary={summary.data} />}

      {rows.loading && <PageLoading label="Memuat akun & perangkat..." />}
      {rows.error && <PageError message={rows.error} />}

      {rows.data && (
        <Card>
          <CardContent>
            <DataTable config={config} data={rows.data} />
          </CardContent>
        </Card>
      )}

      {creatingFor !== null && rows.data && (
        <CreateAccountDialog
          candidates={withoutAccount}
          initialEmployeeId={creatingFor === "pick" ? "" : creatingFor.employee.id}
          onClose={() => setCreatingFor(null)}
          onCreated={reloadAll}
        />
      )}
      {bulkOpen && rows.data && (
        <BulkCreateDialog candidates={withoutAccount} onClose={() => setBulkOpen(false)} onCreated={reloadAll} />
      )}
    </>
  );
}

/**
 * Tombol "Ekspor": unduh daftar Akun & Perangkat sebagai Excel (disusun backend).
 *   [▦ Ekspor] -> [◌ Mengekspor...] -> file terunduh + toast; gagal -> toast merah berisi alasannya.
 */
function ExportButton() {
  const [exporting, setExporting] = useState(false);

  async function exportExcel() {
    setExporting(true);
    try {
      const fileName = await akunMobileModule.repository.exportExcel("Akun & Perangkat Mestakara HR.xlsx");
      toast.success("Daftar akun berhasil diekspor", { description: fileName });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi.";
      toast.error("Daftar akun gagal diekspor", { description: message });
    } finally {
      setExporting(false);
    }
  }

  return (
    <Button variant="outline" disabled={exporting} onClick={exportExcel}>
      {exporting ? <Spinner /> : <FileSpreadsheet />}
      {exporting ? "Mengekspor..." : "Ekspor"}
    </Button>
  );
}

/** Halaman detail akun, atau null bila karyawan belum punya akun (nama tidak bisa diklik). */
function detailHref(row: MobileAccountRow): string | undefined {
  return row.account ? `${AKUN_MOBILE_URL}/${row.account.id}` : undefined;
}

function createTableConfig(onCreate: ((row: MobileAccountRow) => void) | null) {
  const identity = (only: Parameters<typeof employeeColumns<MobileAccountRow>>[0]["only"]) =>
    employeeColumns<MobileAccountRow>({ getEmployee: (row) => row.employee, nameHref: detailHref, only });

  return defineTableConfig<MobileAccountRow>({
    getRowId: (row) => row.employee.id,
    emptyMessage: "Tidak ada karyawan yang cocok dengan pencarian atau saringan.",
    tableClassName: "min-w-[96rem]",
    stickyLabel: "Kolom Karyawan",
    columns: col.columns([
      ...identity(["employee", "nik", "registrationNumber"]),
      col.accessor((row) => [row.account?.email, row.account?.username].filter(Boolean).join(" "), {
        id: "email",
        header: "Email",
        meta: { search: { placeholder: "Cari email..." }, minWidth: "min-w-56" },
        cell: ({ row }) => {
          const account = row.original.account;
          if (!account?.email && !account?.username) return <span className="text-fg-tertiary">-</span>;
          return (
            <div>
              <p className="whitespace-nowrap text-fg-primary">{account.email ?? "-"}</p>
              {account.username && <p className="typo-body-s text-fg-tertiary">username {account.username}</p>}
            </div>
          );
        },
      }),
      ...identity(["position", "subUnit", "placementObject"]),
      col.accessor((row) => shortEmploymentStatus(row.employee.employment_status), {
        id: "employment",
        header: "Status",
        meta: { filter: { options: (values) => toFilterOptions([...new Set(values)].sort()) }, nowrap: true },
        cell: ({ getValue }) => (
          <Badge variant={getValue() === "Casual" ? "info" : "neutral"} dot={false}>
            {getValue()}
          </Badge>
        ),
      }),
      col.accessor((row) => row.device?.name ?? row.last_unbound?.device_name ?? "", {
        id: "device",
        header: "Perangkat Terikat",
        meta: { minWidth: "min-w-44" },
        cell: ({ row }) => <DeviceCell row={row.original} />,
      }),
      col.accessor((row) => MOBILE_ACCOUNT_STATUS_LABEL[accountStatusOf(row)], {
        id: "accountStatus",
        header: "Status Akun",
        meta: { filter: { options: toFilterOptions(Object.values(MOBILE_ACCOUNT_STATUS_LABEL)) }, nowrap: true },
        cell: ({ row }) => {
          const status = accountStatusOf(row.original);
          return <Badge variant={MOBILE_ACCOUNT_STATUS_TONE[status]}>{MOBILE_ACCOUNT_STATUS_LABEL[status]}</Badge>;
        },
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) =>
          row.original.account ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`${AKUN_MOBILE_URL}/${row.original.account.id}`}>Detail</Link>
            </Button>
          ) : onCreate ? (
            <Button variant="tonal" size="sm" onClick={() => onCreate(row.original)}>
              <UserPlus />
              Buat Akun
            </Button>
          ) : (
            <span className="typo-body-s text-fg-tertiary">-</span>
          ),
      }),
    ]),
  });
}

/**
 * Sel PERANGKAT TERIKAT:
 *   Samsung Galaxy A15          (terikat)          Samsung Galaxy A15   (dilepas)
 *   terikat 4 November 2026                        dilepas 21 November 2026
 *   2 absen tertunda
 */
function DeviceCell({ row }: { row: MobileAccountRow }) {
  const { device, last_unbound: unbound, pending_events: pending } = row;
  if (device) {
    return (
      <div className="typo-body-s">
        <p className="whitespace-nowrap text-fg-primary">{device.name}</p>
        <p className="whitespace-nowrap text-fg-tertiary">terikat {formatDate(device.bound_at.slice(0, 10))}</p>
        {pending && pending.count > 0 && (
          <p className="text-fg-warning" title={`dilaporkan ${formatDateTime(pending.reported_at)}`}>
            {pending.count} absen tertunda
          </p>
        )}
      </div>
    );
  }
  if (unbound) {
    return (
      <div className="typo-body-s">
        <p className="whitespace-nowrap text-fg-primary">{unbound.device_name}</p>
        <p className="whitespace-nowrap text-fg-tertiary">dilepas {formatDate(unbound.unbound_at.slice(0, 10))}</p>
      </div>
    );
  }
  return <span className="typo-body-s text-fg-tertiary">{row.account ? "Belum login" : "-"}</span>;
}
