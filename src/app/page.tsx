"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  ArrowRight,
  GraduationCap,
  Headphones,
  Library,
} from "lucide-react";

export default function HomePage() {
  const [code, setCode] = useState("");
  const router = useRouter();

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code
      .trim()
      .replace(/^.*\/r\//, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase();
    if (cleaned) {
      router.push(`/r/${cleaned}`);
    }
  };

  return (
    <div className="bg-arabesque min-h-screen">
      <main className="animate-fade-up mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-5 py-12">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#c6922c]/60 bg-[#fbf4e4] px-4 py-1.5 text-xs font-bold text-[#0f2942] shadow-sm">
          <BookOpen className="h-4 w-4 text-[#c6922c]" />
          OustazCoran • Manuscrit de Darou Minane
        </div>

        <h1 className="text-center text-3xl sm:text-5xl font-bold tracking-tight text-[#0f2942]">
          Apprenez et récitez le Coran{" "}
          <span className="text-[#9a6b16]">en un seul lien</span>
        </h1>
        <p className="mt-4 max-w-xl text-center text-sm sm:text-base text-[#5c4f3d]">
          Votre Oustaz vous envoie votre leçon : écoutez le Kamil de Darou
          Minane, lisez le Mushaf ou le PDF exact de votre leçon, et envoyez
          votre récitation vocale.
        </p>

        <div className="mt-10 grid w-full gap-6 md:grid-cols-3">
          {/* Student Card */}
          <div className="mushaf-frame rounded-3xl border border-[#c6922c]/50 bg-[#fbf4e4] p-6 transition duration-200 hover:-translate-y-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#c6922c]/15 text-[#9a6b16]">
              <Headphones className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#0f2942]">
              Ma Leçon (Élève)
            </h2>
            <p className="mt-1 text-xs text-[#6b5a42]">
              Entrez le code envoyé par votre Oustaz.
            </p>

            <form onSubmit={handleJoin} className="mt-4 flex gap-2">
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ex : k7m2p9"
                className="min-w-0 flex-1 rounded-xl border border-[#c6922c]/40 bg-white px-3.5 py-2.5 text-sm focus:border-[#0f2942] focus:outline-none"
              />
              <button
                type="submit"
                className="btn-tactile inline-flex items-center gap-1 rounded-xl bg-[#c6922c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a9791f] cursor-pointer"
              >
                Ouvrir
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <Link
              href="/eleve"
              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0f2942] hover:underline"
            >
              Ouvrir mon Profil Élève (à réciter / validées) →
            </Link>
          </div>

          {/* Full Quran Card */}
          <div className="mushaf-frame rounded-3xl border border-[#c6922c]/50 bg-white p-6 transition duration-200 hover:-translate-y-1 flex flex-col justify-between">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0f2942]/10 text-[#0f2942]">
                <Library className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[#0f2942]">
                Coran Complet
              </h2>
              <p className="mt-1 text-xs text-[#6b5a42]">
                Accédez aux 114 sourates, au Kamil PDF complet et à la récitation
                de Darou Minane.
              </p>
            </div>

            <Link
              href="/coran"
              className="btn-tactile mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-[#0f2942] bg-[#fbf4e4] px-4 py-3 text-sm font-semibold text-[#0f2942] hover:bg-[#f5e8cc]"
            >
              Ouvrir le Coran
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Teacher Card */}
          <div className="mushaf-frame rounded-3xl border border-[#c6922c]/70 bg-[#0f2942] p-6 text-[#f7e7c4] transition duration-200 hover:-translate-y-1 flex flex-col justify-between">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-[#e5b84b]">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold">Espace Oustaz</h2>
              <p className="mt-1 text-xs text-[#d6c9ae]">
                Assignez des sourates, suivez la maîtrise et envoyez les
                corrections sur WhatsApp.
              </p>
            </div>

            <Link
              href="/teacher"
              className="btn-tactile mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#c6922c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#b28021]"
            >
              Cockpit Oustaz
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
