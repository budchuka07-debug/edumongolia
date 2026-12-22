import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";

const allowed = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);

export async function POST(request: Request) {
  const account = await currentChemistryAccount();
  if (!account || account.role !== "teacher") {
    return NextResponse.json({ ok: false, error: "teacher" }, { status: 401 });
  }
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !allowed.has(file.type) || file.size > 1_500_000) {
    return NextResponse.json({ ok: false, error: "file" }, { status: 400 });
  }
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/svg+xml" ? "svg" : "jpg";
  const name = `${randomBytes(8).toString("hex")}.${extension}`;
  const folder = path.join(process.cwd(), "data", "edu-chemistry-uploads");
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ ok: true, imagePath: `/api/chemistry/file/${name}` });
}
