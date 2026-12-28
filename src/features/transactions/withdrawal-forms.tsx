"use client";

import { useActionState, useState } from "react";
import { ChevronRight, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminConfirmDialog } from "@/features/admin-dashboard/components/admin-ui";
import {
  requestSimulatedWithdrawal,
  reviewSimulatedWithdrawal,
} from "./withdrawal-actions";

const inputClass =
  "ui-focus min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm";

export function WithdrawalRequestForm({
  id,
  maximum,
}: {
  id: string;
  maximum: string;
}) {
  const [state, action, busy] = useActionState(
    requestSimulatedWithdrawal,
    null,
  );
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid min-w-36 flex-1 gap-1 text-sm font-medium">
          Nominal pencairan (Rp)
          <input
            name="amount"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            max={maximum}
            required
            className={inputClass}
            disabled={busy || maximum === "0"}
          />
        </label>
        <Button type="submit" pending={busy} disabled={maximum === "0"}>
          Ajukan pencairan
        </Button>
      </div>
      {state && (
        <p
          role="status"
          className={
            state.ok ? "text-sm text-primary" : "text-sm text-destructive"
          }
        >
          {state.message}
        </p>
      )}
    </form>
  );
}

export function WithdrawalReviewForm({
  id,
  partnerName,
  amount,
}: {
  id: string;
  partnerName: string;
  amount: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        className="min-h-10 rounded-lg px-3 py-2"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Tinjau pengajuan ${partnerName} senilai ${amount}`}
      >
        Tinjau
        <ChevronRight size={15} aria-hidden="true" />
      </Button>
      {open && (
        <WithdrawalReviewDialog
          id={id}
          partnerName={partnerName}
          amount={amount}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function WithdrawalReviewDialog({
  id,
  partnerName,
  amount,
  onClose,
}: {
  id: string;
  partnerName: string;
  amount: string;
  onClose: () => void;
}) {
  const [state, action, busy] = useActionState(reviewSimulatedWithdrawal, null);
  const [decision, setDecision] = useState("");
  const [note, setNote] = useState("");
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <AdminConfirmDialog
      open
      onClose={close}
      title="Tinjau pencairan"
      description="Pencairan saldo simulasi"
      tone={decision === "rejected" ? "danger" : "default"}
    >
      <dl className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/45 px-4 py-3">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Mitra</dt>
          <dd className="break-words font-semibold">{partnerName}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Nominal</dt>
          <dd className="font-semibold text-primary tabular-nums">{amount}</dd>
        </div>
      </dl>
      <form action={action} className="grid gap-4" aria-busy={busy}>
        <input type="hidden" name="id" value={id} />
        <fieldset disabled={busy} className="grid min-w-0 gap-3">
          <label className="grid gap-1 text-sm font-medium">
            Keputusan
            <select
              name="decision"
              required
              value={decision}
              onChange={(event) => setDecision(event.target.value)}
              className={inputClass}
            >
              <option value="" disabled>
                Pilih keputusan
              </option>
              <option value="approved">Setujui pencairan simulasi</option>
              <option value="rejected">Tolak pengajuan</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Catatan untuk Mitra
            <textarea
              name="note"
              rows={2}
              minLength={5}
              maxLength={500}
              required
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Catatan ini muncul di riwayat pencairan Mitra."
              className={inputClass + " resize-y py-2"}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            <span className="flex items-center gap-1.5">
              <LockKeyhole size={14} aria-hidden="true" />
              Konfirmasi kata sandi Admin
            </span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={inputClass}
            />
          </label>
        </fieldset>
        {state && (
          <p
            role="status"
            className={
              state.ok ? "text-sm text-primary" : "text-sm text-destructive"
            }
          >
            {state.message}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
          <Button variant="outline" disabled={busy} onClick={close}>
            Batal
          </Button>
          <Button
            type="submit"
            pending={busy}
            disabled={!decision}
            variant={decision === "rejected" ? "destructive" : "primary"}
          >
            {decision === "approved"
              ? "Setujui pengajuan"
              : decision === "rejected"
                ? "Tolak pengajuan"
                : "Simpan keputusan"}
          </Button>
        </div>
      </form>
    </AdminConfirmDialog>
  );
}
