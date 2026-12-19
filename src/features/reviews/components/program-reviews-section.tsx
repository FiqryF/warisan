"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  REVIEW_MAX_COMMENT_CHARS,
  type ProgramReviewItem,
  type ProgramReviewsSummary,
} from "../schemas";

interface ProgramReviewsSectionProps {
  readonly initialSummary: ProgramReviewsSummary;
}

export function ProgramReviewsSection({
  initialSummary,
}: ProgramReviewsSectionProps) {
  const [summary, setSummary] = useState<ProgramReviewsSummary>(initialSummary);
  const [selectedBookingId, setSelectedBookingId] = useState(
    initialSummary.eligible_booking_ids[0] ?? "",
  );
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedBookingId) return;
    setSubmitting(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: selectedBookingId,
          rating,
          comment: comment.trim(),
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: {
          id: string;
          rating: number;
          comment: string;
          status: string;
          status_label: string;
          created_at: string;
        };
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.success || !json.data) {
        setErrorMsg(
          json?.error?.message ?? "Ulasan tidak dapat dikirim saat ini.",
        );
        return;
      }

      const created: ProgramReviewItem = {
        id: json.data.id,
        rating: json.data.rating,
        comment: json.data.comment,
        status: json.data.status,
        status_label: json.data.status_label,
        reviewer_name: "Anda",
        is_own: true,
        created_at: json.data.created_at,
      };

      const remaining = summary.eligible_booking_ids.filter(
        (id) => id !== selectedBookingId,
      );
      setSummary((prev) => ({
        ...prev,
        eligible_booking_ids: remaining,
        own_reviews: [created, ...prev.own_reviews],
      }));
      setSelectedBookingId(remaining[0] ?? "");
      setComment("");
      setNotice(
        "Ulasan Anda berhasil disimpan dan menunggu moderasi sebelum dipublikasikan.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat mengirim ulasan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="ulasan-kegiatan-heading"
      className="grid min-w-0 gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="ulasan-kegiatan-heading"
          className="font-display text-xl font-extrabold text-primary"
        >
          Ulasan &amp; Penilaian Peserta
        </h2>
        {summary.average_rating !== null ? (
          <Badge className="bg-amber-100 text-amber-950">
            <Star size={13} aria-hidden="true" className="mr-1" />
            {summary.average_rating} / 5 ({summary.review_count} ulasan
            terpublikasi)
          </Badge>
        ) : (
          <Badge>Belum ada penilaian</Badge>
        )}
      </div>

      {notice && (
        <output className="block rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-950">
          {notice}
        </output>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {summary.eligible_booking_ids.length > 0 ? (
        <Card className="grid gap-3 bg-surface-sage p-5">
          <h3 className="font-display text-base font-bold text-primary">
            Tulis Ulasan Partisipasi Anda
          </h3>
          <p className="text-xs text-muted-foreground">
            Kehadiran Anda pada kegiatan ini telah terverifikasi. Ulasan akan
            melalui status moderasi sebelum tampil di publik.
          </p>
          <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-3">
            <fieldset className="flex flex-wrap items-center gap-2">
              <legend className="mb-1 text-xs font-semibold text-foreground">
                Rating (1 sampai 5)
              </legend>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-pressed={rating === star}
                  onClick={() => setRating(star)}
                  className={
                    rating === star
                      ? "ui-focus inline-flex min-h-10 items-center gap-1 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
                      : "ui-focus inline-flex min-h-10 items-center gap-1 rounded-full border border-border bg-background px-3.5 text-xs font-semibold text-foreground hover:border-primary"
                  }
                >
                  <Star size={12} aria-hidden="true" />
                  <span>{star}</span>
                </button>
              ))}
            </fieldset>

            <label className="grid gap-1 text-xs font-semibold text-foreground">
              <span>
                Komentar Ulasan (5–{REVIEW_MAX_COMMENT_CHARS} karakter)
              </span>
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={REVIEW_MAX_COMMENT_CHARS}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Bagikan pengalaman belajar budaya Anda selama mengikuti kegiatan ini."
                className="ui-focus rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal text-foreground"
              />
            </label>

            <div>
              <button
                type="submit"
                disabled={submitting || comment.trim().length < 5}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? "Mengirim Ulasan..." : "Kirim Ulasan"}
              </button>
            </div>
          </form>
        </Card>
      ) : (
        <p className="text-xs text-muted-foreground">
          Hanya peserta dengan kehadiran selesai terverifikasi yang dapat
          mengirimkan ulasan untuk kegiatan ini.
        </p>
      )}

      {summary.own_reviews.some((r) => r.status !== "published") && (
        <div className="grid gap-2">
          <p className="text-xs font-semibold text-primary">
            Ulasan Anda (Dalam Antrean Moderasi)
          </p>
          {summary.own_reviews
            .filter((r) => r.status !== "published")
            .map((rev) => (
              <Card key={rev.id} className="grid gap-1.5 bg-surface-sage p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Badge className="bg-amber-100 text-amber-950">
                    {rev.status_label}
                  </Badge>
                  <span className="font-semibold text-foreground">
                    Rating {rev.rating} / 5
                  </span>
                </div>
                {rev.comment && (
                  <p className="text-sm text-foreground">{rev.comment}</p>
                )}
              </Card>
            ))}
        </div>
      )}

      {summary.items.length === 0 ? (
        <Card className="bg-background p-5 text-sm text-muted-foreground">
          Belum ada ulasan terpublikasi untuk kegiatan ini.
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {summary.items.map((rev) => (
            <Card key={rev.id} className="grid gap-1.5 bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">
                  {rev.reviewer_name}
                </span>
                <Badge className="bg-amber-100 text-amber-950">
                  {rev.rating} / 5
                </Badge>
              </div>
              {rev.comment && (
                <p className="text-sm leading-6 text-foreground">
                  {rev.comment}
                </p>
              )}
              <span className="text-[11px] text-muted-foreground">
                {new Date(rev.created_at).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
