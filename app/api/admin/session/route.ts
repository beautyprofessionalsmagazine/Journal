import { NextResponse } from "next/server";
import { createAdminSession, hasAdminSession, verifyAdminPassword } from "@/features/admin/server/admin-auth";
const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
export async function GET() {
  const authenticated = await hasAdminSession();
  return NextResponse.json({ authenticated }, { status: authenticated ? 200 : 401, headers });
}
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Недопустимый запрос." }, { status: 403, headers });
  const body = await request.json().catch(() => null);
  if (typeof body?.password !== "string" || body.password.length > 1024 || !(await verifyAdminPassword(body.password))) return NextResponse.json({ error: "Неверный пароль." }, { status: 401, headers });
  await createAdminSession();
  return NextResponse.json({ authenticated: true }, { headers });
}
