import { NextResponse } from "next/server";
import { getDb, type SessionRow, type SessionItemRow } from "@/lib/db";
import { isTeacherAuthenticated } from "@/lib/auth";

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const db = getDb();

  const session = db
    .prepare("SELECT * FROM sessions WHERE code = ?")
    .get(code.toLowerCase()) as SessionRow | undefined;

  if (!session) {
    return NextResponse.json({ error: "Séance introuvable" }, { status: 404 });
  }

  const rawItems = db
    .prepare(
      "SELECT * FROM session_items WHERE session_id = ? ORDER BY order_index ASC"
    )
    .all(session.id) as unknown as SessionItemRow[];

  const items =
    rawItems.length > 0
      ? rawItems.map((it) => ({
          id: it.id,
          surah_number: it.surah_number,
          surah_name: it.surah_name,
          ayah_start: it.ayah_start,
          ayah_end: it.ayah_end,
          verses: it.verses_json ? JSON.parse(it.verses_json) : [],
        }))
      : session.verses_json
        ? [
            {
              id: session.id,
              surah_number: session.surah_number || 0,
              surah_name: session.surah_name || session.title,
              ayah_start: session.ayah_start || 1,
              ayah_end: session.ayah_end || 1,
              verses: JSON.parse(session.verses_json),
            },
          ]
        : [];

  const isTeacher = await isTeacherAuthenticated();
  const url = new URL(req.url);
  const studentName = url.searchParams.get("student")?.trim();

  let submissions: unknown[] = [];
  if (isTeacher) {
    submissions = db
      .prepare(
        "SELECT * FROM submissions WHERE session_id = ? ORDER BY created_at DESC"
      )
      .all(session.id);
  } else if (studentName) {
    submissions = db
      .prepare(
        "SELECT * FROM submissions WHERE session_id = ? AND LOWER(student_name) = LOWER(?) ORDER BY created_at DESC"
      )
      .all(session.id, studentName);
  }

  return NextResponse.json({
    session: {
      ...session,
      verses: session.verses_json ? JSON.parse(session.verses_json) : [],
    },
    items,
    submissions,
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const isTeacher = await isTeacherAuthenticated();
  if (!isTeacher) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const { code } = await context.params;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE code = ?").run(code.toLowerCase());
  return NextResponse.json({ ok: true });
}
