"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, Pause, Eye, EyeOff, Repeat } from "lucide-react";

export interface Verse {
  numberInSurah: number;
  text: string;
  textWarsh?: string;
  textHafs?: string;
  audio: string;
}

interface QuranReciterReaderProps {
  verses: Verse[];
  reciterName?: string;
  defaultRiwaya?: "warsh" | "hafs";
}

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
function toArabicNumber(n: number): string {
  return String(n)
    .split("")
    .map((d) => ARABIC_DIGITS[Number(d)] ?? d)
    .join("");
}

export default function QuranReciterReader({
  verses,
  reciterName,
  defaultRiwaya = "warsh",
}: QuranReciterReaderProps) {
  const [riwaya, setRiwaya] = useState<"warsh" | "hafs">(defaultRiwaya);
  const [hideText, setHideText] = useState(false);
  const [peekedVerses, setPeekedVerses] = useState<Record<number, boolean>>({});
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [loopVerse, setLoopVerse] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loopRef = useRef(loopVerse);
  loopRef.current = loopVerse;

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const playVerseAt = (index: number, continuous: boolean) => {
    const verse = verses[index];
    if (!verse || !verse.audio) return;

    if (!audioRef.current) {
      audioRef.current = new Audio();
    }

    const audio = audioRef.current;

    if (playingIndex === index && !audio.paused && !continuous) {
      audio.pause();
      setPlayingIndex(null);
      setIsPlayingAll(false);
      return;
    }

    audio.src = verse.audio;
    audio.playbackRate = playbackRate;
    setPlayingIndex(index);
    setIsPlayingAll(continuous);

    audio.onended = () => {
      if (loopRef.current) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else if (continuous && index + 1 < verses.length) {
        playVerseAt(index + 1, true);
      } else {
        setPlayingIndex(null);
        setIsPlayingAll(false);
      }
    };

    audio.play().catch(() => {
      setPlayingIndex(null);
      setIsPlayingAll(false);
    });
  };

  const togglePlayAll = () => {
    if (isPlayingAll && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setPlayingIndex(null);
      setIsPlayingAll(false);
    } else {
      setLoopVerse(false);
      playVerseAt(0, true);
    }
  };

  if (!verses || verses.length === 0) return null;

  const hasBothRiwayat = verses.some((v) => v.textWarsh && v.textHafs);

  return (
    <div className="rounded-3xl border border-amber-200/90 bg-[#fffdf9] p-5 sm:p-8 shadow-sm">
      {/* Simple, Clear Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePlayAll}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition cursor-pointer"
          >
            {isPlayingAll ? (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                Écouter la sourate
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setLoopVerse((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              loopVerse
                ? "border-amber-500 bg-amber-100 text-amber-900"
                : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
            }`}
            title="Répéter le verset en boucle pour mieux le mémoriser"
          >
            <Repeat className="h-3.5 w-3.5" />
            Répéter
          </button>

          <select
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            className="rounded-full border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700"
            title="Vitesse de récitation"
          >
            <option value={0.75}>0.75x (Lent)</option>
            <option value={1}>1x (Normal)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasBothRiwayat && (
            <div className="flex rounded-full border border-stone-200 bg-stone-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setRiwaya("warsh")}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  riwaya === "warsh"
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-stone-600"
                }`}
              >
                Warsh (ورش)
              </button>
              <button
                type="button"
                onClick={() => setRiwaya("hafs")}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  riwaya === "hafs"
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-stone-600"
                }`}
              >
                Hafs (حفص)
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setHideText((v) => !v);
              setPeekedVerses({});
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              hideText
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            {hideText ? (
              <>
                <Eye className="h-3.5 w-3.5" />
                Afficher
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Masquer (Hifz)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Helper hint for beginners */}
      <p className="mb-4 text-xs text-stone-500">
        💡 Touchez n&apos;importe quel verset pour l&apos;écouter
        {reciterName ? ` avec ${reciterName}` : ""}.
      </p>

      {/* Fluid Mushaf-style Reading Area */}
      <div
        dir="rtl"
        className="text-right text-2xl sm:text-[32px] text-stone-900 leading-[2.4]"
        style={{ fontFamily: "var(--font-arabic), var(--font-amiri), serif" }}
      >
        {verses.map((v, idx) => {
          const isCurrent = playingIndex === idx;
          const isPeeked = peekedVerses[v.numberInSurah];
          const displayText =
            riwaya === "warsh"
              ? v.textWarsh || v.text
              : v.textHafs || v.text;

          return (
            <span
              key={v.numberInSurah}
              onClick={() => {
                if (hideText && !isPeeked) {
                  setPeekedVerses((p) => ({ ...p, [v.numberInSurah]: true }));
                } else {
                  playVerseAt(idx, false);
                }
              }}
              className={`inline rounded-xl px-1.5 py-0.5 transition cursor-pointer ${
                isCurrent
                  ? "bg-amber-200/80 text-stone-950"
                  : "hover:bg-amber-100/60"
              }`}
              title={`Écouter le verset ${v.numberInSurah}`}
            >
              <span
                className={
                  hideText && !isPeeked
                    ? "blur-md select-none opacity-30 transition"
                    : ""
                }
              >
                {displayText}
              </span>{" "}
              <span className="inline-block text-emerald-700 text-xl sm:text-2xl mx-1 font-normal">
                ﴿{toArabicNumber(v.numberInSurah)}﴾
              </span>{" "}
            </span>
          );
        })}
      </div>
    </div>
  );
}
