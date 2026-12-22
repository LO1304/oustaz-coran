"use client";

import { useEffect, useRef, useState } from "react";
import {
  Volume2,
  Pause,
  Eye,
  EyeOff,
  Repeat,
  ChevronLeft,
  ChevronRight,
  Palette,
  FileText,
  Download,
} from "lucide-react";

export interface Verse {
  numberInSurah: number;
  text: string;
  textWarsh?: string;
  textHafs?: string;
  audio: string;
  audioStart?: number;
  audioEnd?: number;
}

type MushafTheme = "parchemin" | "clair" | "emeraude" | "nuit";

const THEMES: Record<
  MushafTheme,
  {
    label: string;
    card: string;
    border: string;
    text: string;
    verseNum: string;
    highlight: string;
    hover: string;
    subtext: string;
    swatch: string;
  }
> = {
  parchemin: {
    label: "Parchemin",
    card: "bg-[#fcf8ef]",
    border: "border-amber-200",
    text: "text-stone-900",
    verseNum: "text-amber-700",
    highlight: "bg-amber-200/80 text-stone-950",
    hover: "hover:bg-amber-100/70",
    subtext: "text-stone-500",
    swatch: "bg-[#fcf8ef] border-amber-400",
  },
  clair: {
    label: "Blanc",
    card: "bg-white",
    border: "border-stone-200",
    text: "text-zinc-950",
    verseNum: "text-emerald-700",
    highlight: "bg-emerald-100 text-zinc-950",
    hover: "hover:bg-stone-100",
    subtext: "text-stone-500",
    swatch: "bg-white border-stone-400",
  },
  emeraude: {
    label: "Mushaf Vert",
    card: "bg-[#f1f7f3]",
    border: "border-emerald-200",
    text: "text-emerald-950",
    verseNum: "text-amber-700",
    highlight: "bg-emerald-200/80 text-emerald-950",
    hover: "hover:bg-emerald-100/70",
    subtext: "text-emerald-800/70",
    swatch: "bg-[#d8efe0] border-emerald-600",
  },
  nuit: {
    label: "Nuit",
    card: "bg-slate-900",
    border: "border-slate-700",
    text: "text-slate-100",
    verseNum: "text-amber-400",
    highlight: "bg-amber-500/25 text-white",
    hover: "hover:bg-slate-800",
    subtext: "text-slate-400",
    swatch: "bg-slate-900 border-slate-500",
  },
};

