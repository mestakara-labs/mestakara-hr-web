/**
 * MOOD & CURHAT: sinyal kesejahteraan dari absen masuk & pulang di aplikasi mobile (PRD 4.10, 8.4).
 * Isi curhat hanya boleh dibaca Admin SDM (ability mood.lihat); setiap pembukaan detail dicatat di log akses.
 * Curhat anonim tidak menyimpan identitas dan waktunya kasar (tanggal + bagian hari).
 */
import type { PagedResult } from "@/types/api/paged";

import type { MoodValue, NoteStatus } from "./mood-rules";

export type MoodCounts = Record<MoodValue, number>;

export interface WellbeingQuery {
  /** "YYYY-MM-DD" */
  from: string;
  to: string;
  sub_unit_id: string;
  /** all | clock_in | clock_out */
  event_type: string;
}

export interface WellbeingSummary {
  events_total: number;
  events_with_mood: number;
  dominant: { mood: MoodValue; share: number; change_vs_previous: number } | null;
  notes: { total: number; anonymous: number; named: number };
  needs_follow_up: { count: number; wants_supervisor_talk: number };
  daily: { date: string; counts: MoodCounts }[];
  by_work_group: { work_group: { id: string; name: string }; sub_unit_name: string; total: number; tired_stress_rate: number }[];
}

export interface WellbeingNote {
  id: string;
  received: { date: string; part_of_day: string; time: string | null };
  event_type: "clock_in" | "clock_out";
  /** null = anonim */
  employee: { id: string; name: string; work_group_name: string | null } | null;
  mood: MoodValue | null;
  text: string;
  tags: string[];
  is_anonymous: boolean;
  status: NoteStatus;
  /** Batas tindak lanjut (2 hari kerja) bila "Perlu Tindak Lanjut" */
  due_at: string | null;
}

export interface WellbeingNoteDetail extends WellbeingNote {
  sub_unit_name: string | null;
  follow_up_owner: { id: string; name: string } | null;
  follow_up_note: string | null;
  access_logs: { user_name: string; action: "opened" | "status_changed" | "note_changed"; created_at: string }[];
}

export interface WellbeingNoteQuery {
  from: string;
  to: string;
  status: string;
  mood: string;
  tag: string;
  /** "" = semua, "true" = anonim saja, "false" = bernama saja */
  anonymous: string;
  sub_unit_id: string;
  search: string;
  page: number;
  per_page: number;
}

export type WellbeingNotePage = PagedResult<WellbeingNote>;

export interface WellbeingNoteUpdate {
  status: NoteStatus;
  follow_up_owner_id: string | null;
  follow_up_note: string;
}
