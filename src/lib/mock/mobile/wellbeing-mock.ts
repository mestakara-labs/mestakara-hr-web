/**
 * Pengganti backend MOOD & CURHAT (route handler src/app/api/wellbeing/**) selama AUTH_MOCK=true.
 *
 *   GET /wellbeing/summary?from=&to=&sub_unit_id=&event_type=
 *   GET /wellbeing/notes?from=&to=&status=&mood=&tag=&anonymous=&sub_unit_id=&search=&page=&per_page=
 *   GET /wellbeing/notes/{id}   (mencatat "dibuka" di log akses; Baru -> Dibaca)
 *   PUT /wellbeing/notes/{id}   { status, follow_up_owner_id, follow_up_note }
 */
import type {
  MoodCounts,
  WellbeingNote,
  WellbeingNoteDetail,
  WellbeingNotePage,
  WellbeingNoteQuery,
  WellbeingNoteUpdate,
  WellbeingQuery,
  WellbeingSummary,
} from "@/features/mood/domain/wellbeing";
import { MOODS, NOTE_TAGS, SUPERVISOR_TALK_TAG, type MoodValue } from "@/features/mood/domain/mood-rules";
import { addDays, toDateText } from "@/lib/date";

import type { AuditActor } from "../audit-log-mock";
import { getMockUsers } from "../auth-mock";
import { toEmployeeIdentity } from "../employee-identity-mock";
import { failure, success, type MockResult } from "../mock-response";
import { getStore } from "../organization-store";
import { getScheduleStore } from "../schedule-store";

interface NoteRecord extends Omit<WellbeingNoteDetail, "follow_up_owner"> {
  sub_unit_id: string | null;
  follow_up_owner: { id: string; name: string } | null;
}

const globalForMock = globalThis as typeof globalThis & { mockWellbeingNotes?: NoteRecord[] };

const TEXTS = [
  "Semalam anak sakit, kurang tidur. Mohon izin kalau nanti agak lambat petiknya.",
  "Pembagian blok petik tidak adil, kami yang baru selalu dapat blok terjauh.",
  "Tamu glamping memuji kebersihan kamar hari ini.",
  "Kerja tim solid, target petik tercapai sebelum jam 2.",
  "Gunting petik sudah tumpul, mohon diganti.",
  "",
  "Hujan dari pagi, jalan ke blok licin sekali.",
  "Senang bisa bantu rombongan sekolah hari ini.",
];

function getNotes(): NoteRecord[] {
  if (globalForMock.mockWellbeingNotes) return globalForMock.mockWellbeingNotes;
  const { employees } = getStore();
  const { workGroups, groupMembers } = getScheduleStore();
  const today = toDateText(new Date());
  const notes: NoteRecord[] = [];

  for (let index = 0; index < 48; index += 1) {
    const member = groupMembers[index % Math.max(1, groupMembers.length)];
    const group = workGroups.find((item) => item.id === member?.group_id);
    const employee = employees.find((item) => item.id === member?.employee_id);
    const anonymous = index % 3 === 1;
    const mood = MOODS[(index * 3) % MOODS.length].value;
    const date = addDays(today, -(index % 12));
    const tags = index % 4 === 0 ? [] : [NOTE_TAGS[index % NOTE_TAGS.length]];
    const status = index < 5 ? "new" : index % 7 === 1 ? "needs_follow_up" : index % 5 === 0 ? "done" : "read";
    const hour = index % 2 === 0 ? 6 + (index % 2) : 16;
    notes.push({
      id: `note-${index + 1}`,
      received: {
        date,
        part_of_day: hour < 11 ? "pagi" : hour < 15 ? "siang" : "sore",
        time: anonymous ? null : `${String(hour).padStart(2, "0")}.${String((index * 7) % 60).padStart(2, "0")}`,
      },
      event_type: hour < 12 ? "clock_in" : "clock_out",
      employee: anonymous || !employee ? null : toEmployeeIdentity(employee.id, date),
      mood,
      text: TEXTS[index % TEXTS.length],
      tags,
      is_anonymous: anonymous,
      status,
      due_at: status === "needs_follow_up" ? `${addDays(date, 2)}T17:00:00+07:00` : null,
      sub_unit_id: group?.sub_unit_id ?? null,
      sub_unit_name: null,
      follow_up_owner: null,
      follow_up_note: null,
      access_logs: status === "new" ? [] : [{ user_name: "Superadmin", action: "opened", created_at: `${date}T09:12:00+07:00` }],
    });
  }
  globalForMock.mockWellbeingNotes = notes;
  return notes;
}

function subUnitName(id: string | null): string | null {
  return getStore().subUnits.find((item) => item.id === id)?.name ?? null;
}

function toNote(record: NoteRecord): WellbeingNote {
  return {
    id: record.id,
    received: record.received,
    event_type: record.event_type,
    employee: record.employee,
    mood: record.mood,
    text: record.text,
    tags: record.tags,
    is_anonymous: record.is_anonymous,
    status: record.status,
    due_at: record.due_at,
    // Subunit selalu dikirim, juga untuk curhat anonim (untuk rekap; Bagian E2).
    sub_unit_name: subUnitName(record.sub_unit_id),
  };
}

function toDetail(record: NoteRecord): WellbeingNoteDetail {
  return { ...toNote(record), follow_up_owner: record.follow_up_owner, follow_up_note: record.follow_up_note, access_logs: record.access_logs };
}

function emptyCounts(): MoodCounts {
  return Object.fromEntries(MOODS.map((mood) => [mood.value, 0])) as MoodCounts;
}

