"use client";

import { useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { Input } from "@mestakara/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";

import { DateField, SelectField } from "@/components/shared/FormFields";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { formatDateTime, toDateText } from "@/lib/date";

import type { AuditLogQuery, AuditLogResource } from "../domain/audit-log";
import {
  actionLabel,
  AUDIT_ACTIONS,
  AUDIT_DEFAULT_DAYS,
  AUDIT_ENTITY_OPTIONS,
  AUDIT_PER_PAGE,
} from "../domain/audit-log-rules";
import { logAuditModule } from "../log-audit.factory";

/** Saringan awal: 30 hari terakhir, halaman pertama. */
function initialQuery(): AuditLogQuery {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - AUDIT_DEFAULT_DAYS);
  return {
    from: toDateText(start),
    to: toDateText(today),
    search: "",
    action: "",
    entity_type: "",
    page: 1,
    per_page: AUDIT_PER_PAGE,
  };
}

/**
 * Halaman LOG AUDIT (khusus Admin SDM): siapa mengubah apa dan kapan.
 *
 *   Dari [tgl] Sampai [tgl] Kejadian [▾] Jenis Data [▾]  [Cari pelaku / data...] [Cari]
 *   Waktu | Pelaku (peran · sub unit) | Kejadian | Data (jenis) | Perubahan (isian: lama → baru)
 *   21–45 dari 312 catatan                                        ‹ Sebelumnya  Berikutnya ›
 *
 * Saringan & halaman diproses SERVER (catatannya bisa sangat banyak), jadi setiap perubahan
 * saringan mengambil ulang data dan kembali ke halaman 1.
 */
export function LogAuditPage() {
  const [query, setQuery] = useState(initialQuery);
  const [searchText, setSearchText] = useState("");
  const { data, loading, error } = useLoad(
    () => logAuditModule.repository.list(query),
    [query.from, query.to, query.search, query.action, query.entity_type, query.page, query.per_page],
  );

  /** Ubah satu saringan; halaman kembali ke 1. */
  function changeFilter(key: "from" | "to" | "action" | "entity_type", value: string) {
    setQuery((previous) => ({ ...previous, [key]: value, page: 1 }));
  }

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setQuery((previous) => ({ ...previous, search: searchText.trim(), page: 1 }));
  }

  return (
    <>
      <PageHeader
        title="Log Audit"
        description="Catatan perubahan data: siapa, kapan, dan apa yang diubah. Absensi & lembur hanya dicatat ringkas per unggahan."
      />

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DateField
              id="from"
              label="Dari Tanggal"
              value={query.from}
              onChange={(value) => changeFilter("from", value)}
              disableFuture
            />
            <DateField
              id="to"
              label="Sampai Tanggal"
              value={query.to}
              onChange={(value) => changeFilter("to", value)}
              disableFuture
              minDate={query.from}
            />
            <SelectField
              id="action"
              label="Kejadian"
              options={AUDIT_ACTIONS}
              emptyLabel="Semua kejadian"
              value={query.action}
              onChange={(value) => changeFilter("action", value)}
            />
            <SelectField
              id="entity_type"
              label="Jenis Data"
              options={AUDIT_ENTITY_OPTIONS}
              emptyLabel="Semua jenis data"
              value={query.entity_type}
              onChange={(value) => changeFilter("entity_type", value)}
            />
          </div>

          <form onSubmit={applySearch} className="flex gap-2 lg:max-w-xl">
            <Input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Cari nama pelaku atau nama data..."
              aria-label="Cari log audit"
            />
            <Button type="submit" variant="outline">
              <Search />
              Cari
            </Button>
          </form>

          {error && <PageError message={error} />}
          {loading && !data && <PageLoading label="Memuat log audit..." />}
          {data && (
            <>
              <AuditLogTable logs={data.items} />
              <PageControls
                page={data.meta.current_page}
                lastPage={data.meta.last_page}
                perPage={data.meta.per_page}
                total={data.meta.total}
                loading={loading}
                onChange={(page) => setQuery((previous) => ({ ...previous, page }))}
              />
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}

/** Tabel satu halaman catatan. */
function AuditLogTable({ logs }: { logs: AuditLogResource[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table className="min-w-220">
        <TableHeader>
          <TableRow>
            <TableHead>Waktu</TableHead>
            <TableHead>Pelaku</TableHead>
            <TableHead>Kejadian</TableHead>
            <TableHead>Data</TableHead>
            <TableHead className="min-w-72">Perubahan</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center text-fg-tertiary">
                Tidak ada catatan yang cocok dengan saringan ini.
              </TableCell>
            </TableRow>
          )}
          {logs.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="whitespace-nowrap align-top">{formatDateTime(log.created_at)}</TableCell>
              <TableCell className="align-top">
                <p className="font-medium text-fg-heading">{log.user.name}</p>
                <p className="typo-body-s text-fg-tertiary">
                  {[log.user.role ?? "Sistem", log.user.sub_unit_name].filter(Boolean).join(" · ")}
                </p>
              </TableCell>
              <TableCell className="align-top">
                <Badge variant="neutral" dot={false}>
                  {actionLabel(log.action)}
                </Badge>
              </TableCell>
              <TableCell className="align-top">
                <p className="text-fg-primary">{log.entity_label ?? "-"}</p>
                <p className="typo-body-s text-fg-tertiary">{log.entity_type_label}</p>
              </TableCell>
              <TableCell className="whitespace-normal align-top">
                {log.changes.length === 0 ? (
                  <span className="text-fg-tertiary">-</span>
                ) : (
                  <ul className="flex flex-col gap-0.5 typo-body-s">
                    {log.changes.map((change) => (
                      <li key={change.field}>
                        <span className="font-medium text-fg-primary">{change.field}</span>:{" "}
                        <span className="text-fg-tertiary">{change.old_value ?? "kosong"}</span> →{" "}
                        <span className="text-fg-primary">{change.new_value ?? "kosong"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** "21–45 dari 312 catatan   ‹ Sebelumnya  Halaman 2 / 13  Berikutnya ›" */
function PageControls({
  page,
  lastPage,
  perPage,
  total,
  loading,
  onChange,
}: {
  page: number;
  lastPage: number;
  perPage: number;
  total: number;
  loading: boolean;
  onChange: (page: number) => void;
}) {
  const firstRow = total === 0 ? 0 : (page - 1) * perPage + 1;
  const lastRow = Math.min(page * perPage, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 typo-body-s text-fg-secondary md:flex-row">
      <span>{total === 0 ? "Tidak ada catatan" : `${firstRow}–${lastRow} dari ${total} catatan`}</span>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={loading || page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft />
          Sebelumnya
        </Button>
        <span>
          Halaman {page} / {Math.max(1, lastPage)}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading || page >= lastPage}
          onClick={() => onChange(page + 1)}
        >
          Berikutnya
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
