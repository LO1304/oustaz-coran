import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb, generateShortCode } from "@/lib/db";
import { isTeacherAuthenticated } from "@/lib/auth";
import { fetchSurahVerses } from "@/lib/quran";
import { saveAudioFile } from "@/lib/storage";

interface ItemInput {
  surahNumber: number;
  ayahStart: number;
  ayahEnd: number;
}

export async function GET() {
  const isAuth = await isTeacherAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const db = getDb();
  const sessions = db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM submissions sub WHERE sub.session_id = s.id) as submission_count,
        (SELECT COUNT(*) FROM submissions sub WHERE sub.session_id = s.id AND sub.status = 'pending') as pending_count,
        (SELECT COUNT(*) FROM session_items si WHERE si.session_id = s.id) as item_count,
        (SELECT COUNT(DISTINCT sub.session_item_id) FROM submissions sub WHERE sub.session_id = s.id AND sub.session_item_id IS NOT NULL AND sub.status IN ('validated', 'excellent')) as mastered_count
       FROM sessions s
       ORDER BY s.created_at DESC`
    )
    .all();

  return NextResponse.json({ sessions });
}

export async function POST(req: Request) {
  const isAuth = await isTeacherAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const title = String(formData.get("title") || "").trim();
    const assignedStudent = String(formData.get("assignedStudent") || "").trim() || null;
    const riwaya = String(formData.get("riwaya") || "warsh") === "hafs" ? "hafs" : "warsh";
    const reciterId = String(formData.get("reciterId") || "warsh.darou_minane").trim();
    const customText = String(formData.get("customText") || "").trim() || null;
    const instructions = String(formData.get("instructions") || "").trim() || null;
    const teacherAudio = formData.get("teacherAudio");

    const itemsJsonRaw = formData.get("itemsJson");
    let itemsInput: ItemInput[] = [];

    if (itemsJsonRaw) {
      try {
        const parsed = JSON.parse(String(itemsJsonRaw));
        if (Array.isArray(parsed)) {
          itemsInput = parsed
            .filter((x) => Number(x.surahNumber) >= 1 && Number(x.surahNumber) <= 114)
            .map((x) => ({
              surahNumber: Number(x.surahNumber),
              ayahStart: Math.max(1, Number(x.ayahStart) || 1),
              ayahEnd: Math.max(1, Number(x.ayahEnd) || 10),
            }));
        }
      } catch {
        itemsInput = [];
      }
    } else {
      const surahNumberRaw = formData.get("surahNumber");
      const surahNumber = surahNumberRaw ? Number(surahNumberRaw) : 0;
      if (surahNumber >= 1 && surahNumber <= 114) {
        itemsInput = [
          {
            surahNumber,
            ayahStart: Number(formData.get("ayahStart")) || 1,
            ayahEnd: Number(formData.get("ayahEnd")) || 10,
          },
        ];
      }
    }

    const fetchedItems = await Promise.all(
      itemsInput.map(async (item) => {
        const fetched = await fetchSurahVerses(
          item.surahNumber,
          item.ayahStart,
          item.ayahEnd,
          reciterId,
          riwaya
        );
        return {
          surahNumber: item.surahNumber,
          surahName: fetched.surahName,
          ayahStart: item.ayahStart,
          ayahEnd: item.ayahEnd,
          versesJson: JSON.stringify(fetched.verses),
        };
      })
    );

    const first = fetchedItems[0] || null;
    const finalTitle =
      title ||
      (fetchedItems.length > 1
        ? `Parcours (${fetchedItems.length} sourates)`
        : first
          ? `${first.surahName} (v.${first.ayahStart}-${first.ayahEnd})`
          : "Séance de récitation");

    let teacherAudioPath: string | null = null;
    if (teacherAudio && teacherAudio instanceof File && teacherAudio.size > 0) {
      teacherAudioPath = await saveAudioFile(teacherAudio, "oustaz");
    }

    const db = getDb();
    const id = crypto.randomUUID();
    let code = generateShortCode(6);
    while (db.prepare("SELECT 1 FROM sessions WHERE code = ?").get(code)) {
      code = generateShortCode(6);
    }

    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO sessions (
        id, code, title, assigned_student, surah_number, surah_name, ayah_start, ayah_end,
        reciter_id, custom_text, instructions, teacher_audio_path, verses_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      code,
      finalTitle,
      assignedStudent,
      first ? first.surahNumber : null,
      first ? first.surahName : null,
      first ? first.ayahStart : null,
      first ? first.ayahEnd : null,
      reciterId,
      customText,
      instructions,
      teacherAudioPath,
      first ? first.versesJson : null,
      createdAt
    );

    const insertItem = db.prepare(
      `INSERT INTO session_items (
        id, session_id, order_index, surah_number, surah_name, ayah_start, ayah_end, verses_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    fetchedItems.forEach((fi, idx) => {
      insertItem.run(
        crypto.randomUUID(),
        id,
        idx,
        fi.surahNumber,
        fi.surahName,
        fi.ayahStart,
        fi.ayahEnd,
        fi.versesJson
      );
    });

    const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    console.error("Create session error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
