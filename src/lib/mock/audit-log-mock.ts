/**
 * DATA CONTOH (MOCK) LOG AUDIT — pengganti backend selama AUTH_MOCK=true.
 *
 * Di mode mock baru perubahan akun (Manajemen Akun) yang dicatat otomatis, ditambah beberapa contoh awal.
 * Pencatatan lengkap untuk semua data dikerjakan backend.
 */
import { USER_ROLE } from "@/features/auth/domain/abilities";
import {
  AUDIT_ENTITY_OPTIONS,
  AUDIT_PER_PAGE,
  type AuditLogChange,
  type AuditLogPage,
  type AuditLogQuery,
  type AuditLogResource,
} from "@/features/log-audit";

import { success, type MockResult } from "./mock-response";
import { createId } from "./organization-store";

const SEED_LOGS: AuditLogResource[] = [
  {
    id: "log-contoh-1",
    user: { id: "3", name: "Admin Gunung Mas", role: USER_ROLE.adminSubUnit, sub_unit_name: "Agrowisata Gunung Mas" },
    action: "diubah",
    entity_type: "karyawan",
    entity_type_label: "Karyawan",
    entity_id: null,
    entity_label: "Contoh karyawan",
    changes: [{ field: "phone", old_value: "0812-0000-0000", new_value: "0813-1111-2222" }],
    ip_address: "127.0.0.1",
    created_at: "2026-11-17T09:15:00+07:00",
  },
  {
    id: "log-contoh-2",
    user: { id: "1", name: "Superadmin", role: USER_ROLE.adminSdm, sub_unit_name: null },
    action: "dikunci",
    entity_type: "periode-upah",
    entity_type_label: "Periode Upah",
    entity_id: "2026-10",
    entity_label: "Periode Upah Oktober 2026",
    changes: [],
    ip_address: "127.0.0.1",
    created_at: "2026-11-05T16:40:00+07:00",
  },
];

const globalForMock = globalThis as typeof globalThis & { mockAuditLogs?: AuditLogResource[] };

function getLogs(): AuditLogResource[] {
  globalForMock.mockAuditLogs ??= structuredClone(SEED_LOGS);
  return globalForMock.mockAuditLogs;
}

/** Pelaku perubahan (bagian log yang menjelaskan siapa). */
export type AuditActor = AuditLogResource["user"];

/** Catat satu perubahan (dipanggil mock lain, mis. user-account-mock). `entity_type` = kode, mis. "akun". */
export function recordAuditLog(
  actor: AuditActor,
  entry: { action: string; entity_type: string; entity_id: string | null; entity_label: string | null; changes?: AuditLogChange[] },
) {
  getLogs().unshift({
    id: createId("log"),
    user: actor,
    changes: [],
    ip_address: "127.0.0.1",
    created_at: new Date().toISOString(),
    entity_type_label: AUDIT_ENTITY_OPTIONS.find((option) => option.value === entry.entity_type)?.label ?? entry.entity_type,
    ...entry,
  });
}

/**
 * Pengganti backend `GET /audit-logs?from=&to=&search=&action=&entity_type=&page=&per_page=`
 * (tanggal "YYYY-MM-DD", termasuk kedua ujungnya). Hasilnya satu halaman.
 */
export function mockListAuditLogs(query: Partial<AuditLogQuery>): MockResult<AuditLogPage> {
  const search = (query.search ?? "").toLowerCase();
  const logs = getLogs()
    .filter((log) => {
      const day = log.created_at.slice(0, 10);
      return (
        (!query.from || day >= query.from) &&
        (!query.to || day <= query.to) &&
        (!query.action || log.action === query.action) &&
        (!query.entity_type || log.entity_type === query.entity_type) &&
        (!search || `${log.user.name} ${log.entity_label ?? ""}`.toLowerCase().includes(search))
      );
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const perPage = query.per_page || AUDIT_PER_PAGE;
  const lastPage = Math.max(1, Math.ceil(logs.length / perPage));
  const page = Math.min(Math.max(1, query.page || 1), lastPage);

  return success("Log audit.", {
    items: logs.slice((page - 1) * perPage, page * perPage),
    meta: { current_page: page, per_page: perPage, total: logs.length, last_page: lastPage },
  });
}
