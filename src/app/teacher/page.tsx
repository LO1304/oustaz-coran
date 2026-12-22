"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  LogOut,
  Lock,
  BookOpen,
  MessageSquare,
  Send,
  X,
  Award,
} from "lucide-react";
import AudioRecorder from "@/components/AudioRecorder";

interface SurahOption {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
}

interface ReciterOption {
  id: string;
  name: string;
  style: string;
}

interface ParcoursDraftItem {
  surahNumber: number;
  surahLabel: string;
  ayahStart: number;
  ayahEnd: number;
}

interface SessionItemDetail {
  id: string;
  surah_number: number;
  surah_name: string;
  ayah_start: number;
  ayah_end: number;
}

interface SessionItem {
  id: string;
  code: string;
  title: string;
  surah_name: string | null;
  ayah_start: number | null;
  ayah_end: number | null;
  reciter_id: string;
  created_at: string;
  submission_count: number;
  pending_count: number;
  item_count?: number;
  mastered_count?: number;
}

interface SubmissionItem {
  id: string;
  session_item_id: string | null;
  student_name: string;
  student_whatsapp: string | null;
  audio_path: string | null;
  note: string | null;
  status: "pending" | "excellent" | "validated" | "review_hifz" | "review_tajwid";
  teacher_feedback: string | null;
  teacher_audio_path: string | null;
  created_at: string;
}

