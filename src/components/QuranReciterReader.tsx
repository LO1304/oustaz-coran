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
  Maximize2,
  Minimize2,
  BookOpen,
  ScrollText,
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

type MushafTheme = "touba" | "qadr" | "emeraude" | "papier";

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
    cartouche: string;
  }
> = {
  touba: {
    label: "Manuscrit de Touba",
    card: "bg-[#fbf4e4]",
    border: "border-[#c6922c]/70",
    text: "text-[#1a1612]",
    verseNum: "text-[#9a6b16]",
    highlight: "bg-[#c6922c]/25 text-[#0f2942]",
    hover: "hover:bg-[#c6922c]/12",
    subtext: "text-[#6b5a42]",
    swatch: "bg-[#fbf4e4] border-[#c6922c]",
    cartouche: "bg-[#0f2942] text-[#f7e7c4] border-[#c6922c]",
  },
  qadr: {
    label: "Nuit de Qadr",
    card: "bg-[#0b1528]",
    border: "border-[#d4af37]/60",
    text: "text-[#f5efe2]",
    verseNum: "text-[#e5b84b]",
    highlight: "bg-[#e5b84b]/25 text-white",
    hover: "hover:bg-white/10",
    subtext: "text-slate-300",
    swatch: "bg-[#0b1528] border-[#e5b84b]",
    cartouche: "bg-[#152544] text-[#f5d57a] border-[#e5b84b]/60",
  },
  emeraude: {
    label: "Émeraude Royale",
    card: "bg-[#edf5ef]",
    border: "border-[#0b4f3a]/50",
    text: "text-[#0b2e22]",
    verseNum: "text-[#0b4f3a]",
    highlight: "bg-[#0b4f3a]/15 text-[#062118]",
    hover: "hover:bg-[#0b4f3a]/10",
    subtext: "text-[#2c5c4b]",
    swatch: "bg-[#d5ebd9] border-[#0b4f3a]",
    cartouche: "bg-[#0b4f3a] text-[#f6efe2] border-[#c6922c]",
  },
  papier: {
    label: "Papier Pur",
    card: "bg-white",
    border: "border-stone-300",
    text: "text-zinc-950",
    verseNum: "text-[#0f2942]",
    highlight: "bg-amber-100 text-zinc-950",
    hover: "hover:bg-stone-100",
    subtext: "text-stone-500",
    swatch: "bg-white border-stone-400",
    cartouche: "bg-stone-900 text-white border-stone-700",
  },
};

