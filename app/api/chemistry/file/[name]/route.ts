import fs from "node:fs";
import path from "node:path";

const types: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  if (!/^[a-z0-9]+\.(png|jpg|webp|svg)$/.test(name)) {
    return new Response("Not found", { status: 404 });
  }
  const file = path.join(process.cwd(), "data", "edu-chemistry-uploads", name);
  try {
    const bytes = fs.readFileSync(/*turbopackIgnore: true*/ file);
    const extension = name.split(".").pop() ?? "png";
    return new Response(bytes, { headers: { "Content-Type": types[extension] ?? "application/octet-stream" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
