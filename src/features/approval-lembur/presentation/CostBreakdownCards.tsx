import { Building2, IdCard, Layers, MapPin } from "lucide-react";

import { percentLabel, RankingBarCard, type RankingBarRow } from "@/components/shared/RankingBarCard";

import type { CostGroup, OvertimeSummary } from "../domain/overtime-request";
import { hoursLabel, rupiahLabel } from "../domain/overtime-request-rules";

/**
 * RINCIAN BIAYA LEMBUR DISETUJUI (desain v2): 4 kartu peringkat, diurutkan dari biaya tertinggi (urutan dari server).
 *
 *   Rincian Biaya Lembur Disetujui  Rp1.134.000 · 46 jam · 17 pengajuan, diurutkan dari biaya tertinggi
 *   [Per Subunit]        [Per Status Karyawan]
 *   [Per Bidang]         [Per Objek Penempatan (5 tertinggi + "N objek lainnya")]
 *
 * Bilah = bagian dari total biaya disetujui (atau jam, bila biaya tidak boleh dilihat).
 */
export function CostBreakdownCards({ summary }: { summary: OvertimeSummary }) {
  const approved = summary.by_status.approved;
  const breakdown = summary.approved_cost_by;
  const objects = breakdown.placement_object;
  const objectsTotal = objects.top.length + objects.others_count;
  const byCost = approved.estimated_cost != null && approved.estimated_cost > 0;

  const toRows = (groups: CostGroup[]): RankingBarRow[] =>
    groups.map((group, index) => {
      const whole = byCost ? approved.estimated_cost! : approved.minutes;
      const percent = whole > 0 ? ((byCost ? (group.cost ?? 0) : group.minutes) / whole) * 100 : 0;
      return {
        key: `${group.id ?? ""}-${group.name ?? index}`,
        name: group.name ?? "Tanpa data",
        value: byCost ? rupiahLabel(group.cost) : hoursLabel(group.minutes),
        note: `${byCost ? `${hoursLabel(group.minutes)} · ` : ""}${percentLabel(percent)}`,
        percent,
      };
    });
  const empty = "Belum ada lembur disetujui pada periode ini.";

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="typo-h3 text-fg-brand">Rincian Biaya Lembur Disetujui</h2>
        <span className="typo-body-s text-fg-tertiary">
          {[approved.estimated_cost != null ? rupiahLabel(approved.estimated_cost) : null, hoursLabel(approved.minutes), `${approved.count} pengajuan`]
            .filter(Boolean)
            .join(" · ")}
          , diurutkan dari biaya tertinggi
        </span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <RankingBarCard title="Per Subunit" icon={Building2} subtitle={`${breakdown.sub_unit.length} subunit`} rows={toRows(breakdown.sub_unit)} barClass="bg-success" emptyMessage={empty} />
        <RankingBarCard
          title="Per Status Karyawan"
          icon={IdCard}
          subtitle={`${breakdown.employment_status.length} status yang punya lembur`}
          rows={toRows(breakdown.employment_status)}
          barClass="bg-info"
          emptyMessage={empty}
        />
        <RankingBarCard title="Per Bidang" icon={Layers} subtitle={`${breakdown.division.length} bidang`} rows={toRows(breakdown.division)} barClass="bg-fg-brand" emptyMessage={empty} />
        <RankingBarCard
          title="Per Objek Penempatan"
          icon={MapPin}
          subtitle={objects.others_count > 0 ? `5 tertinggi dari ${objectsTotal} objek` : `${objectsTotal} objek`}
          rows={toRows(objects.top)}
          barClass="bg-warning"
          emptyMessage={empty}
          footer={
            objects.others_count > 0
              ? `${objects.others_count} objek lainnya${objects.others_cost != null ? `: ${rupiahLabel(objects.others_cost)}` : ""}.`
              : undefined
          }
        />
      </div>
    </section>
  );
}
