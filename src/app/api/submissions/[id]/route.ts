import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isTeacherAuthenticated } from "@/lib/auth";
import { saveAudioFile } from "@/lib/storage";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const isTeacher = await isTeacherAuthenticated();
  if (!isTeacher) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM submissions WHERE id = ?")
    .get(id);

  if (!existing) {
    return NextResponse.json(
      { error: "Récitation introuvable" },
      { status: 404 }
    );
  }

  const contentType = req.headers.get("content-type") || "";
  let status = "validated";
  let teacherFeedback: string | null = null;
  let teacherAudioPath: string | null = null;

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    status = String(formData.get("status") || "validated");
    teacherFeedback = String(formData.get("teacherFeedback") || "").trim() || null;
    const audio = formData.get("teacherAudio");
    if (audio && audio instanceof File && audio.size > 0) {
      teacherAudioPath = await saveAudioFile(audio, "feedback");
    }
  } else {
    const body = await req.json();
    status = String(body.status || "validated");
    teacherFeedback = body.teacherFeedback ? String(body.teacherFeedback).trim() : null;
  }

  const reviewedAt = new Date().toISOString();

  db.prepare(
    `UPDATE submissions
     SET status = ?,
         teacher_feedback = COALESCE(?, teacher_feedback),
         teacher_audio_path = COALESCE(?, teacher_audio_path),
         reviewed_at = ?
     WHERE id = ?`
  ).run(status, teacherFeedback, teacherAudioPath, reviewedAt, id);

  const updated = db.prepare("SELECT * FROM submissions WHERE id = ?").get(id);
  return NextResponse.json({ submission: updated });
}
