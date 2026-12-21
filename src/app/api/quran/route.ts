import { NextResponse } from "next/server";
import { RECITERS } from "@/lib/quran";

let cachedSurahs: unknown[] | null = null;

export async function GET() {
  try {
    if (!cachedSurahs) {
      const res = await fetch("https://api.alquran.cloud/v1/surah", {
        next: { revalidate: 86400 },
      });
      if (!res.ok) {
        throw new Error("Impossible de charger la liste des sourates");
      }
      const json = await res.json();
      cachedSurahs = json.data || [];
    }

    return NextResponse.json({
      surahs: cachedSurahs,
      reciters: RECITERS,
    });
  } catch (error) {
    console.error("Quran API error:", error);
    return NextResponse.json(
      { error: "Erreur lors du chargement des sourates", reciters: RECITERS },
      { status: 500 }
    );
  }
}
