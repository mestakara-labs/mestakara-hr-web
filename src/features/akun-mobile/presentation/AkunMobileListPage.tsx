"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CloudOff, Smartphone, UserCheck, UserPlus, Users, UserX } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { cn } from "cn";

import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  toFilterOptions,
} from "@/components/shared/data-table";
import { NumberCard } from "@/components/shared/NumberCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime } from "@/lib/date";

import { akunMobileModule } from "../akun-mobile.factory";
import type { MobileAccountRow } from "../domain/mobile-account";
import {
  accountStatusOf,
  capabilityBadges,
  matchesQuickFilter,
  MOBILE_ACCOUNT_STATUS_LABEL,
  MOBILE_ACCOUNT_STATUS_TONE,
  QUICK_FILTERS,
  shortEmploymentStatus,
  type QuickFilter,
} from "../domain/mobile-account-rules";
import { BulkCreateDialog } from "./BulkCreateDialog";
import { CreateAccountDialog } from "./CreateAccountDialog";

export const AKUN_MOBILE_URL = "/dashboard/akun-mobile";

const col = createDataTableColumnHelper<MobileAccountRow>();

/**
 * Halaman AKUN & PERANGKAT (desain figcraft "Akun & Perangkat – Daftar"):
 *
 *   [Akun Aktif] [Casual Belum Punya Akun] [Perangkat Terikat] [Absen Tertunda di HP]
 *   (Semua) (Casual tanpa akun) (Belum login) (Ada absen tertunda) (Akun nonaktif)
 *   Karyawan | Pengenal Login | Status | Kemampuan | Perangkat Terikat | Status Akun | [Detail / Buat Akun]
 *
 * Admin SDM: buat akun (satu / massal). Admin Sub Unit: lihat, lalu reset sandi & lepas HP di halaman detail.
 */
