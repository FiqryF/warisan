"use client";

import { useState, type SubmitEvent } from "react";
import { CheckCircle2, FileText, ShieldAlert } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

interface AdminPartnerItem {
  readonly partner_id: string;
  readonly owner_name: string;
  readonly name: string;
  readonly type: string;
  readonly description: string;
  readonly region: string;
  readonly expertise: string;
  readonly is_demo: boolean;
  readonly partner_status: string;
  readonly partner_status_label: string;
  readonly latest_verification: {
    readonly id: string;
    readonly status: string;
    readonly has_document: boolean;
    readonly created_at: string;
  } | null;
}

export function AdminPartnersManager({
  initialItems,
}: Readonly<{ initialItems: readonly AdminPartnerItem[] }>) {
  const [items, setItems] = useState<AdminPartnerItem[]>([...initialItems]);
  const [selected, setSelected] = useState<AdminPartnerItem | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject" | "suspend">(
    "approve",
  );
  const [reason, setReason] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleOpenDoc(verificationId: string) {
    setErrorMsg(null);
    const res = await fetch(
      `/api/v1/admin/verifications/${verificationId}/decision`,
      { cache: "no-store" },
    );
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { signed_url: string };
      error?: { message?: string };
    } | null;
    if (!res.ok || !json?.success || !json.data?.signed_url) {
      setErrorMsg(json?.error?.message ?? "Dokumen privat gagal dibuka.");
      return;
    }
    globalThis.open(json.data.signed_url, "_blank", "noopener,noreferrer");
  }

  async function handleDecision(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected?.latest_verification) return;
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/v1/admin/verifications/${selected.latest_verification.id}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            reason,
            reauth_password: reauthPassword,
          }),
        },
      );
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { partner_status: string; verification_status: string };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success || !json.data) {
        setErrorMsg(json?.error?.message ?? "Keputusan verifikasi gagal.");
        return;
      }
      const nextP = json.data.partner_status;
      const nextV = json.data.verification_status;
      setItems((prev) =>
        prev.map((p) =>
          p.partner_id === selected.partner_id
            ? {
                ...p,
                partner_status: nextP,
                partner_status_label: nextP,
                latest_verification: p.latest_verification
                  ? { ...p.latest_verification, status: nextV }
                  : null,
              }
            : p,
        ),
      );
      setNotice(
        `Keputusan atomik "${decision}" untuk "${selected.name}" berhasil disimpan, audit tercatat, dan notifikasi dikirim.`,
      );
      setSelected(null);
      setReason("");
      setReauthPassword("");
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan keputusan verifikasi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {errorMsg}
        </p>
      )}
      {notice && (
        <output className="flex items-center gap-2 rounded-lg border border-primary/30 bg-surface-sage p-3 text-sm text-primary">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{notice}</span>
        </output>
      )}

      {selected?.latest_verification && (
        <Card className="grid gap-4 border-primary/40 bg-surface-sage p-5">
          <div className="flex items-center gap-2 text-primary">
            <ShieldAlert size={18} aria-hidden="true" />
            <h2 className="font-display text-base font-bold">
              Keputusan Verifikasi Mitra: {selected.name}
            </h2>
          </div>
          <form onSubmit={(e) => void handleDecision(e)} className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <label htmlFor="partner-dec" className="text-xs font-semibold">
                  Keputusan
                </label>
                <select
                  id="partner-dec"
                  value={decision}
                  onChange={(e) =>
                    setDecision(
                      e.target.value as "approve" | "reject" | "suspend",
                    )
                  }
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {selected.latest_verification.status === "pending" && (
                    <>
                      <option value="approve">
                        Setujui &amp; Promosikan ke Partner Terverifikasi
                      </option>
                      <option value="reject">Tolak Pengajuan</option>
                    </>
                  )}
                  {selected.partner_status === "verified" && (
                    <option value="suspend">Tangguhkan Mitra</option>
                  )}
                </select>
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="partner-reauth"
                  className="text-xs font-semibold"
                >
                  Konfirmasi Kata Sandi Admin (Reauthentication)
                </label>
                <input
                  id="partner-reauth"
                  type="password"
                  required
                  minLength={6}
                  value={reauthPassword}
                  onChange={(e) => setReauthPassword(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
            </div>
            <div className="grid gap-1">
              <label htmlFor="partner-reason" className="text-xs font-semibold">
                Alasan Keputusan (dikirim ke pemohon &amp; dicatat di audit log)
              </label>
              <input
                id="partner-reason"
                required
                minLength={5}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={busy}
                className="ui-focus min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Memproses..." : "Simpan Keputusan Atomik"}
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="ui-focus min-h-11 rounded-full border border-border bg-background px-5 text-sm font-semibold"
              >
                Batal
              </button>
            </div>
          </form>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState title="Belum ada data mitra atau pengajuan">
          <p>
            Pengajuan Mitra Budaya dari pengguna akan tampil pada antrean ini.
          </p>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {items.map((p) => (
            <li key={p.partner_id}>
              <Card className="grid gap-2 bg-background p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-surface-sage text-primary">
                        {p.partner_status_label}
                      </Badge>
                      {p.is_demo && (
                        <Badge className="border border-border bg-background text-muted-foreground">
                          Mitra Demonstrasi
                        </Badge>
                      )}
                      <span className="stitch-mono text-xs text-muted-foreground">
                        {p.type} · {p.region} · {p.expertise}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-primary">
                      {p.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Pemohon: {p.owner_name}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {p.latest_verification?.has_document && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleOpenDoc(p.latest_verification!.id)
                        }
                        className="ui-focus inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold text-foreground hover:border-primary"
                      >
                        <FileText size={13} aria-hidden="true" />
                        Tinjau Dokumen (60 dtk)
                      </button>
                    )}
                    {p.latest_verification && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(p);
                          setDecision(
                            p.latest_verification?.status === "pending"
                              ? "approve"
                              : "suspend",
                          );
                        }}
                        className="ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground"
                      >
                        {p.latest_verification.status === "pending"
                          ? "Tinjau & Putuskan"
                          : "Kelola Status"}
                      </button>
                    )}
                  </div>
                </div>
                {p.description && (
                  <p className="text-xs text-foreground">{p.description}</p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