export default function TeacherPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  const [surahs, setSurahs] = useState<SurahOption[]>([]);
  const [reciters, setReciters] = useState<ReciterOption[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<SessionItemDetail[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [surahNumber, setSurahNumber] = useState<number>(67);
  const [ayahStart, setAyahStart] = useState<number>(1);
  const [ayahEnd, setAyahEnd] = useState<number>(5);
  const [rangeStart, setRangeStart] = useState<number>(87);
  const [rangeEnd, setRangeEnd] = useState<number>(114);
  const [parcoursItems, setParcoursItems] = useState<ParcoursDraftItem[]>([]);
  const [riwaya, setRiwaya] = useState<"warsh" | "hafs">("warsh");
  const [reciterId, setReciterId] = useState<string>("warsh.darou_minane");
  const [title, setTitle] = useState("");
  const [assignedStudent, setAssignedStudent] = useState("");
  const [instructions, setInstructions] = useState("");
  const [customText, setCustomText] = useState("");
  const [teacherAudio, setTeacherAudio] = useState<Blob | null>(null);
  const [creating, setCreating] = useState(false);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [feedbackAudioMap, setFeedbackAudioMap] = useState<
    Record<string, Blob | null>
  >({});
  const [savingReviewId, setSavingReviewId] = useState<string | null>(null);

  useEffect(() => {
    const check = async () => {
      const res = await fetch("/api/auth");
      const data = await res.json();
      setIsAuthenticated(Boolean(data.authenticated));
      setAuthChecked(true);
    };
    check();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadInitialData();
  }, [isAuthenticated]);

  const loadInitialData = async () => {
    const [qRes, sRes] = await Promise.all([
      fetch("/api/quran"),
      fetch("/api/sessions"),
    ]);
    if (qRes.ok) {
      const qData = await qRes.json();
      setSurahs(qData.surahs || []);
      setReciters(qData.reciters || []);
    }
    if (sRes.ok) {
      const sData = await sRes.json();
      const list: SessionItem[] = sData.sessions || [];
      setSessions(list);
      if (list.length > 0 && !selectedCode) {
        selectSession(list[0].code);
      }
    }
  };

  const selectSession = async (code: string) => {
    setSelectedCode(code);
    const res = await fetch(`/api/sessions/${code}`);
    if (res.ok) {
      const data = await res.json();
      setSelectedItems(data.items || []);
      setSubmissions(data.submissions || []);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    if (res.ok) {
      setIsAuthenticated(true);
    } else {
      setPinError("Code PIN incorrect");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    setIsAuthenticated(false);
    setPin("");
  };

  const addSurahToParcours = () => {
    if (surahNumber <= 0) return;
    const found = surahs.find((s) => s.number === surahNumber);
    const label = found ? `${found.number}. ${found.englishName}` : `Sourate ${surahNumber}`;
    setParcoursItems((prev) => [
      ...prev,
      {
        surahNumber,
        surahLabel: label,
        ayahStart,
        ayahEnd,
      },
    ]);
  };

  const addSurahRangeToParcours = () => {
    const start = Math.max(1, Math.min(rangeStart, rangeEnd));
    const end = Math.min(114, Math.max(rangeStart, rangeEnd));
    const newItems: ParcoursDraftItem[] = [];
    for (let num = start; num <= end; num++) {
      const found = surahs.find((s) => s.number === num);
      if (found) {
        newItems.push({
          surahNumber: num,
          surahLabel: `${found.number}. ${found.englishName}`,
          ayahStart: 1,
          ayahEnd: found.numberOfAyahs,
        });
      }
    }
    setParcoursItems((prev) => [...prev, ...newItems]);
  };

  const removeParcoursItem = (idx: number) => {
    setParcoursItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const fd = new FormData();
      if (title.trim()) fd.append("title", title.trim());
      if (assignedStudent.trim()) {
        fd.append("assignedStudent", assignedStudent.trim());
      }

      const finalItems =
        parcoursItems.length > 0
          ? parcoursItems.map((it) => ({
              surahNumber: it.surahNumber,
              ayahStart: it.ayahStart,
              ayahEnd: it.ayahEnd,
            }))
          : surahNumber > 0
            ? [{ surahNumber, ayahStart, ayahEnd }]
            : [];

      if (finalItems.length > 0) {
        fd.append("itemsJson", JSON.stringify(finalItems));
      }

      fd.append("riwaya", riwaya);
      fd.append("reciterId", reciterId);
      if (instructions.trim()) fd.append("instructions", instructions.trim());
      if (customText.trim()) fd.append("customText", customText.trim());
      if (teacherAudio) {
        fd.append("teacherAudio", teacherAudio, "oustaz-model.webm");
      }

      const res = await fetch("/api/sessions", {
        method: "POST",
        body: fd,
      });

      if (res.ok) {
        const data = await res.json();
        setShowCreate(false);
        setTitle("");
        setInstructions("");
        setCustomText("");
        setParcoursItems([]);
        setTeacherAudio(null);
        await loadInitialData();
        if (data.session?.code) {
          selectSession(data.session.code);
        }
      }
    } finally {
      setCreating(false);
    }
  };

  const copyLink = (code: string) => {
    const url = `${window.location.origin}/r/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const shareSessionOnWhatsApp = (s: SessionItem) => {
    const url = `${window.location.origin}/r/${s.code}`;
    const msg = `Assalamou alaykoum, voici votre séance de Coran « ${s.title} ». Ouvrez ce lien pour écouter le récitateur et envoyer votre récitation : ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const notifyStudentOnWhatsApp = (
    sub: SubmissionItem,
    surahLabel?: string
  ) => {
    if (!sub.student_whatsapp || !selectedSession) return;
    const cleanPhone = sub.student_whatsapp.replace(/[^0-9]/g, "");
    const statusText =
      sub.status === "excellent"
        ? "Excellent (Mumtaz) ★"
        : sub.status === "validated"
          ? "Validé ✓"
          : sub.status === "review_hifz"
            ? "À revoir (Mémorisation)"
            : sub.status === "review_tajwid"
              ? "À revoir (Tajwid)"
              : "Reçu";

    const url = `${window.location.origin}/r/${selectedSession.code}`;
    const feedbackPart = sub.teacher_feedback
      ? `\nRemarque de l'Oustaz : ${sub.teacher_feedback}`
      : "";
    const surahPart = surahLabel ? ` (${surahLabel})` : "";
    const msg = `Assalamou alaykoum ${sub.student_name}, votre Oustaz a corrigé votre récitation${surahPart} : *${statusText}*.${feedbackPart}\nVoir la correction : ${url}`;
    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  const deleteSession = async (code: string) => {
    if (!confirm("Supprimer cette séance et ses récitations ?")) return;
    await fetch(`/api/sessions/${code}`, { method: "DELETE" });
    if (selectedCode === code) {
      setSelectedCode(null);
      setSelectedItems([]);
      setSubmissions([]);
    }
    await loadInitialData();
  };

  const submitReview = async (
    subId: string,
    status: SubmissionItem["status"]
  ) => {
    setSavingReviewId(subId);
    try {
      const fd = new FormData();
      fd.append("status", status);
      const text = feedbackMap[subId];
      if (text?.trim()) fd.append("teacherFeedback", text.trim());
      const audio = feedbackAudioMap[subId];
      if (audio) fd.append("teacherAudio", audio, "feedback.webm");

      const res = await fetch(`/api/submissions/${subId}`, {
        method: "PATCH",
        body: fd,
      });

      if (res.ok && selectedCode) {
        await selectSession(selectedCode);
        await loadInitialData();
      }
    } finally {
      setSavingReviewId(null);
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center text-stone-500">
        Chargement...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5">
        <div className="w-full rounded-3xl border border-stone-200 bg-white p-7 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-stone-900">
            Espace Oustaz
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Entrez votre code PIN pour accéder à vos séances et corrections.
            (PIN par défaut : <code className="font-bold">1234</code>)
          </p>

          {pinError && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {pinError}
            </p>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Code PIN"
              className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-3 text-center text-lg tracking-widest focus:border-emerald-600 focus:bg-white focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="w-full rounded-full bg-emerald-700 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition cursor-pointer"
            >
              Déverrouiller
            </button>
          </form>

          <Link
            href="/"
            className="mt-4 block text-center text-xs text-stone-500 hover:text-stone-800"
          >
            ← Retour à l&apos;accueil
          </Link>
        </div>
      </main>
    );
  }

  const currentSurah = surahs.find((s) => s.number === surahNumber);
  const selectedSession = sessions.find((s) => s.code === selectedCode);

  return (
    <div className="bg-arabesque min-h-screen">
      <main className="animate-fade-up mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Top Bar */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#c6922c]/30 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f2942] text-[#e5b84b] border border-[#c6922c]/60">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#0f2942]">
                Cockpit Oustaz
              </h1>
              <p className="text-xs text-[#6b5a42]">
                Manuscrit de Darou Minane • Créez un lien et suivez vos élèves
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/coran"
              className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[#c6922c]/60 bg-[#fbf4e4] px-3.5 py-2 text-xs font-semibold text-[#0f2942]"
            >
              Coran Complet
            </Link>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[#0f2942] px-4 py-2 text-sm font-semibold text-[#f7e7c4] shadow-sm hover:bg-[#163859] cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#e5b84b]" />
              Nouvelle séance / Parcours
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#c6922c]/40 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Quitter
            </button>
          </div>
        </header>

      {/* Create Session Panel */}
      {showCreate && (
        <section className="animate-pop mb-8 rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-stone-900">
            Créer une séance ou un parcours multi-sourates
          </h2>
          <form onSubmit={handleCreateSession} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Choisir une Sourate
                </label>
                <select
                  value={surahNumber}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setSurahNumber(num);
                    const found = surahs.find((s) => s.number === num);
                    setAyahStart(1);
                    setAyahEnd(found?.numberOfAyahs || 10);
                  }}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm"
                >
                  <option value={0}>— Texte libre uniquement —</option>
                  {surahs.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {s.englishName} ({s.name}) — {s.numberOfAyahs}{" "}
                      v.
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Lecture (Riwaya) & Récitateur
                </label>
                <div className="flex gap-2">
                  <select
                    value={riwaya}
                    onChange={(e) =>
                      setRiwaya(e.target.value === "hafs" ? "hafs" : "warsh")
                    }
                    className="w-36 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm font-semibold text-emerald-900"
                  >
                    <option value="warsh">Warsh (ورش)</option>
                    <option value="hafs">Hafs (حفص)</option>
                  </select>
                  <select
                    value={reciterId}
                    onChange={(e) => setReciterId(e.target.value)}
                    className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm"
                  >
                    {reciters.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.style}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {surahNumber > 0 && (
              <div className="grid gap-4 sm:grid-cols-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Verset début
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={currentSurah?.numberOfAyahs || 286}
                    value={ayahStart}
                    onChange={(e) => setAyahStart(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Verset fin
                  </label>
                  <input
                    type="number"
                    min={ayahStart}
                    max={currentSurah?.numberOfAyahs || 286}
                    value={ayahEnd}
                    onChange={(e) => setAyahEnd(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={addSurahToParcours}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter au parcours
                </button>
              </div>
            )}

            {/* Quick Surah Range Adder */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5">
              <p className="text-xs font-semibold text-stone-700 mb-2">
                Ajout rapide d&apos;une plage complète de sourates (ex : 87 à 114) :
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-stone-600">De sourate</span>
                <input
                  type="number"
                  min={1}
                  max={114}
                  value={rangeStart}
                  onChange={(e) => setRangeStart(Number(e.target.value))}
                  className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <span className="text-xs text-stone-600">à sourate</span>
                <input
                  type="number"
                  min={1}
                  max={114}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(Number(e.target.value))}
                  className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={addSurahRangeToParcours}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter la plage
                </button>
              </div>
            </div>

            {/* Parcours List */}
            {parcoursItems.length > 0 && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-900 mb-2">
                  Sourates dans ce parcours ({parcoursItems.length}) :
                </p>
                <div className="flex flex-wrap gap-2">
                  {parcoursItems.map((it, idx) => (
                    <span
                      key={`${it.surahNumber}-${idx}`}
                      className="inline-flex items-center gap-2 rounded-full bg-white border border-emerald-200 px-3 py-1 text-xs font-semibold text-stone-800"
                    >
                      {idx + 1}. {it.surahLabel} (v.{it.ayahStart}-{it.ayahEnd})
                      <button
                        type="button"
                        onClick={() => removeParcoursItem(idx)}
                        className="text-stone-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Nom de la séance (optionnel)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex : Programme Juz Amma"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Prénom de l&apos;élève (pour son profil)
                </label>
                <input
                  type="text"
                  value={assignedStudent}
                  onChange={(e) => setAssignedStudent(e.target.value)}
                  placeholder="Ex : Bilal"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Consigne pour l&apos;élève (optionnel)
                </label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Ex : Écoutez 3 fois puis récitez."
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {surahNumber === 0 && (
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Texte libre / Doua / Règle de Tajwid
                </label>
                <textarea
                  rows={3}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Votre audio modèle (optionnel)
              </label>
              <AudioRecorder
                compact
                label="Enregistrer ma voix comme modèle"
                onRecordingComplete={setTeacherAudio}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-full border border-stone-200 px-5 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-full bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {creating ? "Création..." : "Créer & générer le lien"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Main Split View: Sessions List + Submissions */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sessions Sidebar */}
        <aside className="lg:col-span-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Mes séances ({sessions.length})
          </h2>

          {sessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
              Aucune séance pour le moment. Cliquez sur{" "}
              <strong>Nouvelle séance</strong> pour commencer.
            </div>
          ) : (
            sessions.map((s) => {
              const active = s.code === selectedCode;
              const itemCount = s.item_count || (s.surah_name ? 1 : 0);
              const mastered = s.mastered_count || 0;

              return (
                <div
                  key={s.id}
                  onClick={() => selectSession(s.code)}
                  className={`rounded-2xl border p-4 transition duration-150 cursor-pointer active:scale-[0.99] ${
                    active
                      ? "border-emerald-600 bg-emerald-50/60 shadow-sm"
                      : "border-stone-200 bg-white hover:border-emerald-300 hover:-translate-y-0.5 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-800">
                          #{s.code.toUpperCase()}
                        </span>
                        {itemCount > 1 && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                            {mastered}/{itemCount} maîtrisées
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-stone-900 mt-0.5">
                        {s.title}
                      </h3>
                      {s.surah_name && (
                        <p className="text-xs text-stone-500">
                          {itemCount > 1
                            ? `${itemCount} sourates dans ce parcours`
                            : `${s.surah_name} (v.${s.ayah_start}-${s.ayah_end})`}
                        </p>
                      )}
                    </div>
                    {s.pending_count > 0 && (
                      <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white">
                        {s.pending_count} nouveau{s.pending_count > 1 ? "x" : ""}
                      </span>
                    )}
                  </div>

                  <div
                    className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => copyLink(s.code)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
                    >
                      {copiedCode === s.code ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                          Lien copié !
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copier le lien
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => shareSessionOnWhatsApp(s)}
                      className="inline-flex items-center gap-1 rounded-lg bg-green-100 px-2.5 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-200 cursor-pointer"
                    >
                      📲 WhatsApp
                    </button>

                    <Link
                      href={`/r/${s.code}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Vue élève
                    </Link>

                    <button
                      type="button"
                      onClick={() => deleteSession(s.code)}
                      className="ml-auto rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </aside>

        {/* Submissions Panel */}
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">
            {selectedSession
              ? `Suivi & Récitations — ${selectedSession.title}`
              : "Récitations reçues"}
          </h2>

          {/* Mastery Overview for Session Surahs */}
          {selectedSession && selectedItems.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wide text-emerald-900 mb-2.5">
                <span className="inline-flex items-center gap-2">
                  <Award className="h-4 w-4 text-emerald-700" />
                  Sourates du programme ({selectedItems.length})
                </span>
                <Link
                  href={`/r/${selectedSession.code}`}
                  target="_blank"
                  className="text-emerald-700 hover:underline font-semibold normal-case"
                >
                  Ouvrir le livre élève →
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedItems.map((it, idx) => {
                  const itemSubs = submissions.filter(
                    (sub) => sub.session_item_id === it.id
                  );
                  const mastered = itemSubs.some(
                    (sub) =>
                      sub.status === "validated" || sub.status === "excellent"
                  );
                  const needsReview = itemSubs.some(
                    (sub) =>
                      sub.status === "review_hifz" ||
                      sub.status === "review_tajwid"
                  );
                  return (
                    <span
                      key={it.id}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        mastered
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : needsReview
                            ? "border-amber-300 bg-amber-50 text-amber-800"
                            : "border-stone-200 bg-stone-50 text-stone-600"
                      }`}
                    >
                      {idx + 1}. {it.surah_name.split(" (")[0]} (v.{it.ayah_start}-{it.ayah_end}){" "}
                      {mastered ? "✓" : needsReview ? "• À revoir" : ""}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {!selectedSession ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
              Sélectionnez une séance à gauche pour écouter vos élèves.
            </div>
          ) : submissions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
              Aucun élève n&apos;a encore envoyé sa récitation pour ce lien.
            </div>
          ) : (
            submissions.map((sub) => {
              const itemObj = selectedItems.find(
                (it) => it.id === sub.session_item_id
              );
              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-stone-900">
                          {sub.student_name}
                        </h3>
                        {itemObj && (
                          <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                            {itemObj.surah_name.split(" (")[0]} (v.{itemObj.ayah_start}-{itemObj.ayah_end})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-500">
                        {new Date(sub.created_at).toLocaleString("fr-FR")}
                      </p>
                    </div>
                    <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
                      {sub.status === "pending"
                        ? "À corriger"
                        : sub.status === "excellent"
                          ? "Excellent ★"
                          : sub.status === "validated"
                            ? "Validé ✓"
                            : sub.status === "review_hifz"
                              ? "À revoir (Hifz)"
                              : "À revoir (Tajwid)"}
                    </span>
                  </div>

                  {sub.audio_path && (
                    <audio
                      controls
                      src={`/api/audio/${sub.audio_path}`}
                      className="mt-3 h-10 w-full"
                    />
                  )}

                  {sub.note && (
                    <p className="mt-2 rounded-lg bg-stone-50 p-2.5 text-xs text-stone-700">
                      <MessageSquare className="mr-1 inline h-3.5 w-3.5 text-stone-400" />
                      {sub.note}
                    </p>
                  )}

                  {/* Quick Review Controls */}
                  <div className="mt-4 border-t border-stone-100 pt-4 space-y-3">
                    <input
                      type="text"
                      value={
                        feedbackMap[sub.id] ?? sub.teacher_feedback ?? ""
                      }
                      onChange={(e) =>
                        setFeedbackMap((prev) => ({
                          ...prev,
                          [sub.id]: e.target.value,
                        }))
                      }
                      placeholder="Commentaire de correction (ex : Très bien, attention au mad verset 3)"
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />

                    <AudioRecorder
                      compact
                      label="Ajouter une note vocale de correction"
                      onRecordingComplete={(blob) =>
                        setFeedbackAudioMap((prev) => ({
                          ...prev,
                          [sub.id]: blob,
                        }))
                      }
                    />

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={savingReviewId === sub.id}
                        onClick={() => submitReview(sub.id, "excellent")}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <Send className="h-3 w-3" />
                        Excellent
                      </button>
                      <button
                        type="button"
                        disabled={savingReviewId === sub.id}
                        onClick={() => submitReview(sub.id, "validated")}
                        className="rounded-full bg-green-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-green-700 cursor-pointer"
                      >
                        Validé ✓
                      </button>
                      <button
                        type="button"
                        disabled={savingReviewId === sub.id}
                        onClick={() => submitReview(sub.id, "review_hifz")}
                        className="rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        À revoir (Hifz)
                      </button>
                      <button
                        type="button"
                        disabled={savingReviewId === sub.id}
                        onClick={() => submitReview(sub.id, "review_tajwid")}
                        className="rounded-full bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer"
                      >
                        À revoir (Tajwid)
                      </button>

                      {sub.student_whatsapp && (
                        <button
                          type="button"
                          onClick={() =>
                            notifyStudentOnWhatsApp(
                              sub,
                              itemObj
                                ? itemObj.surah_name.split(" (")[0]
                                : undefined
                            )
                          }
                          className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-green-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-green-700 cursor-pointer"
                        >
                          📲 Notifier {sub.student_name} sur WhatsApp
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>
      </div>
    </main>
    </div>
  );
}
