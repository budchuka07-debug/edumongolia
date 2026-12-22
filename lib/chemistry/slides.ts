import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { ChemLessonSlides } from "./types";

const execFileAsync = promisify(execFile);

export const MAX_SLIDE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const pptMagic = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

export function slidesRoot() {
  const preferred = path.join(process.cwd(), "data", "edu-chemistry-uploads", "lessons");
  try {
    fs.mkdirSync(preferred, { recursive: true });
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), "edu-chemistry-uploads", "lessons");
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

export function lessonSlideDir(lessonId: string) {
  if (!/^lesson-[a-z0-9-]+$/.test(lessonId)) return null;
  return path.join(slidesRoot(), lessonId);
}

export function detectSlideKind(fileName: string, bytes: Buffer): "ppt" | "pptx" | null {
  const lower = fileName.toLowerCase();
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (lower.endsWith(".pptx") || lower.endsWith(".ppt"))) {
    return "pptx";
  }
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(pptMagic) && (lower.endsWith(".ppt") || lower.endsWith(".pptx"))) {
    return "ppt";
  }
  return null;
}

function safeOriginalName(fileName: string, kind: "ppt" | "pptx") {
  const base = path.basename(fileName).replace(/[^\w.\- ()\u0400-\u04FF]+/g, "_").slice(0, 80);
  if (base.toLowerCase().endsWith(`.${kind}`)) return base;
  return `lesson.${kind}`;
}

async function convertToSlideImages(sourcePath: string, outDir: string) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "chem-slides-"));
  const profile = path.join(work, "lo-profile");
  fs.mkdirSync(profile, { recursive: true });
  try {
    await execFileAsync(
      "soffice",
      [
        "--headless",
        "--nologo",
        "--nolockcheck",
        "--norestore",
        `-env:UserInstallation=file://${profile}`,
        "--convert-to",
        "pdf",
        "--outdir",
        work,
        sourcePath,
      ],
      { timeout: 90_000 },
    );
    const pdf = fs.readdirSync(work).find((name) => name.toLowerCase().endsWith(".pdf"));
    if (!pdf) return 0;
    await execFileAsync("pdftoppm", ["-png", "-r", "110", path.join(work, pdf), path.join(outDir, "slide")], {
      timeout: 60_000,
    });
    return fs.readdirSync(outDir).filter((name) => /^slide-\d+\.png$/.test(name)).length;
  } catch {
    return 0;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

function decodeXml(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export async function extractPptxText(filePath: string) {
  try {
    const listed = await execFileAsync("unzip", ["-Z1", filePath], { timeout: 15_000 });
    const slides = listed.stdout
      .split("\n")
      .map((name) => name.trim())
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
      .sort((left, right) => Number(left.match(/\d+/)?.[0] ?? 0) - Number(right.match(/\d+/)?.[0] ?? 0));
    const textSlides: string[] = [];
    for (const slide of slides) {
      const xml = await execFileAsync("unzip", ["-p", filePath, slide], { timeout: 15_000, maxBuffer: 5_000_000 });
      const texts = [...xml.stdout.matchAll(/<a:t[^>]*>([^<]*)<\/a:t>/g)].map((match) => decodeXml(match[1]).trim()).filter(Boolean);
      textSlides.push(texts.join("\n"));
    }
    return textSlides;
  } catch {
    return [];
  }
}

export async function storeLessonSlides(input: {
  lessonId: string;
  fileName: string;
  bytes: Buffer;
}): Promise<ChemLessonSlides | null> {
  const kind = detectSlideKind(input.fileName, input.bytes);
  const dir = lessonSlideDir(input.lessonId);
  if (!kind || !dir || input.bytes.length === 0 || input.bytes.length > MAX_SLIDE_BYTES) return null;

  fs.mkdirSync(dir, { recursive: true });
  for (const name of fs.readdirSync(dir)) {
    if (name.startsWith("original.") || /^slide-\d+\.png$/.test(name)) {
      fs.rmSync(path.join(dir, name), { force: true });
    }
  }
  const storedName = `original.${kind}`;
  const storedPath = path.join(dir, storedName);
  fs.writeFileSync(storedPath, input.bytes);

  const imageCount = await convertToSlideImages(storedPath, dir);
  const textSlides = kind === "pptx" ? await extractPptxText(storedPath) : [];
  const preview = imageCount > 0 ? "images" : textSlides.some(Boolean) ? "text" : "none";

  return {
    originalName: safeOriginalName(input.fileName, kind),
    kind,
    slideCount: imageCount || textSlides.length,
    preview,
    textSlides: preview === "text" ? textSlides : [],
  };
}

export function slideFilePath(lessonId: string, part: "original" | "slide", slideNumber: number, kind: "ppt" | "pptx") {
  const dir = lessonSlideDir(lessonId);
  if (!dir) return null;
  if (part === "original") return path.join(dir, `original.${kind}`);
  if (!Number.isInteger(slideNumber) || slideNumber < 1 || slideNumber > 200) return null;
  return path.join(dir, `slide-${slideNumber}.png`);
}

const imageTypes: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function detectLessonImage(fileName: string, bytes: Buffer, mime: string) {
  const lower = fileName.toLowerCase();
  const png = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const jpg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const webp = bytes.length >= 12 && bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
  if (png && (mime === "image/png" || lower.endsWith(".png"))) return { extension: "png", contentType: "image/png" };
  if (jpg && (mime === "image/jpeg" || lower.endsWith(".jpg") || lower.endsWith(".jpeg"))) return { extension: "jpg", contentType: "image/jpeg" };
  if (webp && (mime === "image/webp" || lower.endsWith(".webp"))) return { extension: "webp", contentType: "image/webp" };
  if (imageTypes[mime] && (png || jpg || webp)) return { extension: imageTypes[mime], contentType: mime };
  return null;
}

export function storeLessonImage(input: { lessonId: string; fileName: string; bytes: Buffer; mime: string; index: number }) {
  const detected = detectLessonImage(input.fileName, input.bytes, input.mime);
  const dir = lessonSlideDir(input.lessonId);
  if (!detected || !dir || input.bytes.length === 0 || input.bytes.length > MAX_IMAGE_BYTES) return null;
  fs.mkdirSync(dir, { recursive: true });
  const storedName = `image-${input.index}.${detected.extension}`;
  fs.writeFileSync(path.join(dir, storedName), input.bytes);
  const originalName = path.basename(input.fileName).replace(/[^\w.\- ()\u0400-\u04FF]+/g, "_").slice(0, 80) || storedName;
  return { originalName, storedName, contentType: detected.contentType };
}

export function lessonImagePath(lessonId: string, storedName: string) {
  const dir = lessonSlideDir(lessonId);
  if (!dir || !/^image-\d+\.(png|jpg|webp)$/.test(storedName)) return null;
  return path.join(dir, storedName);
}

