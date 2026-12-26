"use client";

import { useState, type SubmitEvent } from "react";
import { BookOpen, Plus, Search, Send } from "lucide-react";
import {
  PartnerConfirmDialog,
  PartnerEmptyPanel,
  PartnerFeedbackBanner,
  PartnerStatusBadge,
} from "./partner-ui";

interface CultureOption {
  readonly id: string;
  readonly name: string;
}

interface PartnerCourseItem {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly difficulty: string;
  readonly status: string;
  readonly status_label: string;
  readonly culture_name: string;
  readonly lessons: readonly {
    readonly id: string;
    readonly title: string;
    readonly sort_order: number;
    readonly has_quiz: boolean;
  }[];
}

const DIFFICULTY_LABELS = new Map<string, string>([
  ["beginner", "Pemula"],
  ["intermediate", "Menengah"],
  ["advanced", "Lanjutan"],
]);

export function PartnerLearningWorkspace({
  initialItems,
  cultures,
}: Readonly<{
  initialItems: readonly PartnerCourseItem[];
  cultures: readonly CultureOption[];
}>) {
  const [items, setItems] = useState<PartnerCourseItem[]>([...initialItems]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);

  const [cultureId, setCultureId] = useState(cultures[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState<
    "beginner" | "intermediate" | "advanced"
  >("beginner");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonContent, setLessonContent] = useState("");
  const [prompt, setPrompt] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState("");

  const [pendingAction, setPendingAction] = useState<{
    id: string;
    title: string;
    action: "submit_review" | "archive";
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = items.filter((course) => {
    if (statusFilter !== "all" && course.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      course.title.toLowerCase().includes(q) ||
      course.culture_name.toLowerCase().includes(q)
    );
  });

  async function refreshList() {
    const res = await fetch("/api/v1/partner/learning", { cache: "no-store" });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { items: PartnerCourseItem[] };
    } | null;
    if (json?.success && json.data) {
      setItems(json.data.items);
    }
  }

  async function handleCreate(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    const options = [optionA, optionB, optionC]
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const res = await fetch("/api/v1/partner/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          culture_id: cultureId,
          title,
          description,
          difficulty,
          lesson_title: lessonTitle,
          lesson_content: lessonContent,
          passing_score: 70,
          questions: [
            {
              prompt,
              options,
              correct_index: correctIndex,
              explanation,
            },
          ],
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Draf materi gagal disimpan.");
        return;
      }
      await refreshList();
      setShowForm(false);
      setTitle("");
      setDescription("");
      setLessonTitle("");
      setLessonContent("");
      setPrompt("");
      setOptionA("");
      setOptionB("");
      setOptionC("");
      setExplanation("");
      setNotice(
        "Draf materi pembelajaran dan soal latihan berhasil disimpan. Kunci jawaban tersimpan aman di server.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan materi pembelajaran.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAction(id: string, action: "submit_review" | "archive") {
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/partner/learning/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Gagal memperbarui status materi.");
        return;
      }
      await refreshList();
      setNotice(
        action === "submit_review"
          ? "Materi berhasil diajukan ke antrean moderasi Admin."
          : "Materi berhasil diarsipkan.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui status materi.");
    } finally {
      setBusy(false);
      setPendingAction(null);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="partner-toolbar">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari materi pembelajaran"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau budaya..."
              className="partner-input pl-9"
            />
          </div>
          <select
            aria-label="Filter status materi"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="partner-select w-auto min-w-[160px]"
          >
            <option value="all">Semua Status</option>
            <option value="draft">Draf</option>
            <option value="pending_review">Menunggu Moderasi</option>
            <option value="published">Dipublikasikan</option>
            <option value="rejected">Perlu Revisi</option>
            <option value="archived">Diarsipkan</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="ui-focus partner-btn-primary"
        >
          <Plus size={16} aria-hidden="true" />
          <span>{showForm ? "Tutup Editor" : "Buat Draf Materi"}</span>
        </button>
      </div>

      {errorMsg && (
        <PartnerFeedbackBanner
          tone="error"
          message={errorMsg}
          onDismiss={() => setErrorMsg(null)}
        />
      )}
      {notice && (
        <PartnerFeedbackBanner
          tone="success"
          message={notice}
          onDismiss={() => setNotice(null)}
        />
      )}

      {showForm && (
        <div className="partner-panel partner-panel-body">
          <header className="grid gap-1 border-b border-border pb-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Editor Draf Kursus, Pelajaran &amp; Latihan
            </h2>
            <p className="text-xs text-muted-foreground">
              Pembuatan materi baru tidak mengubah progres maupun pencapaian
              belajar peserta yang sudah ada.
            </p>
          </header>

          <form onSubmit={(e) => void handleCreate(e)} className="grid gap-5">
            <div className="partner-form-section">
              <p className="partner-form-section-title">1. Informasi Modul</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="partner-field">
                  <label htmlFor="learn-title" className="partner-field-label">
                    Judul Kursus / Modul Bahasa
                  </label>
                  <input
                    id="learn-title"
                    required
                    minLength={4}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="learn-culture"
                    className="partner-field-label"
                  >
                    Budaya Terkait
                  </label>
                  <select
                    id="learn-culture"
                    value={cultureId}
                    onChange={(e) => setCultureId(e.target.value)}
                    className="partner-select"
                  >
                    {cultures.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="partner-field">
                  <label htmlFor="learn-diff" className="partner-field-label">
                    Tingkat Kesulitan
                  </label>
                  <select
                    id="learn-diff"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(
                        e.target.value as
                          "beginner" | "intermediate" | "advanced",
                      )
                    }
                    className="partner-select"
                  >
                    <option value="beginner">Pemula</option>
                    <option value="intermediate">Menengah</option>
                    <option value="advanced">Lanjutan</option>
                  </select>
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="learn-lesson-title"
                    className="partner-field-label"
                  >
                    Judul Pelajaran Pertama
                  </label>
                  <input
                    id="learn-lesson-title"
                    required
                    minLength={4}
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    className="partner-input"
                  />
                </div>
              </div>
              <div className="partner-field">
                <label htmlFor="learn-desc" className="partner-field-label">
                  Deskripsi Kursus (min. 20 karakter)
                </label>
                <textarea
                  id="learn-desc"
                  required
                  minLength={20}
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="partner-textarea"
                />
              </div>
              <div className="partner-field">
                <label htmlFor="learn-content" className="partner-field-label">
                  Materi &amp; Kosakata Pelajaran (min. 30 karakter)
                </label>
                <textarea
                  id="learn-content"
                  required
                  minLength={30}
                  rows={3}
                  value={lessonContent}
                  onChange={(e) => setLessonContent(e.target.value)}
                  className="partner-textarea"
                />
              </div>
            </div>

            <fieldset className="partner-form-section rounded-lg border border-border bg-surface-warm/60 p-4">
              <legend className="px-2 text-sm font-bold text-primary">
                2. Soal Latihan Tervalidasi (Pilihan Ganda)
              </legend>
              <div className="partner-field">
                <label htmlFor="learn-q-prompt" className="partner-field-label">
                  Pertanyaan
                </label>
                <input
                  id="learn-q-prompt"
                  required
                  minLength={5}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="partner-input"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="partner-field">
                  <label htmlFor="learn-opt-a" className="partner-field-label">
                    Pilihan 1
                  </label>
                  <input
                    id="learn-opt-a"
                    required
                    value={optionA}
                    onChange={(e) => setOptionA(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label htmlFor="learn-opt-b" className="partner-field-label">
                    Pilihan 2
                  </label>
                  <input
                    id="learn-opt-b"
                    required
                    value={optionB}
                    onChange={(e) => setOptionB(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label htmlFor="learn-opt-c" className="partner-field-label">
                    Pilihan 3 (Opsional)
                  </label>
                  <input
                    id="learn-opt-c"
                    value={optionC}
                    onChange={(e) => setOptionC(e.target.value)}
                    className="partner-input"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="partner-field">
                  <label
                    htmlFor="learn-correct"
                    className="partner-field-label"
                  >
                    Kunci Jawaban Benar
                  </label>
                  <select
                    id="learn-correct"
                    value={correctIndex}
                    onChange={(e) => setCorrectIndex(Number(e.target.value))}
                    className="partner-select"
                  >
                    <option value={0}>Pilihan 1</option>
                    <option value={1}>Pilihan 2</option>
                    {optionC.trim() && <option value={2}>Pilihan 3</option>}
                  </select>
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="learn-explain"
                    className="partner-field-label"
                  >
                    Penjelasan Jawaban
                  </label>
                  <input
                    id="learn-explain"
                    required
                    minLength={5}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    className="partner-input"
                  />
                </div>
              </div>
            </fieldset>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <button
                type="submit"
                disabled={busy}
                className="ui-focus partner-btn-primary"
              >
                {busy ? "Menyimpan..." : "Simpan Draf Materi"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowForm(false)}
                className="ui-focus partner-btn-secondary"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {filtered.length === 0 ? (
        <PartnerEmptyPanel
          icon={<BookOpen size={20} />}
          title="Belum ada materi pembelajaran milik Anda"
          description="Susun kursus, pelajaran, dan soal latihan bahasa daerah untuk ditinjau sebelum dipublikasikan."
          action={
            items.length === 0 && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="ui-focus partner-btn-primary partner-btn-sm"
              >
                <Plus size={14} aria-hidden="true" />
                Buat Materi Pertama
              </button>
            )
          }
        />
      ) : (
        <ul className="grid gap-3" role="list">
          {filtered.map((course) => (
            <li
              key={course.id}
              className="partner-panel partner-panel-body gap-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="grid min-w-0 gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <PartnerStatusBadge
                      status={course.status}
                      labelOverride={course.status_label}
                    />
                    <span className="partner-badge partner-badge-info">
                      {DIFFICULTY_LABELS.get(course.difficulty) ??
                        course.difficulty}
                    </span>
                    <span className="partner-mono text-[11px] text-muted-foreground">
                      {course.culture_name}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {course.title}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(course.status === "draft" ||
                    course.status === "rejected") && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setPendingAction({
                          id: course.id,
                          title: course.title,
                          action: "submit_review",
                        })
                      }
                      className="ui-focus partner-btn-primary partner-btn-sm"
                    >
                      <Send size={13} aria-hidden="true" />
                      Ajukan Moderasi
                    </button>
                  )}
                  {course.status !== "archived" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setPendingAction({
                          id: course.id,
                          title: course.title,
                          action: "archive",
                        })
                      }
                      className="ui-focus partner-btn-danger partner-btn-sm"
                    >
                      Arsipkan
                    </button>
                  )}
                </div>
              </div>
              {course.description && (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {course.description}
                </p>
              )}
              <p className="inline-flex items-center gap-1.5 border-t border-border pt-2.5 text-xs text-muted-foreground">
                <BookOpen
                  size={13}
                  className="text-primary"
                  aria-hidden="true"
                />
                {course.lessons.length} pelajaran terdaftar
              </p>
            </li>
          ))}
        </ul>
      )}

      <PartnerConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.action === "archive"
            ? "Arsipkan materi pembelajaran?"
            : "Ajukan materi untuk moderasi?"
        }
        description={
          pendingAction?.action === "archive"
            ? `"${pendingAction.title}" tidak akan tampil di katalog belajar peserta setelah diarsipkan.`
            : `"${pendingAction?.title ?? ""}" akan dikirim ke antrean moderasi Admin WARISAN.`
        }
        confirmLabel={
          pendingAction?.action === "archive" ? "Ya, Arsipkan" : "Ya, Ajukan"
        }
        tone={pendingAction?.action === "archive" ? "danger" : "primary"}
        busy={busy}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction) {
            void handleAction(pendingAction.id, pendingAction.action);
          }
        }}
      />
    </div>
  );
}
