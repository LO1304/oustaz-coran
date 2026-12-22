"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Download, FileText } from "lucide-react";
import QuranReciterReader, { type Verse } from "@/components/QuranReciterReader";

interface SurahOption {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
}

export default function FullQuranPage() {
  const [surahs, setSurahs] = useState<SurahOption[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [surahName, setSurahName] = useState<string>("Al-Fatiha (سورة الفاتحة)");
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    fetch("/api/quran")
      .then((r) => r.json())
      .then((d) => setSurahs(d.surahs || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/quran/surah/${selectedSurah}?reciter=warsh.darou_minane&riwaya=warsh`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setSurahName(d.surahName || `Sourate ${selectedSurah}`);
        setVerses(d.verses || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSurah]);

  return (
    <div className="bg-arabesque min-h-screen pb-16">
      <main className="animate-fade-up mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="btn-tactile inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#c6922c]/50 bg-[#fbf4e4] text-[#0f2942]"
              title="Accueil"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0f2942]">
                Coran Complet — Kamil de Darou Minane
              </h1>
              <p className="text-xs text-[#6b5a42]">
                114 Sourates • Lecture Warsh & Hafs • Audio Serigne Fallou Mbacké
              </p>
            </div>
          </div>

          <a
            href="/api/kamil-pdf?download=1"
            download
            className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[#c6922c] bg-[#0f2942] px-4 py-2 text-xs font-semibold text-[#f7e7c4]"
          >
            <Download className="h-4 w-4 text-[#e5b84b]" />
            Télécharger tout le Kamil PDF
          </a>
        </div>

        {/* Surah Selector */}
        <div className="mb-6 rounded-2xl border border-[#c6922c]/50 bg-[#fbf4e4] p-4 shadow-sm flex flex-wrap items-center gap-3">
          <BookOpen className="h-5 w-5 text-[#0f2942] shrink-0" />
          <select
            value={selectedSurah}
            onChange={(e) => {
              setAutoPlay(false);
              setSelectedSurah(Number(e.target.value));
            }}
            className="flex-1 min-w-[200px] rounded-xl border border-[#c6922c]/50 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1a1612]"
          >
            {surahs.length === 0 ? (
              <option value={1}>1. Al-Fatiha</option>
            ) : (
              surahs.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.englishName} ({s.name}) — {s.numberOfAyahs} v.
                </option>
              ))
            )}
          </select>

          <a
            href={`/api/kamil-pdf?surahs=${selectedSurah}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#c6922c]/50 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0f2942] hover:bg-[#f7e7c4]"
          >
            <FileText className="h-4 w-4 text-[#c6922c]" />
            PDF Sourate {selectedSurah}
          </a>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-[#c6922c]/40 bg-[#fbf4e4] p-12 text-center text-sm text-[#6b5a42]">
            Chargement de la sourate...
          </div>
        ) : (
          <QuranReciterReader
            key={selectedSurah}
            verses={verses}
            surahNumber={selectedSurah}
            surahName={surahName}
            reciterName="Kamil de Darou Minane (Serigne Fallou Mbacké)"
            lessonSurahNumbers={[selectedSurah]}
            autoPlay={autoPlay}
            onSurahEnded={
              selectedSurah < 114
                ? () => {
                    setAutoPlay(true);
                    setSelectedSurah((s) => s + 1);
                  }
                : undefined
            }
            onPrevSurah={
              selectedSurah > 1
                ? () => {
                    setAutoPlay(false);
                    setSelectedSurah((s) => s - 1);
                  }
                : undefined
            }
            onNextSurah={
              selectedSurah < 114
                ? () => {
                    setAutoPlay(false);
                    setSelectedSurah((s) => s + 1);
                  }
                : undefined
            }
          />
        )}
      </main>
    </div>
  );
}
