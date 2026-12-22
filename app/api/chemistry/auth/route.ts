import { NextResponse } from "next/server";
import {
  chemistryAuthMode,
  currentChemistryAccount,
  registerChemistryAccount,
  sessionCookie,
  signInChemistryAccount,
  signOutChemistryAccount,
} from "@/lib/chemistry/auth";
import { ChemistryStoreError } from "@/lib/chemistry/store";
import { CHEM_SESSION_COOKIE, type ChemRole } from "@/lib/chemistry/types";

export async function GET() {
  const account = await currentChemistryAccount();
  return NextResponse.json({ ok: true, account, mode: chemistryAuthMode() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body.action ?? "");

    if (action === "out") {
      await signOutChemistryAccount();
      const response = NextResponse.json({ ok: true });
      response.cookies.set(CHEM_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
      return response;
    }

    const email = String(body.email ?? "");
    const password = String(body.password ?? "");
    if (action === "up") {
      const role: ChemRole = body.role === "teacher" ? "teacher" : "student";
      const result = await registerChemistryAccount({
        email,
        password,
        name: String(body.name ?? ""),
        role,
        grade: Number(body.grade) || 6,
      });
      if (!result.ok) return NextResponse.json(result, { status: 400 });
      if ("confirm" in result && result.confirm) {
        return NextResponse.json({ ok: true, confirm: true, account: null, mode: chemistryAuthMode() });
      }
      const response = NextResponse.json({ ok: true, account: result.account, mode: chemistryAuthMode() });
      if (result.sessionId) response.cookies.set(sessionCookie(result.sessionId));
      return response;
    }

    const result = await signInChemistryAccount(email, password);
    if (!result.ok) return NextResponse.json(result, { status: 400 });
    const response = NextResponse.json({ ok: true, account: result.account, mode: chemistryAuthMode() });
    if (result.sessionId) response.cookies.set(sessionCookie(result.sessionId));
    return response;
  } catch (error) {
    if (error instanceof ChemistryStoreError) {
      return NextResponse.json({ ok: false, error: "store", detail: error.message }, { status: 503 });
    }
    throw error;
  }
}
