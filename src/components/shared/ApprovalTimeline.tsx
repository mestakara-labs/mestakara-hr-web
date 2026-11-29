import { CircleCheck, CircleX } from "lucide-react";
import { cn } from "cn";

import { formatDateTime } from "@/lib/date";

/** Satu langkah alur persetujuan (bentuk `timeline` dari backend pengajuan & lembur). */
export interface ApprovalTimelineStep {
  step: string;
  actor_name: string | null;
  at: string | null;
  note: string | null;
  /** done = selesai, now = sedang menunggu, todo = belum, rejected = ditolak di langkah ini */
  state: "done" | "now" | "todo" | "rejected";
}

/** Garis waktu alur persetujuan: ✓ selesai, ⏱ menunggu, ○ belum, ✕ ditolak. */
export function ApprovalTimeline({ steps }: { steps: ApprovalTimelineStep[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        return (
          <li key={`${step.step}-${index}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full",
                  step.state === "done" && "bg-brand text-fg-on-brand",
                  step.state === "now" && "bg-orange-500 text-white",
                  step.state === "rejected" && "bg-danger text-white",
                  step.state === "todo" && "bg-muted text-fg-tertiary",
                )}
                aria-hidden
              >
                {step.state === "done" ? <CircleCheck className="size-3.5" /> : step.state === "rejected" ? <CircleX className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current" />}
              </span>
              {!last && <span className={cn("w-0.5 flex-1", step.state === "done" ? "bg-brand" : "bg-border")} />}
            </div>
            <div className={cn("min-w-0 pb-4", last && "pb-0")}>
              <p className="typo-label-m text-fg-heading">{step.step}</p>
              <p className="typo-body-s text-fg-secondary">
                {[step.actor_name, step.at && formatDateTime(step.at)].filter(Boolean).join(" · ") || (step.state === "now" ? "Menunggu Anda" : "")}
              </p>
              {step.note && <p className="typo-body-s text-fg-tertiary">“{step.note}”</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
