"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  Volume2,
  ArrowLeft,
  Award,
} from "lucide-react";
import AudioRecorder from "@/components/AudioRecorder";
import QuranReciterReader, { type Verse } from "@/components/QuranReciterReader";
import { RECITERS } from "@/lib/quran";

interface SessionItemData {
  id: string;
  surah_number: number;
  surah_name: string;
  ayah_start: number;
  ayah_end: number;
  verses: Verse[];
}

interface SessionData {
  id: string;
  code: string;
  title: string;
  surah_name: string | null;
  ayah_start: number | null;
  ayah_end: number | null;
  reciter_id: string;
  custom_text: string | null;
  instructions: string | null;
  teacher_audio_path: string | null;
  verses: Verse[];
}

interface SubmissionData {
  id: string;
  session_item_id: string | null;
  student_name: string;
  audio_path: string | null;
  note: string | null;
  status: "pending" | "excellent" | "validated" | "review_hifz" | "review_tajwid";
  teacher_feedback: string | null;
  teacher_audio_path: string | null;
  created_at: string;
}

const STATUS_BADGE: Record<
  SubmissionData["status"],
  { label: string; className: string }
> = {
  pending: {
    label: "En attente de l'Oustaz",
    className: "bg-stone-100 text-stone-700",
  },
  excellent: {
    label: "Excellent (Mumtaz) ★",
    className: "bg-emerald-100 text-emerald-800",
  },
  validated: {
    label: "Validé ✓",
    className: "bg-green-100 text-green-800",
  },
  review_hifz: {
    label: "À revoir (Mémorisation)",
    className: "bg-amber-100 text-amber-800",
  },
  review_tajwid: {
    label: "À revoir (Tajwid)",
    className: "bg-orange-100 text-orange-800",
  },
};

