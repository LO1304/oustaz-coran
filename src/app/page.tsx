"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, ArrowRight, GraduationCap, Headphones } from "lucide-react";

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
    <main className="animate-fade-up mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-5 py-12">
      <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-800">
        <BookOpen className="h-4 w-4" />
        OustazCoran — Studio de Récitation & Hifz
      </div>

      <h1 className="text-center text-3xl sm:text-5xl font-bold tracking-tight text-stone-900">
        Apprenez et récitez le Coran{" "}
        <span className="text-emerald-700">en un seul lien</span>
      </h1>
      <p className="mt-4 max-w-xl text-center text-sm sm:text-base text-stone-600">
        Votre Oustaz vous envoie un lien : écoutez le récitateur verset par
        verset, entraînez-vous à mémoriser, puis envoyez votre récitation
        vocale sans créer de compte.
      </p>

      <div className="mt-10 grid w-full gap-6 sm:grid-cols-2">
        {/* Student Card */}
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Headphones className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-stone-900">
            Je suis Élève
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Entrez le code de la séance envoyé par votre Oustaz.
          </p>

          <form onSubmit={handleJoin} className="mt-4 flex gap-2">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ex : k7m2p9"
              className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition cursor-pointer"
            >
              Ouvrir
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Teacher Card */}
        <div className="rounded-3xl border border-emerald-200 bg-emerald-900 p-6 text-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md flex flex-col justify-between">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-800 text-emerald-200">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Je suis Oustaz</h2>
            <p className="mt-1 text-xs text-emerald-200">
              Créez une séance (Sourate, versets, récitateur), partagez le lien
              à vos élèves et corrigez leurs récitations.
            </p>
          </div>

          <Link
            href="/teacher"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-50 transition"
          >
            Accéder au Cockpit Oustaz
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </main>
  );
}