export function mockWellbeingSummary(query: Partial<WellbeingQuery>): MockResult<WellbeingSummary> {
  const from = query.from || addDays(toDateText(new Date()), -7);
  const to = query.to || toDateText(new Date());
  const { workGroups, groupMembers } = getScheduleStore();
  const daily: WellbeingSummary["daily"] = [];
  const totals = emptyCounts();
  let events = 0;

  for (let date = from, guard = 0; date <= to && guard < 92; date = addDays(date, 1), guard += 1) {
    const day = Number(date.slice(8, 10));
    const counts = emptyCounts();
    MOODS.forEach((mood, index) => {
      const base = [40, 24, 20, 12, 6][index];
      const factor = query.event_type === "all" || !query.event_type ? 1 : 0.5;
      counts[mood.value] = Math.round((base + ((day * (index + 3)) % 9) - 4) * factor);
      totals[mood.value] += counts[mood.value];
    });
    events += Math.round(MOODS.reduce((sum, mood) => sum + counts[mood.value], 0) * 1.4);
    daily.push({ date, counts });
  }

  const withMood = MOODS.reduce((sum, mood) => sum + totals[mood.value], 0);
  const dominantMood = (Object.entries(totals).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null) as MoodValue | null;
  const notes = getNotes().filter((note) => note.received.date >= from && note.received.date <= to);
  const groups = workGroups
    .filter((group) => !query.sub_unit_id || group.sub_unit_id === query.sub_unit_id)
    .map((group, index) => ({
      work_group: { id: group.id, name: group.name },
      sub_unit_name: subUnitName(group.sub_unit_id) ?? "-",
      total: groupMembers.filter((member) => member.group_id === group.id).length * 10,
      tired_stress_rate: [18, 34, 22, 9, 41, 27][index % 6],
    }))
    .sort((a, b) => b.tired_stress_rate - a.tired_stress_rate);

  return success("Ringkasan mood", {
    events_total: events,
    events_with_mood: withMood,
    dominant: dominantMood && withMood > 0 ? { mood: dominantMood, share: (totals[dominantMood] / withMood) * 100, change_vs_previous: 4 } : null,
    notes: { total: notes.length, anonymous: notes.filter((note) => note.is_anonymous).length, named: notes.filter((note) => !note.is_anonymous).length },
    needs_follow_up: {
      count: notes.filter((note) => note.status === "needs_follow_up").length,
      wants_supervisor_talk: notes.filter((note) => note.status === "needs_follow_up" && note.tags.includes(SUPERVISOR_TALK_TAG)).length,
    },
    daily,
    by_work_group: groups,
  });
}

export function mockListNotes(query: Partial<WellbeingNoteQuery>): MockResult<WellbeingNotePage> {
  const search = (query.search ?? "").toLowerCase();
  const { status = [], mood = [], tag = [], anonymous = [] } = query;
  const rows = getNotes()
    .filter((note) => (!query.from || note.received.date >= query.from) && (!query.to || note.received.date <= query.to))
    .filter((note) => status.length === 0 || status.includes(note.status))
    .filter((note) => mood.length === 0 || (note.mood !== null && mood.includes(note.mood)))
    .filter((note) => tag.length === 0 || note.tags.some((item) => tag.includes(item)))
    .filter((note) => anonymous.length === 0 || anonymous.includes(note.is_anonymous ? "1" : "0"))
    .filter((note) => !query.sub_unit_id || note.sub_unit_id === query.sub_unit_id)
    .filter((note) => !search || note.text.toLowerCase().includes(search))
    .sort((a, b) => b.received.date.localeCompare(a.received.date) || b.id.localeCompare(a.id));
  const perPage = Math.min(100, Math.max(1, query.per_page ?? 20));
  const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
  const page = Math.min(Math.max(1, query.page ?? 1), lastPage);
  return success("Daftar curhat", {
    items: rows.slice((page - 1) * perPage, page * perPage).map(toNote),
    meta: { current_page: page, per_page: perPage, total: rows.length, last_page: lastPage },
  });
}

export function mockGetNote(id: string, actor: AuditActor): MockResult<WellbeingNoteDetail | null> {
  const note = getNotes().find((item) => item.id === id);
  if (!note) return failure(404, "Curhat tidak ditemukan.");
  note.access_logs.unshift({ user_name: actor.name, action: "opened", created_at: new Date().toISOString() });
  if (note.status === "new") note.status = "read";
  return success("Detail curhat", toDetail(note));
}

export function mockUpdateNote(id: string, payload: WellbeingNoteUpdate, actor: AuditActor): MockResult<WellbeingNoteDetail | null> {
  const note = getNotes().find((item) => item.id === id);
  if (!note) return failure(404, "Curhat tidak ditemukan.");
  if (!["read", "needs_follow_up", "done"].includes(payload.status)) {
    return failure(422, "Status tidak valid.", { status: ["Pilih status tindak lanjut."] });
  }
  const now = new Date().toISOString();
  if (payload.status !== note.status) {
    note.access_logs.unshift({ user_name: actor.name, action: "status_changed", created_at: now });
    note.due_at = payload.status === "needs_follow_up" ? `${addDays(toDateText(new Date()), 2)}T17:00:00+07:00` : null;
  }
  if ((payload.follow_up_note ?? "") !== (note.follow_up_note ?? "")) {
    note.access_logs.unshift({ user_name: actor.name, action: "note_changed", created_at: now });
  }
  note.status = payload.status;
  note.follow_up_note = payload.follow_up_note || null;
  note.follow_up_owner = payload.follow_up_owner_id ? { id: payload.follow_up_owner_id, name: ownerName(payload.follow_up_owner_id) } : null;
  return success("Tindak lanjut curhat disimpan", toDetail(note));
}

/** Nama akun penanggung jawab (akun web contoh di auth-mock). */
function ownerName(id: string): string {
  return getMockUsers().find((user) => String(user.id) === id)?.name ?? "Superadmin";
}
