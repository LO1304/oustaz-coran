import { NextResponse } from "next/server";
import fs from "node:fs";
import { getAudioFilePath } from "@/lib/storage";

export async function GET(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const filePath = getAudioFilePath(filename);

  if (!filePath) {
    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  const ext = filePath.split(".").pop()?.toLowerCase();
  const contentType =
    ext === "mp3"
      ? "audio/mpeg"
      : ext === "ogg"
        ? "audio/ogg"
        : ext === "m4a"
          ? "audio/mp4"
          : "audio/webm";

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(buffer.length),
      "Accept-Ranges": "bytes",
    },
  });
}
