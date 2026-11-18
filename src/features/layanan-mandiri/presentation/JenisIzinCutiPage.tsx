"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { toast } from "@mestakara/ui/sonner";
import { Switch } from "@mestakara/ui/switch";

import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  toFilterOptions,
} from "@/components/shared/data-table";
import { FormDialog } from "@/components/shared/FormDialog";
import { SelectField, TextField } from "@/components/shared/FormFields";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { RowActions } from "@/components/shared/RowActions";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useLoad } from "@/hooks/useLoad";

import type { AttachmentRule, LeaveGroup, LeaveTypePayload, LeaveTypeResource, LeaveUnit } from "../domain/self-service";
import {
  ATTACHMENT_RULE_LABEL,
  attachmentText,
  EMPTY_LEAVE_TYPE,
  LEAVE_ATTENDANCE_CODES,
  LEAVE_GROUP_LABEL,
  LEAVE_UNIT_LABEL,
} from "../domain/self-service-rules";
import { layananMandiriModule } from "../layanan-mandiri.factory";

const col = createDataTableColumnHelper<LeaveTypeResource>();

/**
 * Halaman JENIS IZIN & CUTI (desain figcraft "Jenis Izin & Cuti – Daftar"): pilihan jenis di form pengajuan
 * aplikasi mobile beserta kode kehadiran yang diisi server setelah disetujui. Tanpa "potong saldo":
 * karyawan Casual tidak punya saldo cuti.
 */
