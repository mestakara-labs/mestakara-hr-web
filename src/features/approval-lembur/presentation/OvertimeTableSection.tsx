"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCheck } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";

import { BulkActionBar } from "@/components/shared/BulkActionBar";
import { ServerDataTable, type ServerTableQuery } from "@/components/shared/data-table";
import { PageError } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import type { OvertimeFilter, OvertimeQuery, OvertimeRequest, OvertimeStatus } from "../domain/overtime-request";
import { canDecide, hoursLabel, rupiahLabel } from "../domain/overtime-request-rules";
import { approvalLemburModule } from "../approval-lembur.factory";
import { AdjustOvertimeDialog } from "./AdjustOvertimeDialog";
import { ApproveOvertimeDialog, RejectOvertimeDialog } from "./DecisionDialogs";
import { toOvertimeQuery } from "./overtime-query";
import { createOvertimeTableConfig, type OvertimeFilterOptions } from "./overtime-table-config";

interface OvertimeTableSectionProps {
  filter: OvertimeFilter;
  /** Tahap dari kartu Lembur dan Biaya (menggantikan saringan kolom Status) */
  flowStatus: OvertimeStatus | null;
  filterOptions: OvertimeFilterOptions;
  detailHref: (id: string) => string;
  /** Boleh menyesuaikan jam (lembur.sesuaikan) */
  canAdjust: boolean;
  /** Biaya disetujui periode ini (untuk dampak di dialog Setujui) */
  approvedCost: number | null;
  /** Query terakhir (untuk tombol Ekspor di kepala halaman) */
  onQueryChange: (query: OvertimeQuery) => void;
  /** Setelah setuju / sesuaikan / tolak (ringkasan dimuat ulang) */
  onChanged: () => void;
}

/**
 * TABEL APPROVAL LEMBUR (26 kolom, dihalamankan server) + aksi per baris & massal.
 *
 *   ┌ ServerDataTable (☐ + Karyawan tetap saat digeser) ─────────────────────────────┐
 *   [2 lembur dipilih · 5 jam · Rp123.500 ×                      [Tolak] [✓✓ Setujui 2 Terpilih]]
 *
 * Hanya lembur Menunggu Verifikasi yang bisa dipilih. Baris: [Sesuaikan] (lembur.sesuaikan) & [Setujui].
 */
export function OvertimeTableSection({
  filter,
  flowStatus,
  filterOptions,
  detailHref,
  canAdjust,
  approvedCost,
  onQueryChange,
  onChanged,
}: OvertimeTableSectionProps) {
  const [tableQuery, setTableQuery] = useState<ServerTableQuery | null>(null);
  const [picked, setPicked] = useState<Record<string, OvertimeRequest>>({});
  const [adjusting, setAdjusting] = useState<OvertimeRequest | null>(null);
  const [approving, setApproving] = useState<OvertimeRequest[]>([]);
  const [rejecting, setRejecting] = useState<OvertimeRequest[]>([]);

  const query = toOvertimeQuery(filter, tableQuery, flowStatus);
  const queryKey = JSON.stringify(query);
  const page = useLoad(() => (tableQuery ? approvalLemburModule.repository.list(query) : Promise.resolve(null)), [queryKey, tableQuery !== null]);
  useEffect(() => {
    onQueryChange(JSON.parse(queryKey) as OvertimeQuery);
  }, [queryKey, onQueryChange]);
  const rows = page.data?.items ?? [];

  const config = useMemo(
    () => createOvertimeTableConfig(filterOptions, { detailHref, onAdjust: canAdjust ? setAdjusting : null, onApprove: (request) => setApproving([request]) }),
    [filterOptions, detailHref, canAdjust],
  );

  const selected = Object.values(picked);
  function changeSelection(ids: string[]) {
    setPicked((previous) =>
      Object.fromEntries(
        ids
          .map((id) => [id, previous[id] ?? rows.find((request) => request.id === id)] as const)
          .filter((entry): entry is readonly [string, OvertimeRequest] => entry[1] !== undefined),
      ),
    );
  }
  const selectedMinutes = selected.reduce((sum, item) => sum + item.requested.duration_minutes, 0);
  const selectedCost = selected.every((item) => item.requested_cost != null) ? selected.reduce((sum, item) => sum + (item.requested_cost ?? 0), 0) : null;

  function afterChange() {
    setPicked({});
    page.reload();
    onChanged();
  }

  return (
    <section className="flex flex-col gap-3">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="typo-body-s text-fg-tertiary">
            Klik Sesuaikan untuk mengatur jam mulai dan jam selesai lembur sebelum disetujui; biaya dihitung ulang otomatis. Klik Setujui
            bila jam yang diajukan sudah sesuai. Penyesuaian wajib disertai alasan dan tercatat di Log Audit.
          </p>
          {page.error && <PageError message={page.error} />}
          <ServerDataTable
            config={config}
            rows={rows}
            rowCount={page.data?.meta.total ?? 0}
            onQueryChange={setTableQuery}
            loading={page.loading || page.refreshing}
            selection={{
              selectedIds: Object.keys(picked),
              onChange: changeSelection,
              canSelect: (id) => {
                const request = rows.find((item) => item.id === id) ?? picked[id];
                return request ? canDecide(request.status) : false;
              },
            }}
          />
        </CardContent>
      </Card>

      <BulkActionBar
        count={selected.length}
        noun="lembur"
        summary={[hoursLabel(selectedMinutes), selectedCost != null ? rupiahLabel(selectedCost) : null].filter(Boolean).join(" · ")}
        onClear={() => setPicked({})}
      >
        <Button size="sm" variant="outline" className="bg-surface" onClick={() => setRejecting(selected)}>
          Tolak
        </Button>
        <Button size="sm" onClick={() => setApproving(selected)}>
          <CheckCheck />
          Setujui {selected.length} Terpilih
        </Button>
      </BulkActionBar>

      <AdjustOvertimeDialog request={adjusting} onClose={() => setAdjusting(null)} onApproved={afterChange} />
      <ApproveOvertimeDialog items={approving} approvedCostBefore={approvedCost} onClose={() => setApproving([])} onDone={afterChange} />
      <RejectOvertimeDialog items={rejecting} onClose={() => setRejecting([])} onDone={afterChange} />
    </section>
  );
}
