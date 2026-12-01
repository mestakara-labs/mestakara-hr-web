"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mestakara/ui/dialog";
import { toast } from "@mestakara/ui/sonner";

import { SearchSelectField, TextField } from "@/components/shared/FormFields";
import { SEARCH_SELECT_LIST } from "@/components/shared/SearchSelect";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import { akunMobileModule } from "../akun-mobile.factory";
import type { CreateMobileAccountPayload, MobileAccountRow } from "../domain/mobile-account";
import {
  generatePassword,
  MIN_MOBILE_PASSWORD_LENGTH,
  shortEmploymentStatus,
  usernameError,
} from "../domain/mobile-account-rules";
import { CopyButton, PasswordField } from "./PasswordField";

/**
 * Dialog BUAT AKUN KARYAWAN (desain figcraft "Buat Akun Karyawan"):
 *
 *   Karyawan *            [cari karyawan tanpa akun]
 *   Email | NIK | No. Registrasi   (dari Data Karyawan, tidak bisa diubah)
 *   Username (opsional)
 *   Kata Sandi Awal *     [Kebun#4821] [Buat Acak]
 *   ⚠ Serahkan kata sandi awal langsung ke karyawan ...
 *
 * Setelah tersimpan, kata sandi ditampilkan sekali lagi untuk disalin.
 */
export function CreateAccountDialog({
  candidates,
  initialEmployeeId,
  onClose,
  onCreated,
}: {
  /** Karyawan yang belum punya akun */
  candidates: MobileAccountRow[];
  initialEmployeeId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [values, setValues] = useState<CreateMobileAccountPayload>(() => ({
    employee_id: initialEmployeeId,
    username: "",
    password: generatePassword(),
  }));
  const [created, setCreated] = useState<{ name: string; password: string } | null>(null);
  const selected = candidates.find((row) => row.employee.id === values.employee_id) ?? null;

  const { submit, saving, errors, formError } = useFormSubmit<CreateMobileAccountPayload>({
    validate: (form) => ({
      employee_id: form.employee_id ? undefined : "Pilih karyawan",
      username: usernameError(form.username),
      password:
        form.password.length >= MIN_MOBILE_PASSWORD_LENGTH ? undefined : `Kata sandi minimal ${MIN_MOBILE_PASSWORD_LENGTH} karakter`,
    }),
    onSubmit: async (form) => {
      await akunMobileModule.repository.create({ ...form, username: form.username.trim() });
      toast.success(`Akun mobile ${selected?.employee.name ?? ""} berhasil dibuat`);
      setCreated({ name: selected?.employee.name ?? "", password: form.password });
      onCreated();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-xl"
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          if (document.querySelector(SEARCH_SELECT_LIST)) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{created ? "Akun Berhasil Dibuat" : "Buat Akun Karyawan"}</DialogTitle>
          <DialogDescription>
            {created
              ? "Catat atau salin kata sandi awal ini. Setelah dialog ditutup, kata sandi tidak bisa dilihat lagi."
              : "Pengenal login terisi otomatis dari Data Karyawan. Minimal satu pengenal harus terisi."}
          </DialogDescription>
        </DialogHeader>

        {created ? (
          <div className="flex flex-col gap-3 rounded-lg bg-subtle p-4">
            <p className="typo-label-l text-fg-heading">{created.name}</p>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono typo-h3 text-fg-brand">{created.password}</span>
              <CopyButton text={created.password} />
            </div>
          </div>
        ) : (
          <form
            id="create-mobile-account"
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              void submit(values);
            }}
          >
            {formError && (
              <Alert variant="danger">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <SearchSelectField
              id="employee_id"
              label="Karyawan"
              required
              value={values.employee_id}
              onChange={(value) => setValues({ ...values, employee_id: value })}
              error={errors.employee_id}
              disabled={saving}
              options={candidates.map((row) => ({
                value: row.employee.id,
                label: row.employee.name,
                hint: [shortEmploymentStatus(row.employee.employment_status), formatOptionalPositionTitle(row.employee.position_title, row.employee.position_description), row.employee.sub_unit?.name]
                  .filter(Boolean)
                  .join(" · "),
              }))}
              placeholder="Cari karyawan yang belum punya akun..."
              emptyMessage="Karyawan tidak ditemukan."
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField id="nik" label="NIK" value={selected?.employee.nik ?? "-"} onChange={() => undefined} disabled note="dari Data Karyawan" />
              <TextField
                id="registration_number"
                label="No. Registrasi"
                value={selected?.employee.registration_number ?? "-"}
                onChange={() => undefined}
                disabled
                note="dari Data Karyawan"
              />
              <TextField
                id="username"
                label="Username"
                value={values.username}
                onChange={(value) => setValues({ ...values, username: value })}
                error={errors.username}
                disabled={saving}
                placeholder="Cth. ujang.s"
                note="opsional · minimal satu huruf, tanpa spasi"
              />
            </div>
            <PasswordField
              id="password"
              label="Kata Sandi Awal"
              value={values.password}
              onChange={(value) => setValues({ ...values, password: value })}
              error={errors.password}
              disabled={saving}
              note="tidak ada kewajiban ganti saat login pertama."
            />
            <Alert variant="warning">
              <AlertDescription>
                Serahkan kata sandi awal langsung ke karyawan. Siapa pun yang login pertama dengan kata sandi ini akan mengikat akun
                ke HP-nya.
              </AlertDescription>
            </Alert>
          </form>
        )}

        <DialogFooter>
          {created ? (
            <Button onClick={onClose}>Selesai</Button>
          ) : (
            <>
              <Button variant="outline" onClick={onClose} disabled={saving}>
                Batal
              </Button>
              <Button type="submit" form="create-mobile-account" disabled={saving}>
                <UserPlus />
                {saving ? "Menyimpan..." : "Buat Akun"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