export function JenisIzinCutiPage() {
  const { data, loading, error, reload } = useLoad(() => layananMandiriModule.repository.listLeaveTypes(), []);
  const [editing, setEditing] = useState<LeaveTypeResource | "new" | null>(null);

  const hapus = useDeleteConfirm<LeaveTypeResource>({
    onDelete: async (type) => {
      await layananMandiriModule.repository.removeLeaveType(type.id);
    },
    onSuccess: reload,
    successMessage: (type) => `Jenis "${type.name}" berhasil dihapus`,
  });

  const config = useMemo(() => createTableConfig((type) => setEditing(type), hapus.ask), [hapus.ask]);

  return (
    <>
      <PageHeader
        title="Jenis Izin & Cuti"
        description="Pilihan jenis yang muncul di form pengajuan aplikasi mobile, beserta kode kehadiran yang diisi server setelah disetujui."
        action={
          <Button onClick={() => setEditing("new")}>
            <Plus />
            Tambah Jenis
          </Button>
        }
      />
      {loading && <PageLoading label="Memuat jenis izin & cuti..." />}
      {error && <PageError message={error} />}
      {data && (
        <Card>
          <CardContent className="flex flex-col gap-3">
            <DataTable config={config} data={data} />
            <p className="typo-body-s text-fg-tertiary">
              Karyawan Casual tidak punya saldo cuti; pengajuan yang disetujui hanya menambah akumulasi di Rekap Izin & Cuti.
            </p>
          </CardContent>
        </Card>
      )}

      {editing !== null && (
        <LeaveTypeDialog
          type={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      <ConfirmDeleteDialog
        open={hapus.target !== null}
        title={`Hapus jenis "${hapus.target?.name}"?`}
        description="Hanya jenis yang belum pernah dipakai pengajuan yang bisa dihapus. Jenis lain cukup dinonaktifkan."
        deleting={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </>
  );
}

function createTableConfig(onEdit: (type: LeaveTypeResource) => void, onDelete: (type: LeaveTypeResource) => void) {
  return defineTableConfig<LeaveTypeResource>({
    getRowId: (type) => type.id,
    emptyMessage: "Belum ada jenis izin & cuti.",
    tableClassName: "min-w-200",
    columns: col.columns([
      col.accessor((type) => LEAVE_GROUP_LABEL[type.group], {
        id: "group",
        header: "Kelompok",
        meta: { filter: { options: toFilterOptions(["Izin", "Cuti"]) }, nowrap: true },
        cell: ({ getValue }) => (
          <Badge variant={getValue() === "Cuti" ? "brand" : "info"} dot={false}>
            {getValue()}
          </Badge>
        ),
      }),
      col.accessor("name", {
        header: "Nama Jenis",
        meta: { search: { placeholder: "Cari jenis..." } },
        cell: ({ getValue }) => <span className="font-medium text-fg-heading">{getValue()}</span>,
      }),
      col.accessor("attendance_code", {
        header: "Kode Kehadiran",
        meta: { nowrap: true },
        cell: ({ getValue }) => (
          <Badge variant="neutral" dot={false}>
            {getValue()}
          </Badge>
        ),
      }),
      col.accessor((type) => LEAVE_UNIT_LABEL[type.unit], { id: "unit", header: "Satuan", meta: { nowrap: true } }),
      col.accessor((type) => attachmentText(type.attachment_rule, type.attachment_over_days), { id: "attachment", header: "Lampiran" }),
      col.accessor((type) => (type.is_active ? "Aktif" : "Nonaktif"), {
        id: "status",
        header: "Status",
        meta: { filter: { options: toFilterOptions(["Aktif", "Nonaktif"]) } },
        cell: ({ getValue }) => <Badge variant={getValue() === "Aktif" ? "success" : "neutral"}>{getValue()}</Badge>,
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { width: "w-16" },
        // Jenis yang sudah dipakai pengajuan tidak bisa dihapus (cukup dinonaktifkan).
        cell: ({ row }) => (
          <RowActions
            label={`Aksi untuk ${row.original.name}`}
            onEdit={() => onEdit(row.original)}
            onDelete={row.original.requests_count > 0 ? undefined : () => onDelete(row.original)}
          />
        ),
      }),
    ]),
  });
}

/** Dialog TAMBAH / UBAH JENIS IZIN / CUTI. */
function LeaveTypeDialog({ type, onClose, onSaved }: { type: LeaveTypeResource | null; onClose: () => void; onSaved: () => void }) {
  const [values, setValues] = useState<LeaveTypePayload>(() =>
    type
      ? {
          group: type.group,
          name: type.name,
          attendance_code: type.attendance_code,
          unit: type.unit,
          attachment_rule: type.attachment_rule,
          attachment_over_days: type.attachment_over_days,
          is_active: type.is_active,
        }
      : EMPTY_LEAVE_TYPE,
  );
  const { submit, saving, errors, formError } = useFormSubmit<LeaveTypePayload>({
    validate: (form) => ({
      name: form.name.trim() ? undefined : "Nama jenis wajib diisi",
      attendance_code: form.attendance_code ? undefined : "Pilih kode kehadiran",
      attachment_over_days:
        form.attachment_rule === "required_over_days" && !(Number(form.attachment_over_days) >= 1) ? "Isi minimal 1 hari" : undefined,
    }),
    onSubmit: async (form) => {
      const payload = {
        ...form,
        name: form.name.trim(),
        attachment_over_days: form.attachment_rule === "required_over_days" ? Number(form.attachment_over_days) : null,
      };
      if (type) await layananMandiriModule.repository.updateLeaveType(type.id, payload);
      else await layananMandiriModule.repository.createLeaveType(payload);
      toast.success(`Jenis "${payload.name}" disimpan`);
      onSaved();
    },
  });

  return (
    <FormDialog
      open
      title={type ? "Ubah Jenis Izin / Cuti" : "Tambah Jenis Izin / Cuti"}
      description="Jenis baru langsung tersedia di aplikasi setelah disimpan."
      saveLabel={saving ? "Menyimpan..." : "Simpan"}
      onSave={() => void submit(values)}
      onClose={onClose}
    >
      {formError && (
        <Alert variant="danger">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          id="group"
          label="Kelompok"
          required
          value={values.group}
          onChange={(group) => setValues({ ...values, group: (group || "permit") as LeaveGroup })}
          options={[
            { value: "permit", label: "Izin" },
            { value: "leave", label: "Cuti" },
          ]}
          disabled={saving}
        />
        <TextField
          id="name"
          label="Nama Jenis"
          required
          value={values.name}
          onChange={(name) => setValues({ ...values, name })}
          error={errors.name}
          disabled={saving}
          placeholder="Cth. Sakit"
        />
        <SelectField
          id="attendance_code"
          label="Kode Kehadiran"
          required
          value={values.attendance_code}
          onChange={(attendance_code) => setValues({ ...values, attendance_code })}
          error={errors.attendance_code}
          options={LEAVE_ATTENDANCE_CODES}
          disabled={saving}
          note="diisi ke rekap kehadiran harian setelah disetujui."
        />
        <SelectField
          id="unit"
          label="Satuan"
          required
          value={values.unit}
          onChange={(unit) => setValues({ ...values, unit: (unit || "day") as LeaveUnit })}
          options={Object.entries(LEAVE_UNIT_LABEL).map(([value, label]) => ({ value, label }))}
          disabled={saving}
          note="Jam = aplikasi meminta jam mulai & selesai; Hari = tanggal."
        />
        <SelectField
          id="attachment_rule"
          label="Lampiran"
          required
          value={values.attachment_rule}
          onChange={(rule) => setValues({ ...values, attachment_rule: (rule || "none") as AttachmentRule })}
          options={Object.entries(ATTACHMENT_RULE_LABEL).map(([value, label]) => ({ value, label }))}
          disabled={saving}
          note="PDF atau JPG; ukuran maksimal diatur di Aturan Pengajuan."
        />
        {values.attachment_rule === "required_over_days" && (
          <TextField
            id="attachment_over_days"
            label="Wajib jika lebih dari (hari)"
            required
            value={values.attachment_over_days === null ? "" : String(values.attachment_over_days)}
            onChange={(value) => setValues({ ...values, attachment_over_days: value === "" ? null : Number(value.replace(/\D/g, "")) })}
            error={errors.attachment_over_days}
            disabled={saving}
          />
        )}
      </div>
      <Field orientation="horizontal">
        <Switch id="is_active" checked={values.is_active} onCheckedChange={(is_active) => setValues({ ...values, is_active })} disabled={saving} />
        <FieldLabel htmlFor="is_active">Aktif (tampil di aplikasi)</FieldLabel>
      </Field>
    </FormDialog>
  );
}
