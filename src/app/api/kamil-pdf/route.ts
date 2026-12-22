import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { getPageIndicesForSurahs } from "@/lib/mushaf-pages";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const surahsParam = url.searchParams.get("surahs");
    const download = url.searchParams.get("download") === "1";

    const pdfPath = path.join(process.cwd(), "public", "kamilou_warsh.pdf");
    if (!fs.existsSync(pdfPath)) {
      return NextResponse.json(
        { error: "Kamil PDF introuvable" },
        { status: 404 }
      );
    }

    const pdfBytes = fs.readFileSync(pdfPath);

    // If no specific surahs requested, serve full Kamil PDF
    if (!surahsParam) {
      return new NextResponse(pdfBytes, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": download
            ? 'attachment; filename="Kamil_Darou_Minane_Complet.pdf"'
            : 'inline; filename="Kamil_Darou_Minane_Complet.pdf"',
        },
      });
    }

    const surahNumbers = surahsParam
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 114);

    if (surahNumbers.length === 0) {
      return NextResponse.json(
        { error: "Numéros de sourates invalides" },
        { status: 400 }
      );
    }

    const srcDoc = await PDFDocument.load(pdfBytes);
    const totalPages = srcDoc.getPageCount();
    const indices = getPageIndicesForSurahs(surahNumbers).filter(
      (i) => i >= 0 && i < totalPages
    );

    const outDoc = await PDFDocument.create();
    const copiedPages = await outDoc.copyPages(srcDoc, indices);
    copiedPages.forEach((p) => outDoc.addPage(p));

    const outBytes = await outDoc.save();
    const filename = `Kamil_Darou_Minane_S${surahNumbers[0]}${
      surahNumbers.length > 1 ? `-S${surahNumbers[surahNumbers.length - 1]}` : ""
    }.pdf`;

    return new NextResponse(Buffer.from(outBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": download
          ? `attachment; filename="${filename}"`
          : `inline; filename="${filename}"`,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    console.error("Kamil PDF extract error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'extraction du Kamil PDF" },
      { status: 500 }
    );
  }
}