interface QuranReciterReaderProps {
  verses: Verse[];
  surahNumber?: number;
  surahName?: string;
  reciterName?: string;
  defaultRiwaya?: "warsh" | "hafs";
  lessonSurahNumbers?: number[];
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
  lessonSurahNumbers,
  autoPlay = false,
  onSurahEnded,
  onPrevSurah,
  onNextSurah,
}: QuranReciterReaderProps) {
  const [riwaya, setRiwaya] = useState<"warsh" | "hafs">(defaultRiwaya);
  const [viewMode, setViewMode] = useState<"text" | "pdf">("text");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [readingStyle, setReadingStyle] = useState<"scroll" | "pages">("scroll");
  const [pageIdx, setPageIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const [theme, setTheme] = useState<MushafTheme>("touba");
  const [fontSize, setFontSize] = useState<number>(38);
  const [isBold, setIsBold] = useState<boolean>(true);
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
        artist: reciterName || "Kamil de Darou Minane",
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
      const next = Math.min(56, Math.max(26, prev + delta));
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
      if (
        verse.audioStart !== undefined &&
        Math.abs(audio.currentTime - startOffset) > 0.5
      ) {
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
    surahNumber &&
    surahNumber !== 1 &&
    surahNumber !== 9 &&
    verses[0]?.numberInSurah === 1;

  const surahsForPdf =
    lessonSurahNumbers && lessonSurahNumbers.length > 0
      ? lessonSurahNumbers
      : surahNumber
        ? [surahNumber]
        : [];
  const pdfQuery =
    surahsForPdf.length > 0 ? `?surahs=${surahsForPdf.join(",")}` : "";
  const pdfViewUrl = `/api/kamil-pdf${pdfQuery}`;
  const pdfDownloadUrl = `/api/kamil-pdf${pdfQuery ? `${pdfQuery}&download=1` : "?download=1"}`;

  const VERSES_PER_PAGE = 7;
  const totalPages = Math.max(1, Math.ceil(verses.length / VERSES_PER_PAGE));
  const safePageIdx = Math.min(pageIdx, totalPages - 1);
  const visibleVerses =
    readingStyle === "pages"
      ? verses.slice(
          safePageIdx * VERSES_PER_PAGE,
          (safePageIdx + 1) * VERSES_PER_PAGE
        )
      : verses;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || readingStyle !== "pages") return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(diff) > 45) {
      if (diff > 0 && safePageIdx + 1 < totalPages) {
        setPageIdx((p) => p + 1);
      } else if (diff < 0 && safePageIdx > 0) {
        setPageIdx((p) => p - 1);
      }
    }
  };

  return (
    <div
      className={`${
        isFullscreen
          ? `fixed inset-0 z-50 overflow-y-auto ${t.card} p-4 sm:p-8`
          : `animate-fade-up mushaf-frame rounded-3xl border-2 ${t.border} ${t.card} p-4 sm:p-8`
      } transition-colors duration-300`}
    >
      {/* Ornate Surah Cartouche Header */}
      <div
        className={`mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 ${t.cartouche}`}
      >
        <span className="text-xs sm:text-sm font-bold tracking-wide">
          ✦ {surahName || "Mushaf"}
        </span>
        <div className="flex items-center gap-2">
          {reciterName && (
            <span className="hidden sm:inline text-[11px] opacity-85">
              {reciterName}
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="btn-tactile inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25 cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Fermer
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Plein écran
              </>
            )}
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 border-b border-[#c6922c]/25 pb-4">
        {/* Row 1: Audio Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={togglePlayAll}
              className="btn-tactile inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0f2942] px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-[#f7e7c4] shadow-sm hover:bg-[#163859] cursor-pointer"
            >
              {isPlayingAll ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Pause</span>
                  <span className="flex items-end gap-0.5 h-3.5 ml-0.5">
                    <span
                      className="w-0.5 h-full bg-[#e5b84b] rounded-full wave-bar"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      className="w-0.5 h-full bg-[#e5b84b] rounded-full wave-bar"
                      style={{ animationDelay: "180ms" }}
                    />
                    <span
                      className="w-0.5 h-full bg-[#e5b84b] rounded-full wave-bar"
                      style={{ animationDelay: "360ms" }}
                    />
                  </span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-[#e5b84b]" />
                  Écouter
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLoopVerse((v) => !v)}
              className={`btn-tactile inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                loopVerse
                  ? "border-[#c6922c] bg-[#c6922c] text-white"
                  : "border-[#c6922c]/40 bg-white/90 text-stone-800 hover:bg-white"
              }`}
              title="Répéter le verset en boucle"
            >
              <Repeat className="h-3.5 w-3.5" />
              Répéter
            </button>

            <select
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              className="min-h-[42px] rounded-full border border-[#c6922c]/40 bg-white/90 px-3 py-1.5 text-xs font-medium text-stone-800"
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
            className={`btn-tactile inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              hideText
                ? "border-[#0f2942] bg-[#0f2942] text-white"
                : "border-[#c6922c]/40 bg-white/90 text-stone-800 hover:bg-white"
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

        {/* Row 2: Warsh/Hafs + PDF Leçon + Themes + Font Size */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {hasBothRiwayat && (
              <div className="flex rounded-full border border-[#c6922c]/40 bg-white/85 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setRiwaya("warsh")}
                  className={`rounded-full px-3 py-1 transition cursor-pointer ${
                    riwaya === "warsh"
                      ? "bg-[#0f2942] text-[#f7e7c4] shadow-sm"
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
                      ? "bg-[#0f2942] text-[#f7e7c4] shadow-sm"
                      : "text-stone-700"
                  }`}
                >
                  Hafs (حفص)
                </button>
              </div>
            )}

            <div className="flex rounded-full border border-[#c6922c]/40 bg-white/85 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode("text")}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  viewMode === "text"
                    ? "bg-[#c6922c] text-white shadow-sm"
                    : "text-stone-700"
                }`}
              >
                Mushaf
              </button>
              <button
                type="button"
                onClick={() => setViewMode("pdf")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition cursor-pointer ${
                  viewMode === "pdf"
                    ? "bg-[#c6922c] text-white shadow-sm"
                    : "text-stone-700"
                }`}
              >
                <FileText className="h-3 w-3" />
                Kamil PDF (Leçon)
              </button>
            </div>

            <div className="flex rounded-full border border-[#c6922c]/40 bg-white/85 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setReadingStyle("scroll")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition cursor-pointer ${
                  readingStyle === "scroll"
                    ? "bg-[#0f2942] text-[#f7e7c4]"
                    : "text-stone-700"
                }`}
                title="Faire défiler verticalement"
              >
                <ScrollText className="h-3 w-3" />
                Défiler
              </button>
              <button
                type="button"
                onClick={() => {
                  setReadingStyle("pages");
                  setPageIdx(0);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition cursor-pointer ${
                  readingStyle === "pages"
                    ? "bg-[#0f2942] text-[#f7e7c4]"
                    : "text-stone-700"
                }`}
                title="Tourner les pages de gauche à droite"
              >
                <BookOpen className="h-3 w-3" />
                Pages ↔
              </button>
            </div>

            <a
              href={pdfDownloadUrl}
              download
              className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[#c6922c] bg-[#fff9ec] px-3 py-1 text-xs font-semibold text-[#8a5d0e] hover:bg-[#f7e7c4]"
              title="Extraire et télécharger le PDF exact de cette leçon"
            >
              <Download className="h-3 w-3" />
              Extraire PDF
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <Palette className={`h-3.5 w-3.5 ${t.subtext}`} />
              {(Object.keys(THEMES) as MushafTheme[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => changeTheme(key)}
                  title={THEMES[key].label}
                  className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                    THEMES[key].swatch
                  } ${theme === key ? "ring-2 ring-[#c6922c] ring-offset-1" : ""}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-full border border-[#c6922c]/40 bg-white/90 px-2 py-0.5 text-xs font-bold text-stone-800">
              <button
                type="button"
                onClick={() => changeFontSize(-4)}
                className="px-1.5 py-0.5 hover:text-[#0f2942] cursor-pointer"
              >
                A-
              </button>
              <span className="text-stone-300">|</span>
              <button
                type="button"
                onClick={() => changeFontSize(4)}
                className="px-1.5 py-0.5 hover:text-[#0f2942] cursor-pointer"
              >
                A+
              </button>
              <span className="text-stone-300">|</span>
              <button
                type="button"
                onClick={() => setIsBold((b) => !b)}
                className={`px-1.5 py-0.5 rounded-full cursor-pointer ${
                  isBold ? "bg-[#0f2942] text-[#f7e7c4]" : "text-stone-600"
                }`}
                title="Écriture grasse pour débutants"
              >
                Gras
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Kamil PDF Extracted Lesson Viewer OR Mushaf Text */}
      {viewMode === "pdf" ? (
        <div className="animate-fade-up space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0f2942]/5 border border-[#c6922c]/40 p-3 text-xs text-stone-800">
            <span>
              📖 <strong>Kamil de Darou Minane</strong> — Pages exactes de votre leçon
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="https://khassidaenpdf.net/BOOKS/Alxuraan.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline text-[#9a6b16]"
              >
                Alxuraan.pdf complet ↗
              </a>
              <a
                href={pdfViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline text-[#0f2942]"
              >
                Ouvrir en plein écran ↗
              </a>
            </div>
          </div>
          <iframe
            src={pdfViewUrl}
            title="Kamil de Darou Minane — Leçon PDF"
            className="h-[70vh] w-full rounded-2xl border border-[#c6922c]/40 bg-white"
          />
        </div>
      ) : (
        <>
          <p className={`mb-3 text-xs ${t.subtext}`}>
            💡 Touchez n&apos;importe quel verset pour l&apos;écouter directement.
          </p>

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

          <div
            dir="rtl"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`text-right ${t.text}`}
            style={{
              fontSize: `${fontSize}px`,
              fontWeight: isBold ? 700 : 400,
              lineHeight: 2.5,
              wordSpacing: "0.14em",
              fontFamily:
                "var(--font-arabic), var(--font-scheherazade), var(--font-amiri), serif",
            }}
          >
            {visibleVerses.map((v) => {
              const idx = verses.findIndex(
                (item) => item.numberInSurah === v.numberInSurah
              );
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
                      setPeekedVerses((p) => ({
                        ...p,
                        [v.numberInSurah]: true,
                      }));
                    } else {
                      playVerseAt(idx, false);
                    }
                  }}
                  className={`inline rounded-xl px-1.5 py-0.5 transition cursor-pointer ${
                    isCurrent ? t.highlight : t.hover
                  }`}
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
                  <span
                    className={`inline-block ${t.verseNum} text-[0.82em] mx-1 font-normal`}
                  >
                    ﴿{toArabicNumber(v.numberInSurah)}﴾
                  </span>{" "}
                </span>
              );
            })}
          </div>

          {readingStyle === "pages" && totalPages > 1 && (
            <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-[#c6922c]/40 bg-white/80 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                disabled={safePageIdx === 0}
                className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[#0f2942] px-3.5 py-1.5 text-xs font-semibold text-[#f7e7c4] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Page préc.
              </button>
              <span className="text-xs font-bold text-[#0f2942]">
                Page {safePageIdx + 1} / {totalPages} (glissez ↔)
              </span>
              <button
                type="button"
                onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
                disabled={safePageIdx >= totalPages - 1}
                className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[#0f2942] px-3.5 py-1.5 text-xs font-semibold text-[#f7e7c4] disabled:opacity-40 cursor-pointer"
              >
                Page suiv.
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Prev / Next Surah Navigation */}
      {(onPrevSurah || onNextSurah) && (
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#c6922c]/25 pt-4">
          <button
            type="button"
            onClick={onPrevSurah}
            disabled={!onPrevSurah}
            className="btn-tactile inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#c6922c]/40 bg-white/90 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-white disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Précédente
          </button>
          <button
            type="button"
            onClick={onNextSurah}
            disabled={!onNextSurah}
            className="btn-tactile inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#0f2942] px-4 py-2 text-xs font-semibold text-[#f7e7c4] hover:bg-[#163859] disabled:opacity-40 cursor-pointer"
          >
            Suivante
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
