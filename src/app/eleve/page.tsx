"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  CheckCircle2,
  Clock,
  BookOpen,
  ArrowRight,
  LogOut,
} from "lucide-react";

interface StudentSession {
  id: string;
  code: string;
  title: string;
  surah_name: string | null;
  ayah_start: number | null;
  ayah_end: number | null;
  item_count: number;
  created_at: string;
}

interface StudentSubmission {
  id: string;
  session_id: string;
  session_code: string;
  session_title: string;
  audio_path: string | null;
  status: "pending" | "excellent" | "validated" | "review_hifz" | "review_tajwid";
  teacher_feedback: string | null;
  teacher_audio_path: string | null;
  created_at: string;
}

export default function StudentProfilePage() {
  const [nameInput, setNameInput] = useState("");
  const [whatsappInput, setWhatsappInput] = useState("");
  const [activeName, setActiveName] = useState<string | null>(null);
  const [sessions, setSessions] = useState<StudentSession[]>([]);
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(false);

  const loadProfile = async (studentName: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/students?name=${encodeURIComponent(studentName)}`
      );
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
        setSubmissions(data.submissions || []);
        setActiveName(studentName);
        localStorage.setItem("oustaz_student_name", studentName);
        if (data.student?.whatsapp) {
          localStorage.setItem("oustaz_student_whatsapp", data.student.whatsapp);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem("oustaz_student_name");
    if (saved) {
      setNameInput(saved);
      loadProfile(saved);
    }
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          whatsapp: whatsappInput.trim() || undefined,
        }),
      });
      if (whatsappInput.trim()) {
        localStorage.setItem("oustaz_student_whatsapp", whatsappInput.trim());
      }
      await loadProfile(trimmed);
    } finally {
      setLoading(false);
    }
  };

  const logoutProfile = () => {
    localStorage.removeItem("oustaz_student_name");
    setActiveName(null);
    setSessions([]);
    setSubmissions([]);
  };

  const validatedSessionIds = new Set(
    submissions
      .filter((s) => s.status === "validated" || s.status === "excellent")
      .map((s) => s.session_id)
  );

  const toRecite = sessions.filter((s) => !validatedSessionIds.has(s.id));
  const completed = sessions.filter((s) => validatedSessionIds.has(s.id));

  return (
    <div className="bg-arabesque min-h-screen">
      <main className="animate-fade-up mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="btn-tactile inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#c6922c]/50 bg-[#fbf4e4] text-[#0f2942]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0f2942]">
                Mon Profil Élève
              </h1>
              <p className="text-xs text-[#6b5a42]">
                Retrouvez vos leçons à réciter et celles déjà validées
              </p>
            </div>
          </div>

          {activeName && (
            <button
              type="button"
              onClick={logoutProfile}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#c6922c]/50 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Changer d&apos;élève ({activeName})
            </button>
          )}
        </div>

        {!activeName ? (
          <div className="mushaf-frame mx-auto max-w-md rounded-3xl border border-[#c6922c]/60 bg-[#fbf4e4] p-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0f2942] text-[#e5b84b]">
              <User className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#0f2942]">
              Créer ou ouvrir mon profil
            </h2>
            <p className="mt-1 text-xs text-[#6b5a42]">
              Entrez votre prénom pour retrouver toutes vos leçons et récitations.
            </p>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5c4f3d] mb-1">
                  Votre Prénom / Nom *
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ex : Bilal, Amina..."
                  className="w-full rounded-xl border border-[#c6922c]/40 bg-white px-4 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5c4f3d] mb-1">
                  Numéro WhatsApp (optionnel)
                </label>
                <input
                  type="tel"
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(e.target.value)}
                  placeholder="Ex : +221 77 123 45 67"
                  className="w-full rounded-xl border border-[#c6922c]/40 bg-white px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-tactile w-full rounded-full bg-[#0f2942] py-3 text-sm font-semibold text-[#f7e7c4] cursor-pointer"
              >
                {loading ? "Chargement..." : "Accéder à mes leçons"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* À Réciter */}
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[#0f2942]">
                <Clock className="h-4 w-4 text-[#c6922c]" />
                Leçons à réciter ({toRecite.length})
              </h2>

              {toRecite.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#c6922c]/50 bg-[#fbf4e4] p-6 text-sm text-[#6b5a42]">
                  Aucune leçon en attente pour le moment. Ouvrez un lien envoyé
                  par votre Oustaz ou explorez le{" "}
                  <Link href="/coran" className="font-bold underline text-[#0f2942]">
                    Coran Complet
                  </Link>
                  .
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {toRecite.map((s) => (
                    <div
                      key={s.id}
                      className="mushaf-frame rounded-2xl border border-[#c6922c]/60 bg-[#fbf4e4] p-5 flex flex-col justify-between"
                    >
                      <div>
                        <span className="text-xs font-bold text-[#9a6b16]">
                          #{s.code.toUpperCase()}
                        </span>
                        <h3 className="mt-1 text-base font-bold text-[#0f2942]">
                          {s.title}
                        </h3>
                        {s.surah_name && (
                          <p className="mt-1 text-xs text-[#6b5a42]">
                            {s.item_count > 1
                              ? `${s.item_count} sourates`
                              : `${s.surah_name} (v.${s.ayah_start}-${s.ayah_end})`}
                          </p>
                        )}
                      </div>
                      <Link
                        href={`/r/${s.code}`}
                        className="btn-tactile mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-4 py-2.5 text-xs font-semibold text-[#f7e7c4]"
                      >
                        <BookOpen className="h-4 w-4 text-[#e5b84b]" />
                        Ouvrir et réciter
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Déjà Faites (Validées) */}
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Leçons déjà faites & validées ({completed.length})
              </h2>

              {completed.length === 0 ? (
                <div className="rounded-2xl border border-stone-200 bg-white/80 p-6 text-sm text-stone-500">
                  Vos leçons validées par l&apos;Oustaz apparaîtront ici.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {completed.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 flex flex-col justify-between"
                    >
                      <div>
                        <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          Validée ✓
                        </span>
                        <h3 className="mt-2 text-base font-bold text-emerald-950">
                          {s.title}
                        </h3>
                      </div>
                      <Link
                        href={`/r/${s.code}`}
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
                      >
                        Revoir la leçon & la correction →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