interface QuranReciterReaderProps {
  verses: Verse[];
  surahNumber?: number;
  surahName?: string;
  reciterName?: string;
  defaultRiwaya?: "warsh" | "hafs";
  autoPlay?: boolean;
  onSurahEnded?: () => void;
  onPrevSurah?: () => void;
  onNextSurah?: () => void;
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
  surahNumber,
  surahName,
  reciterName,
  defaultRiwaya = "warsh",
  autoPlay = false,
  onSurahEnded,
  onPrevSurah,
  onNextSurah,
}: QuranReciterReaderProps) {
  const [riwaya, setRiwaya] = useState<"warsh" | "hafs">(defaultRiwaya);
  const [viewMode, setViewMode] = useState<"text" | "pdf">("text");
  const [theme, setTheme] = useState<MushafTheme>("parchemin");
  const [fontSize, setFontSize] = useState<number>(30);
  const [hideText, setHideText] = useState(false);
  const [peekedVerses, setPeekedVerses] = useState<Record<number, boolean>>({});
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [loopVerse, setLoopVerse] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loopRef = useRef(loopVerse);
  loopRef.current = loopVerse;
  const onSurahEndedRef = useRef(onSurahEnded);
  onSurahEndedRef.current = onSurahEnded;
  const playingIndexRef = useRef<number | null>(playingIndex);
  playingIndexRef.current = playingIndex;
  const continuousRef = useRef<boolean>(isPlayingAll);
  continuousRef.current = isPlayingAll;

  useEffect(() => {
    const savedTheme = localStorage.getItem("oustaz_mushaf_theme") as MushafTheme | null;
    if (savedTheme && THEMES[savedTheme]) setTheme(savedTheme);
    const savedSize = localStorage.getItem("oustaz_mushaf_size");
    if (savedSize) setFontSize(Number(savedSize) || 30);
  }, []);

  useEffect(() => {
    if (autoPlay && verses.length > 0) {
      playVerseAt(0, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay]);

  useEffect(() => {
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: surahName || "Récitation du Coran",
        artist: reciterName || "OustazCoran",
        album: "OustazCoran",
      });
      navigator.mediaSession.setActionHandler("play", () => {
        if (audioRef.current && audioRef.current.paused) {
          audioRef.current.play().catch(() => {});
        } else {
          playVerseAt(playingIndex ?? 0, true);
        }
      });
      navigator.mediaSession.setActionHandler("pause", () => {
        audioRef.current?.pause();
        setIsPlayingAll(false);
      });
      navigator.mediaSession.setActionHandler(
        "nexttrack",
        onNextSurah ? () => onNextSurah() : null
      );
      navigator.mediaSession.setActionHandler(
        "previoustrack",
        onPrevSurah ? () => onPrevSurah() : null
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahName, reciterName, onNextSurah, onPrevSurah]);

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

  const changeTheme = (t: MushafTheme) => {
    setTheme(t);
    localStorage.setItem("oustaz_mushaf_theme", t);
  };

  const changeFontSize = (delta: number) => {
    setFontSize((prev) => {
      const next = Math.min(44, Math.max(22, prev + delta));
      localStorage.setItem("oustaz_mushaf_size", String(next));
      return next;
    });
  };

  const playVerseAt = (index: number, continuous: boolean) => {
    const verse = verses[index];
    if (!verse || !verse.audio) return;

    if (!audioRef.current) {
      audioRef.current = new Audio();
    }

    const audio = audioRef.current;

    if (playingIndexRef.current === index && !audio.paused && !continuous) {
      audio.pause();
      setPlayingIndex(null);
      setIsPlayingAll(false);
      return;
    }

    setPlayingIndex(index);
    playingIndexRef.current = index;
    setIsPlayingAll(continuous);
    continuousRef.current = continuous;

    const startOffset = verse.audioStart ?? 0;
    const isSameSrc = audio.src === verse.audio;

    if (!isSameSrc) {
      audio.src = verse.audio;
    }
    audio.playbackRate = playbackRate;

    const startPlay = () => {
      if (verse.audioStart !== undefined && Math.abs(audio.currentTime - startOffset) > 0.5) {
        audio.currentTime = startOffset;
      }
      audio.play().catch(() => {
        setPlayingIndex(null);
        setIsPlayingAll(false);
      });
    };

    audio.ontimeupdate = () => {
      const idx = playingIndexRef.current;
      if (idx === null) return;
      const cur = verses[idx];
      if (!cur || cur.audioEnd === undefined) return;

      if (audio.currentTime >= cur.audioEnd - 0.08) {
        if (loopRef.current) {
          audio.currentTime = cur.audioStart ?? 0;
        } else if (continuousRef.current && idx + 1 < verses.length) {
          const nextIdx = idx + 1;
          const nextVerse = verses[nextIdx];
          if (nextVerse.audio === cur.audio) {
            setPlayingIndex(nextIdx);
            playingIndexRef.current = nextIdx;
            if (
              nextVerse.audioStart !== undefined &&
              Math.abs(audio.currentTime - nextVerse.audioStart) > 0.6
            ) {
              audio.currentTime = nextVerse.audioStart;
            }
          } else {
            playVerseAt(nextIdx, true);
          }
        } else if (continuousRef.current && onSurahEndedRef.current) {
          audio.pause();
          setPlayingIndex(null);
          setIsPlayingAll(false);
          onSurahEndedRef.current();
        } else {
          audio.pause();
          setPlayingIndex(null);
          setIsPlayingAll(false);
        }
      }
    };

    audio.onended = () => {
      const idx = playingIndexRef.current;
      if (idx === null) return;
      const cur = verses[idx];
      if (loopRef.current) {
        audio.currentTime = cur?.audioStart ?? 0;
        audio.play().catch(() => {});
      } else if (continuousRef.current && idx + 1 < verses.length) {
        playVerseAt(idx + 1, true);
      } else if (continuousRef.current && onSurahEndedRef.current) {
        setPlayingIndex(null);
        setIsPlayingAll(false);
        onSurahEndedRef.current();
      } else {
        setPlayingIndex(null);
        setIsPlayingAll(false);
      }
    };

    if (!isSameSrc && startOffset > 0) {
      audio.onloadedmetadata = () => {
        audio.onloadedmetadata = null;
        startPlay();
      };
      audio.load();
    } else {
      startPlay();
    }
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
  const t = THEMES[theme];
  const showBasmalah =
    surahNumber && surahNumber !== 1 && surahNumber !== 9 && verses[0]?.numberInSurah === 1;

  return (
    <div
      className={`animate-fade-up rounded-3xl border ${t.border} ${t.card} p-4 sm:p-8 shadow-sm transition-colors duration-200`}
    >
      {/* Top Toolbar (Responsive Mobile + PC) */}
      <div className="mb-4 flex flex-col gap-3 border-b border-stone-200/50 pb-4">
        {/* Row 1: Audio Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={togglePlayAll}
              className="btn-tactile inline-flex min-h-[40px] items-center gap-2 rounded-full bg-emerald-700 px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 cursor-pointer"
            >
              {isPlayingAll ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Pause</span>
                  <span className="flex items-end gap-0.5 h-3.5 ml-0.5">
                    <span className="w-0.5 h-full bg-white rounded-full wave-bar" style={{ animationDelay: "0ms" }} />
                    <span className="w-0.5 h-full bg-white rounded-full wave-bar" style={{ animationDelay: "180ms" }} />
                    <span className="w-0.5 h-full bg-white rounded-full wave-bar" style={{ animationDelay: "360ms" }} />
                  </span>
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
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                loopVerse
                  ? "border-amber-500 bg-amber-100 text-amber-900"
                  : "border-stone-300 bg-white/90 text-stone-700 hover:bg-white"
              }`}
              title="Répéter le verset en boucle"
            >
              <Repeat className="h-3.5 w-3.5" />
              Répéter
            </button>

            <select
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              className="min-h-[40px] rounded-full border border-stone-300 bg-white/90 px-3 py-1.5 text-xs font-medium text-stone-800"
              title="Vitesse de récitation"
            >
              <option value={0.75}>0.75x (Lent)</option>
              <option value={1}>1x (Normal)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setHideText((v) => !v);
              setPeekedVerses({});
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              hideText
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-stone-300 bg-white/90 text-stone-800 hover:bg-white"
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

        {/* Row 2: Warsh/Hafs + Themes + Font Size */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {hasBothRiwayat && (
            <div className="flex rounded-full border border-stone-300 bg-white/80 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setRiwaya("warsh")}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  riwaya === "warsh"
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "text-stone-700"
                }`}
              >
                Warsh (ورش)
              </button>
              <button
                type="button"
                onClick={() => setRiwaya("hafs")}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  riwaya === "hafs"
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "text-stone-700"
                }`}
              >
                Hafs (حفص)
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode: Text vs Kamil PDF */}
            <div className="flex rounded-full border border-stone-300 bg-white/80 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode("text")}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  viewMode === "text"
                    ? "bg-amber-600 text-white shadow-sm"
                    : "text-stone-700"
                }`}
              >
                Texte
              </button>
              <button
                type="button"
                onClick={() => setViewMode("pdf")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition cursor-pointer ${
                  viewMode === "pdf"
                    ? "bg-amber-600 text-white shadow-sm"
                    : "text-stone-700"
                }`}
              >
                <FileText className="h-3 w-3" />
                Kamil PDF
              </button>
            </div>

            <a
              href="/kamilou_warsh.pdf"
              download="Kamil_Darou_Minane_Warsh.pdf"
              className="btn-tactile inline-flex items-center gap-1 rounded-full border border-emerald-600 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              title="Télécharger le Kamil de Darou Minane en PDF pour le lire hors ligne"
            >
              <Download className="h-3 w-3" />
              PDF
            </a>

            {/* Theme Swatches */}
            <div className="flex items-center gap-1.5">
              <Palette className={`h-3.5 w-3.5 ${t.subtext}`} />
              {(Object.keys(THEMES) as MushafTheme[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => changeTheme(key)}
                  title={`Thème ${THEMES[key].label}`}
                  className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                    THEMES[key].swatch
                  } ${theme === key ? "ring-2 ring-emerald-600 ring-offset-1" : ""}`}
                />
              ))}
            </div>

            {/* Font Size A- / A+ */}
            <div className="flex items-center gap-1 rounded-full border border-stone-300 bg-white/90 px-2 py-0.5 text-xs font-bold text-stone-800">
              <button
                type="button"
                onClick={() => changeFontSize(-3)}
                className="px-1.5 py-0.5 hover:text-emerald-700 cursor-pointer"
                title="Réduire la taille"
              >
                A-
              </button>
              <span className="text-stone-300">|</span>
              <button
                type="button"
                onClick={() => changeFontSize(3)}
                className="px-1.5 py-0.5 hover:text-emerald-700 cursor-pointer"
                title="Agrandir la taille"
              >
                A+
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Surah Header + Helper */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-xs ${t.subtext}`}>
          💡 Touchez un verset pour l&apos;écouter
          {reciterName ? ` (${reciterName})` : ""}.
        </p>
        {surahName && (
          <span className={`text-xs font-semibold ${t.verseNum}`}>
            {surahName}
          </span>
        )}
      </div>

      {/* Kamil PDF Viewer OR Fluid Mushaf-style Reading Area */}
      {viewMode === "pdf" ? (
        <div className="animate-fade-up space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950">
            <span>
              📖 <strong>Kamil de Darou Minane (Warsh)</strong> — Version PDF officielle
            </span>
            <a
              href="/kamilou_warsh.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline text-emerald-800"
            >
              Ouvrir en plein écran ↗
            </a>
          </div>
          <iframe
            src="/kamilou_warsh.pdf"
            title="Kamil de Darou Minane (Warsh)"
            className="h-[70vh] w-full rounded-2xl border border-stone-200 bg-white"
          />
        </div>
      ) : (
        <>
          {/* Basmalah */}
          {showBasmalah && (
            <div
              dir="rtl"
              className={`mb-5 text-center text-2xl sm:text-3xl font-normal ${t.verseNum}`}
              style={{
                fontFamily:
                  "var(--font-scheherazade), var(--font-arabic), var(--font-amiri), serif",
              }}
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </div>
          )}

          {/* Fluid Mushaf-style Reading Area */}
          <div
            dir="rtl"
            className={`text-right ${t.text}`}
            style={{
              fontSize: `${fontSize}px`,
              lineHeight: 2.35,
              fontFamily:
                "var(--font-scheherazade), var(--font-arabic), var(--font-amiri), serif",
            }}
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
                    isCurrent ? t.highlight : t.hover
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
                  <span className={`inline-block ${t.verseNum} text-[0.82em] mx-1 font-normal`}>
                    ﴿{toArabicNumber(v.numberInSurah)}﴾
                  </span>{" "}
                </span>
              );
            })}
          </div>
        </>
      )}

      {/* Bottom Prev / Next Surah Navigation */}
      {(onPrevSurah || onNextSurah) && (
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-stone-200/50 pt-4">
          <button
            type="button"
            onClick={onPrevSurah}
            disabled={!onPrevSurah}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-stone-300 bg-white/90 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-white disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Sourate précédente
          </button>
          <button
            type="button"
            onClick={onNextSurah}
            disabled={!onNextSurah}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40 cursor-pointer"
          >
            Sourate suivante
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