export function AkunMobileListPage() {
  const { can } = useAuth();
  const canManage = can(ABILITY.mobileAccountManage);
  const rows = useLoad(() => akunMobileModule.repository.list(), []);
  const summary = useLoad(() => akunMobileModule.repository.summary(), []);
  const [filter, setFilter] = useState<QuickFilter>("all");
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
  const visibleRows = useMemo(() => (rows.data ?? []).filter((row) => matchesQuickFilter(row, filter)), [rows.data, filter]);
  const withoutAccount = useMemo(() => (rows.data ?? []).filter((row) => row.account === null), [rows.data]);

  return (
    <>
      <PageHeader
        title="Akun & Perangkat"
        description="Akun login aplikasi Mestakara HR mobile. Satu akun hanya aktif di satu HP; pindah HP lewat pelepasan ikatan di halaman detail."
        action={
          canManage && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setBulkOpen(true)} disabled={!rows.data}>
                <Users />
                Buat Akun Massal
              </Button>
              <Button onClick={() => setCreatingFor("pick")} disabled={!rows.data}>
                <UserPlus />
                Buat Akun
              </Button>
            </div>
          )
        }
      />

      {summary.data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <NumberCard
            title="Akun Aktif"
            icon={UserCheck}
            value={summary.data.active_accounts}
            note={`dari ${summary.data.active_employees} karyawan aktif`}
          />
          <NumberCard
            title="Casual Belum Punya Akun"
            icon={UserX}
            value={summary.data.casual_without_account}
            note="tidak bisa absen mandiri"
          />
          <NumberCard
            title="Perangkat Terikat"
            icon={Smartphone}
            value={summary.data.bound_devices}
            note={`${summary.data.never_logged_in} akun belum login pertama`}
          />
          <NumberCard
            title="Absen Tertunda di HP"
            icon={CloudOff}
            value={summary.data.pending_events.count}
            note={`di ${summary.data.pending_events.devices} perangkat · dilaporkan HP saat tersambung`}
          />
        </div>
      )}

      {rows.loading && <PageLoading label="Memuat akun & perangkat..." />}
      {rows.error && <PageError message={rows.error} />}

      {rows.data && (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Saringan cepat">
              {QUICK_FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}
                  className={cn(
                    "rounded-full border px-3 py-1 typo-label-m",
                    filter === item.value
                      ? "border-brand bg-brand-subtle text-fg-brand"
                      : "border-border text-fg-secondary hover:bg-subtle",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <DataTable config={config} data={visibleRows} />
            <p className="typo-body-s text-fg-tertiary">
              Kemampuan dihitung dari data setiap login: Absen sendiri = Karyawan Casual; Absen bawahan &amp; Persetujuan =
              punya bawahan Casual aktif lewat relasi jabatan.
            </p>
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

function createTableConfig(onCreate: ((row: MobileAccountRow) => void) | null) {
  return defineTableConfig<MobileAccountRow>({
    getRowId: (row) => row.employee.id,
    emptyMessage: "Tidak ada karyawan yang cocok dengan pencarian atau saringan.",
    tableClassName: "min-w-240",
    columns: col.columns([
      col.accessor((row) => `${row.employee.name} ${row.employee.position_title ?? ""} ${row.employee.sub_unit_name ?? ""}`, {
        id: "employee",
        header: "Karyawan",
        meta: { search: { placeholder: "Cari nama..." } },
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-fg-heading">{row.original.employee.name}</p>
            <p className="typo-body-s text-fg-tertiary">
              {[row.original.employee.position_title, row.original.employee.sub_unit_name].filter(Boolean).join(" · ") || "-"}
            </p>
          </div>
        ),
      }),
      col.accessor(
        (row) =>
          [row.employee.nik, row.employee.registration_number, row.account?.username, row.account?.email].filter(Boolean).join(" "),
        {
          id: "login",
          header: "Pengenal Login",
          meta: { search: { placeholder: "Cari NIK / email..." } },
          cell: ({ row }) => (
            <div className="typo-body-s">
              <p className="text-fg-primary">{row.original.employee.nik ? `NIK ${row.original.employee.nik}` : "NIK -"}</p>
              <p className="text-fg-tertiary">
                {[row.original.account?.username, row.original.account?.email].filter(Boolean).join(" · ") || "-"}
              </p>
            </div>
          ),
        },
      ),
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
      // Accessor berupa daftar: baris lolos filter kalau SALAH SATU kemampuannya dicentang.
      col.accessor((row) => {
        const labels = capabilityBadges(row).map((badge) => badge.label);
        return labels.length > 0 ? labels : ["Tidak ada fitur absen"];
      }, {
        id: "capabilities",
        header: "Kemampuan",
        meta: {
          filter: { options: toFilterOptions(["Absen sendiri", "Absen bawahan", "Persetujuan", "Tidak ada fitur absen"]) },
        },
        cell: ({ row }) => {
          const badges = capabilityBadges(row.original);
          if (badges.length === 0) return <span className="typo-body-s text-fg-tertiary">Tidak ada fitur absen</span>;
          return (
            <div className="flex flex-wrap gap-1">
              {badges.map((badge) => (
                <Badge key={badge.label} variant={badge.tone} dot={false}>
                  {badge.label}
                </Badge>
              ))}
            </div>
          );
        },
      }),
      col.accessor((row) => row.device?.name ?? row.last_unbound?.device_name ?? "", {
        id: "device",
        header: "Perangkat Terikat",
        cell: ({ row }) => {
          const { device, last_unbound: unbound, pending_events: pending } = row.original;
          if (device) {
            return (
              <div className="typo-body-s">
                <p className="text-fg-primary">{device.name}</p>
                <p className="text-fg-tertiary">terikat {formatDate(device.bound_at.slice(0, 10))}</p>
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
                <p className="text-fg-primary">{unbound.device_name}</p>
                <p className="text-fg-tertiary">dilepas {formatDate(unbound.unbound_at.slice(0, 10))}</p>
              </div>
            );
          }
          return <span className="typo-body-s text-fg-tertiary">{row.original.account ? "Belum login" : "-"}</span>;
        },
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
