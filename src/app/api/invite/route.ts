import { cookies } from "next/headers";
import { checkCode, INVITE_COOKIE, isUnlocked } from "@/lib/gate";
import { slowDown, tooMany } from "@/lib/limit";

export async function GET() {
  return Response.json({ unlocked: await isUnlocked() });
}

export async function POST(request: Request) {
  if (tooMany(request, "invite", 10)) return slowDown();
  const body = await request.json().catch(() => null);
  const token = typeof body?.code === "string" ? checkCode(body.code.trim()) : null;
  if (!token) return Response.json({ error: "code" }, { status: 403 });
  (await cookies()).set(INVITE_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return Response.json({ unlocked: true });
}
