import { NextResponse } from "next/server";
import {
  DEFAULT_TEACHER_PIN,
  TEACHER_COOKIE_NAME,
  isTeacherAuthenticated,
} from "@/lib/auth";

export async function GET() {
  const authenticated = await isTeacherAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const pin = String(body.pin ?? "").trim();

  if (pin !== DEFAULT_TEACHER_PIN) {
    return NextResponse.json(
      { error: "Code PIN incorrect" },
      { status: 401 }
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(TEACHER_COOKIE_NAME, `valid_${DEFAULT_TEACHER_PIN}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(TEACHER_COOKIE_NAME);
  return res;
}
