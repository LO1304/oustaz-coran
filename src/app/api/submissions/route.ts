import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { saveAudioFile } from "@/lib/storage";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const sessionId = String(formData.get("sessionId") || "").trim();
    const sessionItemId = String(formData.get("sessionItemId") || "").trim() || null;
    const studentName = String(formData.get("studentName") || "").trim();
    const studentWhatsapp = String(formData.get("studentWhatsapp") || "").trim() || null;
    const note = String(formData.get("note") || "").trim() || null;
    const audio = formData.get("audio");

    if (!sessionId || !studentName) {
      return NextResponse.json(
        { error: "Le prénom de l'élève et la séance sont requis" },
        { status: 400 }
      );
    }

    const db = getDb();
    const session = db
      .prepare("SELECT id FROM sessions WHERE id = ?")
      .get(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: "Séance introuvable" },
        { status: 404 }
      );
    }

    let audioPath: string | null = null;
    if (audio && audio instanceof File && audio.size > 0) {
      audioPath = await saveAudioFile(audio, "eleve");
    }

    if (!audioPath && !note) {
      return NextResponse.json(
        { error: "Veuillez enregistrer un audio ou écrire une récitation" },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    // Ensure student profile exists
    const existingStudent = db
      .prepare("SELECT id FROM students WHERE LOWER(name) = LOWER(?)")
      .get(studentName);
    if (!existingStudent) {
      db.prepare(
        "INSERT INTO students (id, name, whatsapp, created_at) VALUES (?, ?, ?, ?)"
      ).run(crypto.randomUUID(), studentName, studentWhatsapp, createdAt);
    } else if (studentWhatsapp) {
      db.prepare(
        "UPDATE students SET whatsapp = ? WHERE LOWER(name) = LOWER(?)"
      ).run(studentWhatsapp, studentName);
    }

    db.prepare(
      `INSERT INTO submissions (
        id, session_id, session_item_id, student_name, student_whatsapp, audio_path, note, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(id, sessionId, sessionItemId, studentName, studentWhatsapp, audioPath, note, createdAt);

    const submission = db
      .prepare("SELECT * FROM submissions WHERE id = ?")
      .get(id);

    return NextResponse.json({ submission }, { status: 201 });
  } catch (error) {
    console.error("Submission error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'envoi de la récitation" },
      { status: 500 }
    );
  }
}
