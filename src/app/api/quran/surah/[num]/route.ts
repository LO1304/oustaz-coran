import { NextResponse } from "next/server";
import { fetchSurahVerses } from "@/lib/quran";

export async function GET(
  req: Request,
  context: { params: Promise<{ num: string }> }
) {
  const { num } = await context.params;
  const surahNumber = Number(num);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    return NextResponse.json(
      { error: "Sourate invalide (1 à 114)" },
      { status: 400 }
    );
  }

  const url = new URL(req.url);
  const reciterId = url.searchParams.get("reciter") || "warsh.darou_minane";
  const riwaya = url.searchParams.get("riwaya") === "hafs" ? "hafs" : "warsh";

  try {
    const data = await fetchSurahVerses(surahNumber, 1, 286, reciterId, riwaya);
    return NextResponse.json({
      surahNumber,
      surahName: data.surahName,
      verses: data.verses,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Erreur de chargement",
      },
      { status: 500 }
    );
  }
}
