import { cookies } from "next/headers";

export const TEACHER_COOKIE_NAME = "oustaz_auth";
export const DEFAULT_TEACHER_PIN = process.env.OUSTAZ_PIN || "1304";

export async function isTeacherAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TEACHER_COOKIE_NAME)?.value;
  return token === `valid_${DEFAULT_TEACHER_PIN}`;
}
