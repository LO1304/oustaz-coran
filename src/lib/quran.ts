import type { VerseItem } from "./db";

export type Riwaya = "warsh" | "hafs";

export interface ReciterOption {
  id: string;
  name: string;
  style: string;
  riwaya: Riwaya;
  everyAyahFolder?: string;
}

export const RECITERS: ReciterOption[] = [
  {
    id: "warsh.yassin",
    name: "Yassin Al-Jazaery",
    style: "Warsh — clair et posé (Recommandé)",
    riwaya: "warsh",
    everyAyahFolder: "warsh_yassin_al_jazaery_64kbps",
  },
  {
    id: "warsh.dosary",
    name: "Ibrahim Al-Dosary",
    style: "Warsh — traditionnel",
    riwaya: "warsh",
    everyAyahFolder: "warsh_ibrahim_aldosary_128kbps",
  },
  {
    id: "warsh.abdulbasit",
    name: "Abdul Basit Abdus Samad",
    style: "Warsh — Murattal",
    riwaya: "warsh",
    everyAyahFolder: "warsh_Abdul_Basit_128kbps",
  },
  {
    id: "ar.husary",
    name: "Mahmoud Khalil Al-Husary",
    style: "Hafs — idéal pour le Tajwid & Hifz",
    riwaya: "hafs",
  },
  {
    id: "ar.alafasy",
    name: "Mishary Rashid Alafasy",
    style: "Hafs — clair & posé",
    riwaya: "hafs",
  },
  {
    id: "ar.minshawi",
    name: "Mohamed Siddiq Al-Minshawi",
    style: "Hafs — Murattal classique",
    riwaya: "hafs",
  },
];

export interface SurahSummary {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
}

function pad3(n: number): string {
  return String(n).padStart(3, "0");
}

export async function fetchSurahVerses(
  surahNumber: number,
  ayahStart: number,
  ayahEnd: number,
  reciterId: string,
  riwaya: Riwaya = "warsh"
): Promise<{ surahName: string; verses: VerseItem[] }> {
  const reciter = RECITERS.find((r) => r.id === reciterId);

  // Fetch Surah metadata + Hafs audio if needed
  const audioEditionId =
    reciter && !reciter.everyAyahFolder ? reciter.id : "ar.husary";

  const alquranUrl = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,${encodeURIComponent(audioEditionId)}`;
  const alquranRes = await fetch(alquranUrl, { next: { revalidate: 86400 } });
  if (!alquranRes.ok) {
    throw new Error(`Erreur API Coran (${alquranRes.status})`);
  }
  const alquranJson = await alquranRes.json();
  if (
    alquranJson.code !== 200 ||
    !Array.isArray(alquranJson.data) ||
    alquranJson.data.length < 2
  ) {
    throw new Error("Réponse invalide de l'API Coran");
  }

  const textEdition = alquranJson.data[0];
  const audioEdition = alquranJson.data[1];

  // If Warsh text is requested, fetch Warsh chapter text
  let warshMap: Map<number, string> | null = null;
  if (riwaya === "warsh") {
    const warshUrl = `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-quranwarsh/${surahNumber}.json`;
    const warshRes = await fetch(warshUrl, { next: { revalidate: 86400 } });
    if (warshRes.ok) {
      const warshJson = await warshRes.json();
      if (Array.isArray(warshJson.chapter)) {
        warshMap = new Map<number, string>();
        for (const v of warshJson.chapter) {
          warshMap.set(Number(v.verse), String(v.text));
        }
      }
    }
  }

  const start = Math.max(1, ayahStart);
  const end = Math.min(textEdition.numberOfAyahs, ayahEnd);

  const verses: VerseItem[] = [];
  for (let i = 0; i < textEdition.ayahs.length; i++) {
    const t = textEdition.ayahs[i];
    const a = audioEdition.ayahs[i];
    const numInSurah = t.numberInSurah;
    if (numInSurah >= start && numInSurah <= end) {
      const textHafs = String(t.text);
      const textWarsh = warshMap?.get(numInSurah) || textHafs;
      const verseText = riwaya === "warsh" ? textWarsh : textHafs;
      const verseAudio = reciter?.everyAyahFolder
        ? `https://everyayah.com/data/warsh/${reciter.everyAyahFolder}/${pad3(surahNumber)}${pad3(numInSurah)}.mp3`
        : a?.audio || a?.audioSecondary?.[0] || "";

      verses.push({
        numberInSurah: numInSurah,
        text: verseText,
        textWarsh,
        textHafs,
        audio: verseAudio,
      });
    }
  }

  return {
    surahName: `${textEdition.englishName} (${textEdition.name})`,
    verses,
  };
}
