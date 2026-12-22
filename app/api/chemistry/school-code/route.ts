import { NextResponse } from "next/server";
import { currentSchoolAccess, grantSchoolSession, schoolCodeConfigured, schoolCodeMatches, schoolCookie } from "@/lib/chemistry/school";

export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: schoolCodeConfigured(),
    granted: await currentSchoolAccess(),
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const code = String(body.code ?? "");
  if (!schoolCodeConfigured()) {
    return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
  }
  if (!schoolCodeMatches(code)) {
    return NextResponse.json({ ok: false, error: "code" }, { status: 403 });
  }
  const id = await grantSchoolSession();
  const response = NextResponse.json({ ok: true, granted: true });
  response.cookies.set(schoolCookie(id));
  return response;
}
