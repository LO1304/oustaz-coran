import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const BASE_DIR = process.env.STORAGE_DIR || process.cwd();
export const UPLOADS_DIR = path.join(BASE_DIR, "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export async function saveAudioFile(file: File, prefix = "rec"): Promise<string> {
  const extFromType = file.type.includes("mp4")
    ? "m4a"
    : file.type.includes("ogg")
      ? "ogg"
      : file.type.includes("mpeg")
        ? "mp3"
        : "webm";

  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${extFromType}`;
  const fullPath = path.join(UPLOADS_DIR, filename);

  const arrayBuffer = await file.arrayBuffer();
  fs.writeFileSync(fullPath, Buffer.from(arrayBuffer));

  return filename;
}

export function getAudioFilePath(filename: string): string | null {
  const safeName = path.basename(filename);
  const fullPath = path.join(UPLOADS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return null;
  }
  return fullPath;
}