export default function StudentSessionPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const [session, setSession] = useState<SessionData | null>(null);
  const [items, setItems] = useState<SessionItemData[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [autoPlayNext, setAutoPlayNext] = useState(false);
  const [submissions, setSubmissions] = useState<SubmissionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [studentName, setStudentName] = useState("");
  const [studentWhatsapp, setStudentWhatsapp] = useState("");
  const [note, setNote] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const savedName = localStorage.getItem("oustaz_student_name") || "";
    const savedWa = localStorage.getItem("oustaz_student_whatsapp") || "";
    if (savedName) setStudentName(savedName);
    if (savedWa) setStudentWhatsapp(savedWa);

    const load = async () => {
      try {
        const query = savedName
          ? `?student=${encodeURIComponent(savedName)}`
          : "";
        const res = await fetch(`/api/sessions/${code}${query}`);
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = await res.json();
        setSession(data.session);
        const loadedItems: SessionItemData[] = data.items || [];
        setItems(loadedItems);
        if (loadedItems.length > 0) {
          setSelectedItemId(loadedItems[0].id);
        }
        setSubmissions(data.submissions || []);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [code]);

  const refreshSubmissions = async (name: string) => {
    if (!name.trim()) return;
    const res = await fetch(
      `/api/sessions/${code}?student=${encodeURIComponent(name.trim())}`
    );
    if (res.ok) {
      const data = await res.json();
      setSubmissions(data.submissions || []);
    }
  };

  const getItemStatus = (itemId: string): SubmissionData["status"] | null => {
    const itemSubs = submissions.filter(
      (s) => s.session_item_id === itemId || (!s.session_item_id && items.length === 1)
    );
    if (itemSubs.some((s) => s.status === "excellent")) return "excellent";
    if (itemSubs.some((s) => s.status === "validated")) return "validated";
    return itemSubs[0]?.status || null;
  };

  const masteredCount = items.filter((it) => {
    const st = getItemStatus(it.id);
    return st === "validated" || st === "excellent";
  }).length;

  const activeIndex = items.findIndex((it) => it.id === selectedItemId);
  const resolvedIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeItem = items[resolvedIndex] || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setErrorMsg(null);

    const trimmedName = studentName.trim();
    if (!trimmedName) {
      setErrorMsg("Veuillez entrer votre prénom.");
      return;
    }
    if (!audioBlob && !note.trim()) {
      setErrorMsg("Enregistrez votre récitation audio (ou écrivez un message).");
      return;
    }

    setSubmitting(true);
    try {
      localStorage.setItem("oustaz_student_name", trimmedName);
      if (studentWhatsapp.trim()) {
        localStorage.setItem("oustaz_student_whatsapp", studentWhatsapp.trim());
      }
      const fd = new FormData();
      fd.append("sessionId", session.id);
      if (activeItem) fd.append("sessionItemId", activeItem.id);
      fd.append("studentName", trimmedName);
      if (studentWhatsapp.trim()) {
        fd.append("studentWhatsapp", studentWhatsapp.trim());
      }
      if (note.trim()) fd.append("note", note.trim());
      if (audioBlob) {
        fd.append("audio", audioBlob, "recitation.webm");
      }

      const res = await fetch("/api/submissions", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Erreur lors de l'envoi");
      }

      setSubmittedSuccess(true);
      setNote("");
      setAudioBlob(null);
      await refreshSubmissions(trimmedName);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Impossible d'envoyer la récitation"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-stone-500">
        Chargement de la séance...
      </div>
    );
  }

  if (notFound || !session) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <AlertCircle className="mb-3 h-12 w-12 text-amber-600" />
        <h1 className="text-xl font-bold text-stone-900">Séance introuvable</h1>
        <p className="mt-2 text-sm text-stone-600">
          Vérifiez le lien ou le code envoyé par votre Oustaz.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  const reciterName =
    RECITERS.find((r) => r.id === session.reciter_id)?.name || "Récitateur";
  const progressPercent =
    items.length > 0 ? Math.round((masteredCount / items.length) * 100) : 0;

  return (
    <main className="animate-fade-up mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            <BookOpen className="h-3.5 w-3.5" />
            Séance #{session.code.toUpperCase()}
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-stone-900">
            {session.title}
          </h1>
          {activeItem && (
            <p className="mt-1 text-sm text-stone-600">
              {activeItem.surah_name} — Versets {activeItem.ayah_start} à{" "}
              {activeItem.ayah_end}
            </p>
          )}
        </div>
      </div>

      {/* Multi-Surah Parcours Progress & Selector */}
      {items.length > 1 && (
        <section className="mb-6 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <Award className="h-4 w-4 text-emerald-700" />
              Votre parcours ({items.length} sourates)
            </div>
            <span className="text-xs font-semibold text-emerald-800">
              {masteredCount} / {items.length} maîtrisée{masteredCount > 1 ? "s" : ""} ({progressPercent}%)
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100 mb-4">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {items.map((it, idx) => {
              const isSelected = activeItem?.id === it.id;
              const st = getItemStatus(it.id);
              const isMastered = st === "validated" || st === "excellent";
              const needsReview = st === "review_hifz" || st === "review_tajwid";

              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    setAutoPlayNext(false);
                    setSelectedItemId(it.id);
                    setSubmittedSuccess(false);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                      : isMastered
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-400"
                        : needsReview
                          ? "border-amber-300 bg-amber-50 text-amber-900 hover:border-amber-400"
                          : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300"
                  }`}
                >
                  <span>
                    {idx + 1}. {it.surah_name.split(" (")[0]} (v.{it.ayah_start}-{it.ayah_end})
                  </span>
                  {isMastered && <span>✓</span>}
                  {needsReview && !isSelected && <span>•</span>}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Instructions & Oustaz Audio Model */}
      {(session.instructions || session.teacher_audio_path) && (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
          {session.instructions && (
            <p className="text-sm text-emerald-950 leading-relaxed">
              <strong className="font-semibold">Consigne de l&apos;Oustaz :</strong>{" "}
              {session.instructions}
            </p>
          )}
          {session.teacher_audio_path && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <Volume2 className="h-4 w-4" />
                Audio modèle de l&apos;Oustaz :
              </span>
              <audio
                controls
                src={`/api/audio/${session.teacher_audio_path}`}
                className="h-9 max-w-full"
              />
            </div>
          )}
        </div>
      )}

      {/* Quran Reader with Verse-by-Verse Reciter & Hifz Mode */}
      {activeItem && activeItem.verses.length > 0 && (
        <div className="mb-6">
          <QuranReciterReader
            key={activeItem.id}
            verses={activeItem.verses}
            surahNumber={activeItem.surah_number}
            surahName={activeItem.surah_name}
            reciterName={reciterName}
            autoPlay={autoPlayNext}
            onSurahEnded={
              resolvedIndex + 1 < items.length
                ? () => {
                    setAutoPlayNext(true);
                    setSelectedItemId(items[resolvedIndex + 1].id);
                  }
                : undefined
            }
            onPrevSurah={
              resolvedIndex > 0
                ? () => {
                    setAutoPlayNext(false);
                    setSelectedItemId(items[resolvedIndex - 1].id);
                  }
                : undefined
            }
            onNextSurah={
              resolvedIndex + 1 < items.length
                ? () => {
                    setAutoPlayNext(false);
                    setSelectedItemId(items[resolvedIndex + 1].id);
                  }
                : undefined
            }
          />
        </div>
      )}

      {/* Custom Text if any */}
      {session.custom_text && (
        <div className="mb-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p className="whitespace-pre-wrap text-base text-stone-800 leading-relaxed">
            {session.custom_text}
          </p>
        </div>
      )}

      {/* Student Submission Form */}
      <section className="mb-8 rounded-3xl border border-stone-200 bg-white p-5 sm:p-7 shadow-sm">
        <h2 className="text-lg font-bold text-stone-900">
          Envoyer ma récitation
          {activeItem ? ` — ${activeItem.surah_name.split(" (")[0]}` : ""}
        </h2>
        <p className="mt-1 text-xs text-stone-500">
          Écoutez le récitateur verset par verset ci-dessus si besoin, puis
          enregistrez votre voix.
        </p>

        {submittedSuccess && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              BarakAllahu fik ! Votre récitation a bien été envoyée à votre
              Oustaz.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1.5">
                Votre Prénom *
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                onBlur={() => refreshSubmissions(studentName)}
                placeholder="Ex : Bilal, Amina..."
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1.5">
                Numéro WhatsApp (pour la notification)
              </label>
              <input
                type="tel"
                value={studentWhatsapp}
                onChange={(e) => setStudentWhatsapp(e.target.value)}
                placeholder="Ex : +221 77 123 45 67"
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1.5">
              Enregistrement vocal
            </label>
            <AudioRecorder onRecordingComplete={setAudioBlob} />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1.5">
              Note ou question pour l&apos;Oustaz (optionnel)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex : J'ai eu du mal sur le verset 4..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 py-3.5 text-sm font-semibold text-white shadow hover:bg-emerald-800 disabled:opacity-60 transition cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Envoi en cours..." : "Envoyer ma récitation"}
          </button>
        </form>
      </section>

      {/* Student's Previous Submissions & Oustaz Feedback */}
      {submissions.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-stone-600">
            Mes envois & retours de l&apos;Oustaz
          </h3>
          {submissions.map((sub) => {
            const badge = STATUS_BADGE[sub.status] || STATUS_BADGE.pending;
            const itemObj = items.find((it) => it.id === sub.session_item_id);
            return (
              <div
                key={sub.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(sub.created_at).toLocaleString("fr-FR")}
                    {itemObj && (
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 font-medium text-stone-700">
                        {itemObj.surah_name.split(" (")[0]} (v.{itemObj.ayah_start}-{itemObj.ayah_end})
                      </span>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>

                {sub.audio_path && (
                  <audio
                    controls
                    src={`/api/audio/${sub.audio_path}`}
                    className="mt-3 h-9 w-full"
                  />
                )}

                {sub.note && (
                  <p className="mt-2 text-xs text-stone-600">
                    <strong>Ma note :</strong> {sub.note}
                  </p>
                )}

                {(sub.teacher_feedback || sub.teacher_audio_path) && (
                  <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                    <p className="text-xs font-bold text-emerald-900">
                      Correction de l&apos;Oustaz :
                    </p>
                    {sub.teacher_feedback && (
                      <p className="mt-1 text-sm text-emerald-950">
                        {sub.teacher_feedback}
                      </p>
                    )}
                    {sub.teacher_audio_path && (
                      <audio
                        controls
                        src={`/api/audio/${sub.teacher_audio_path}`}
                        className="mt-2 h-8 w-full"
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </main>
  );
}
