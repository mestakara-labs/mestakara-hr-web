import { BriefcaseBusiness, CalendarDays, Clock, Stethoscope, type LucideIcon } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";

import type { RequestType } from "../domain/self-service-request";
import { requestTypeOption } from "../domain/self-service-request-rules";

const TYPE_ICON: Record<RequestType, LucideIcon> = {
  leave: CalendarDays,
  permit: Stethoscope,
  field_duty: BriefcaseBusiness,
  overtime: Clock,
};

/** Lencana jenis pengajuan dengan ikon: [📅 Cuti] [🩺 Izin] [💼 Dinas Luar]. */
export function RequestTypeBadge({ type }: { type: RequestType }) {
  const option = requestTypeOption(type);
  const Icon = TYPE_ICON[type];
  return (
    <Badge variant={option.tone} dot={false}>
      <Icon />
      {option.label}
    </Badge>
  );
}
