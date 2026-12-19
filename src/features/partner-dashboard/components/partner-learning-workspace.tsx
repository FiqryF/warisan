"use client";

import { useState, type SubmitEvent } from "react";
import { BookOpen, CheckCircle2, Plus, Send } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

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

export function PartnerLearningWorkspace({
  initialItems,
  cultures,
}: Readonly<{
  initialItems: readonly PartnerCourseItem[];
  cultures: readonly CultureOption[];
}>) {
  const [items, setItems] = useState<PartnerCourseItem[]>([...initialItems]);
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

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        "Draf materi pembelajaran dan kuis tervalidasi berhasil disimpan. Kunci jawaban tersimpan aman di server.",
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
          ? "Materi diajukan untuk moderasi Admin WARISAN."
          : "Materi berhasil diarsipkan.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui status materi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Materi baru menggunakan struktur kursus, pelajaran, dan kuis Phase 7.7
          tanpa mengubah progres peserta existing maupun aturan XP/streak.
        </p>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          <Plus size={16} aria-hidden="true" />
          <span>{showForm ? "Tutup Editor" : "Buat Draf Materi"}</span>
        </button>
      </div>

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

      {showForm && (
        <Card className="grid gap-4 bg-surface-sage p-5">
          <h2 className="font-display text-lg font-bold text-primary">
            Editor Draf Kursus, Pelajaran, &amp; Latihan
          </h2>
          <form onSubmit={(e) => void handleCreate(e)} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1">
                <label htmlFor="learn-title" className="text-sm font-semibold">
                  Judul Kursus / Modul Bahasa
                </label>
                <input
                  id="learn-title"
                  required
                  minLength={4}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="learn-culture"
                  className="text-sm font-semibold"
                >
                  Budaya Terkait
                </label>
                <select
                  id="learn-culture"
                  value={cultureId}
                  onChange={(e) => setCultureId(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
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
              <div className="grid gap-1">
                <label htmlFor="learn-diff" className="text-sm font-semibold">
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="beginner">Pemula</option>
                  <option value="intermediate">Menengah</option>
                  <option value="advanced">Lanjutan</option>
                </select>
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="learn-lesson-title"
                  className="text-sm font-semibold"
                >
                  Judul Pelajaran Pertama
                </label>
                <input
                  id="learn-lesson-title"
                  required
                  minLength={4}
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-1">
              <label htmlFor="learn-desc" className="text-sm font-semibold">
                Deskripsi Kursus (min. 20 karakter)
              </label>
              <textarea
                id="learn-desc"
                required
                minLength={20}
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="ui-focus rounded-lg border border-input bg-background p-3 text-sm"
              />
            </div>

            <div className="grid gap-1">
              <label htmlFor="learn-content" className="text-sm font-semibold">
                Materi &amp; Kosakata Pelajaran (min. 30 karakter)
              </label>
              <textarea
                id="learn-content"
                required
                minLength={30}
                rows={3}
                value={lessonContent}
                onChange={(e) => setLessonContent(e.target.value)}
                className="ui-focus rounded-lg border border-input bg-background p-3 text-sm"
              />
            </div>

            <fieldset className="grid gap-3 rounded-xl border border-border bg-background p-4">
              <legend className="px-2 text-sm font-bold text-primary">
                Soal Latihan Tervalidasi (Pilihan Ganda)
              </legend>
              <div className="grid gap-1">
                <label
                  htmlFor="learn-q-prompt"
                  className="text-xs font-semibold"
                >
                  Pertanyaan
                </label>
                <input
                  id="learn-q-prompt"
                  required
                  minLength={5}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="grid gap-1">
                  <label
                    htmlFor="learn-opt-a"
                    className="text-xs font-semibold"
                  >
                    Pilihan 1
                  </label>
                  <input
                    id="learn-opt-a"
                    required
                    value={optionA}
                    onChange={(e) => setOptionA(e.target.value)}
                    className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                </div>
                <div className="grid gap-1">
                  <label
                    htmlFor="learn-opt-b"
                    className="text-xs font-semibold"
                  >
                    Pilihan 2
                  </label>
                  <input
                    id="learn-opt-b"
                    required
                    value={optionB}
                    onChange={(e) => setOptionB(e.target.value)}
                    className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                </div>
                <div className="grid gap-1">
                  <label
                    htmlFor="learn-opt-c"
                    className="text-xs font-semibold"
                  >
                    Pilihan 3 (Opsional)
                  </label>
                  <input
                    id="learn-opt-c"
                    value={optionC}
                    onChange={(e) => setOptionC(e.target.value)}
                    className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1">
                  <label
                    htmlFor="learn-correct"
                    className="text-xs font-semibold"
                  >
                    Kunci Jawaban Benar
                  </label>
                  <select
                    id="learn-correct"
                    value={correctIndex}
                    onChange={(e) => setCorrectIndex(Number(e.target.value))}
                    className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value={0}>Pilihan 1</option>
                    <option value={1}>Pilihan 2</option>
                    {optionC.trim() && <option value={2}>Pilihan 3</option>}
                  </select>
                </div>
                <div className="grid gap-1">
                  <label
                    htmlFor="learn-explain"
                    className="text-xs font-semibold"
                  >
                    Penjelasan Jawaban
                  </label>
                  <input
                    id="learn-explain"
                    required
                    minLength={5}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                </div>
              </div>
            </fieldset>

            <div>
              <button
                type="submit"
                disabled={busy}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Menyimpan..." : "Simpan Draf Materi"}
              </button>
            </div>
          </form>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState title="Belum ada materi pembelajaran milik Anda">
          <p>
            Susun kursus, pelajaran, dan kuis bahasa daerah Anda untuk ditinjau
            sebelum dipublikasikan ke peserta.
          </p>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {items.map((course) => (
            <li key={course.id}>
              <Card className="grid gap-2 bg-background p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-surface-sage text-primary">
                        {course.status_label}
                      </Badge>
                      <span className="stitch-mono text-xs text-muted-foreground">
                        {course.culture_name} · {course.difficulty}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-primary">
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
                          void handleAction(course.id, "submit_review")
                        }
                        className="ui-focus inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                      >
                        <Send size={13} aria-hidden="true" />
                        Ajukan Moderasi
                      </button>
                    )}
                    {course.status !== "archived" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleAction(course.id, "archive")}
                        className="ui-focus inline-flex min-h-10 items-center rounded-full border border-border px-4 text-xs font-semibold text-foreground"
                      >
                        Arsipkan
                      </button>
                    )}
                  </div>
                </div>
                {course.description && (
                  <p className="text-sm text-foreground">
                    {course.description}
                  </p>
                )}
                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <BookOpen size={13} aria-hidden="true" />
                  {course.lessons.length} pelajaran terdaftar (kunci kuis
                  terlindungi server-side)
                </p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
