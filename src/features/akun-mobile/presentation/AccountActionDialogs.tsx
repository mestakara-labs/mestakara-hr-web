"use client";

import { useState, type ReactNode } from "react";
import { KeyRound, Unlink } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mestakara/ui/dialog";

import { SelectField, TextField } from "@/components/shared/FormFields";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { formatDateTime } from "@/lib/date";

import type { MobileAccountDetail } from "../domain/mobile-account";
import { generatePassword, MIN_MOBILE_PASSWORD_LENGTH, UNBIND_REASONS, usernameError } from "../domain/mobile-account-rules";
import { CopyButton, PasswordField } from "./PasswordField";

/** Kerangka dialog kecil berisi form. */
function ActionDialog({
  title,
  description,
  formId,
  saving,
  submitLabel,
  submitIcon,
  danger = false,
  onClose,
  children,
  footer,
}: {
  title: string;
  description: ReactNode;
  formId: string;
  saving: boolean;
  submitLabel: string;
  submitIcon?: ReactNode;
  danger?: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Ganti tombol bawah (mis. setelah tersimpan) */
  footer?: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-lg" onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter>
          {footer ?? (
            <>
              <Button variant="outline" onClick={onClose} disabled={saving}>
                Batal
              </Button>
              <Button type="submit" form={formId} variant={danger ? "destructive" : "primary"} disabled={saving}>
                {submitIcon}
                {saving ? "Menyimpan..." : submitLabel}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Peringatan absen yang masih tertahan di HP lama. */
function PendingWarning({ detail }: { detail: MobileAccountDetail }) {
  const pending = detail.pending_events;
  if (!pending || pending.count === 0) return null;
  return (
    <Alert variant="danger">
      <AlertTitle>Absen tertunda di HP</AlertTitle>
      <AlertDescription>
        Masih ada {pending.count} absen belum terkirim di HP ini (dilaporkan {formatDateTime(pending.reported_at)}). Minta karyawan
        membuka aplikasi dengan sinyal agar absen terkirim dulu. Bila dilepas, absen tertunda tetap aman dan dikirim setelah login
        kembali dengan akun yang sama di HP yang sama.
      </AlertDescription>
    </Alert>
  );
}

/**
 * RESET KATA SANDI: otomatis melepas ikatan HP lama dan mencabut semua token. Setelah tersimpan,
 * kata sandi baru ditampilkan untuk diserahkan ke karyawan.
 */
export function ResetPasswordDialog({
  detail,
  onSubmit,
  onClose,
}: {
  detail: MobileAccountDetail;
  onSubmit: (password: string) => Promise<void>;
  onClose: () => void;
}) {
  const [values, setValues] = useState({ password: generatePassword() });
  const [done, setDone] = useState<string | null>(null);
  const { submit, saving, errors, formError } = useFormSubmit<{ password: string }>({
    validate: (form) => ({
      password:
        form.password.length >= MIN_MOBILE_PASSWORD_LENGTH ? undefined : `Kata sandi minimal ${MIN_MOBILE_PASSWORD_LENGTH} karakter`,
    }),
    onSubmit: async (form) => {
      await onSubmit(form.password);
      setDone(form.password);
    },
  });

  return (
    <ActionDialog
      title={done ? "Kata Sandi Baru" : "Reset Kata Sandi?"}
      description={`${detail.employee.name}${detail.employee.nik ? ` · NIK ${detail.employee.nik}` : ""}`}
      formId="reset-password"
      saving={saving}
      submitLabel="Reset Kata Sandi"
      submitIcon={<KeyRound />}
      danger
      onClose={onClose}
      footer={done ? <Button onClick={onClose}>Selesai</Button> : undefined}
    >
      {done ? (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-subtle p-4">
          <span className="font-mono typo-h3 text-fg-brand">{done}</span>
          <CopyButton text={done} />
        </div>
      ) : (
        <form
          id="reset-password"
          className="flex flex-col gap-4"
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
          <Alert variant="warning">
            <AlertDescription>
              Reset kata sandi otomatis melepas ikatan HP {detail.device ? `lama (${detail.device.name}) ` : ""}dan mencabut semua
              tokennya. Tindakan ini dicatat atas nama Anda.
            </AlertDescription>
          </Alert>
          <PendingWarning detail={detail} />
          <PasswordField
            id="new-password"
            label="Kata Sandi Baru"
            value={values.password}
            onChange={(password) => setValues({ password })}
            error={errors.password}
            disabled={saving}
          />
        </form>
      )}
    </ActionDialog>
  );
}

/** LEPAS IKATAN HP: wajib alasan; token ikut dicabut. */
export function UnbindDeviceDialog({
  detail,
  onSubmit,
  onClose,
}: {
  detail: MobileAccountDetail;
  onSubmit: (reason: string, reasonText: string) => Promise<void>;
  onClose: () => void;
}) {
  const [values, setValues] = useState({ reason: "", other: "" });
  const { submit, saving, errors, formError } = useFormSubmit<{ reason: string; other: string }>({
    validate: (form) => ({
      reason: form.reason ? undefined : "Pilih alasan",
      other: form.reason === "other" && !form.other.trim() ? "Tulis alasannya" : undefined,
    }),
    onSubmit: async (form) => {
      await onSubmit(form.reason, form.reason === "other" ? form.other.trim() : "");
      onClose();
    },
  });

  return (
    <ActionDialog
      title="Lepas ikatan HP?"
      description={detail.device ? `${detail.device.name} · terikat sejak ${formatDateTime(detail.device.bound_at)}` : "Tidak ada HP terikat."}
      formId="unbind-device"
      saving={saving}
      submitLabel="Lepas Ikatan"
      submitIcon={<Unlink />}
      danger
      onClose={onClose}
    >
      <form
        id="unbind-device"
        className="flex flex-col gap-4"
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
        <PendingWarning detail={detail} />
        <SelectField
          id="reason"
          label="Alasan"
          required
          value={values.reason}
          onChange={(reason) => setValues({ ...values, reason })}
          error={errors.reason}
          disabled={saving}
          options={UNBIND_REASONS.map((reason) => ({ value: reason.value, label: reason.label }))}
        />
        {values.reason === "other" && (
          <TextField
            id="reason-other"
            label="Alasan lainnya"
            required
            value={values.other}
            onChange={(other) => setValues({ ...values, other })}
            error={errors.other}
            disabled={saving}
          />
        )}
        <p className="typo-body-s text-fg-secondary">Setelah dilepas, karyawan bisa login dari HP baru. Semua token lama dicabut.</p>
      </form>
    </ActionDialog>
  );
}

/** UBAH USERNAME (Admin SDM). Kosong = hapus username. */
export function UsernameDialog({
  detail,
  onSubmit,
  onClose,
}: {
  detail: MobileAccountDetail;
  onSubmit: (username: string) => Promise<void>;
  onClose: () => void;
}) {
  const [values, setValues] = useState({ username: detail.account.username ?? "" });
  const { submit, saving, errors, formError } = useFormSubmit<{ username: string }>({
    validate: (form) => ({ username: usernameError(form.username) }),
    onSubmit: async (form) => {
      await onSubmit(form.username.trim());
      onClose();
    },
  });

  return (
    <ActionDialog
      title="Ubah Username"
      description="Email, NIK, dan No. Registrasi mengikuti Data Karyawan. Username bebas dipilih dan harus unik."
      formId="change-username"
      saving={saving}
      submitLabel="Simpan"
      onClose={onClose}
    >
      <form
        id="change-username"
        className="flex flex-col gap-4"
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
        <TextField
          id="username"
          label="Username"
          value={values.username}
          onChange={(username) => setValues({ username })}
          error={errors.username}
          disabled={saving}
          note="kosongkan untuk menghapus username."
        />
      </form>
    </ActionDialog>
  );
}
