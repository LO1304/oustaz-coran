import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const name = url.searchParams.get("name")?.trim();
  const db = getDb();

  if (!name) {
    const students = db
      .prepare("SELECT id, name, whatsapp, created_at FROM students ORDER BY name ASC")
      .all();
    return NextResponse.json({ students });
  }

  const student = db
    .prepare("SELECT * FROM students WHERE LOWER(name) = LOWER(?)")
    .get(name);

  // All sessions either assigned to this student OR where this student submitted
  const sessions = db
    .prepare(
      `SELECT DISTINCT s.id, s.code, s.title, s.surah_name, s.ayah_start, s.ayah_end, s.created_at,
        (SELECT COUNT(*) FROM session_items si WHERE si.session_id = s.id) as item_count
       FROM sessions s
       LEFT JOIN submissions sub ON sub.session_id = s.id AND LOWER(sub.student_name) = LOWER(?)
       WHERE LOWER(COALESCE(s.assigned_student, '')) = LOWER(?)
          OR sub.id IS NOT NULL
       ORDER BY s.created_at DESC`
    )
    .all(name, name);

  const submissions = db
    .prepare(
      `SELECT sub.*, s.code as session_code, s.title as session_title
       FROM submissions sub
       JOIN sessions s ON s.id = sub.session_id
       WHERE LOWER(sub.student_name) = LOWER(?)
       ORDER BY sub.created_at DESC`
    )
    .all(name);

  return NextResponse.json({
    student: student || null,
    sessions,
    submissions,
  });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const whatsapp = String(body.whatsapp || "").trim() || null;

  if (!name) {
    return NextResponse.json(
      { error: "Le prénom de l'élève est requis" },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM students WHERE LOWER(name) = LOWER(?)")
    .get(name);

  if (existing) {
    if (whatsapp) {
      db.prepare("UPDATE students SET whatsapp = ? WHERE LOWER(name) = LOWER(?)").run(
        whatsapp,
        name
      );
    }
    const updated = db
      .prepare("SELECT * FROM students WHERE LOWER(name) = LOWER(?)")
      .get(name);
    return NextResponse.json({ student: updated });
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare(
    "INSERT INTO students (id, name, whatsapp, created_at) VALUES (?, ?, ?, ?)"
  ).run(id, name, whatsapp, createdAt);

  const student = db.prepare("SELECT * FROM students WHERE id = ?").get(id);
  return NextResponse.json({ student }, { status: 201 });
}
