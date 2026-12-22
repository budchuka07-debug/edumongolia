import assert from "node:assert/strict";
import { detectLessonImage, detectSlideKind, extractPptxText, MAX_IMAGE_BYTES, MAX_SLIDE_BYTES } from "./slides.ts";
import { chemistryStorageStatus, classroomFileHref } from "./storage.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

assert.equal(MAX_SLIDE_BYTES, 20 * 1024 * 1024);
assert.equal(MAX_IMAGE_BYTES, 5 * 1024 * 1024);
assert.equal(detectLessonImage("board.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png")?.extension, "png");
assert.equal(detectLessonImage("board.jpg", Buffer.from([0xff, 0xd8, 0xff, 0x00]), "image/jpeg")?.extension, "jpg");
assert.equal(detectLessonImage("board.webp", Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP")]), "image/webp")?.extension, "webp");
assert.equal(detectLessonImage("board.png", Buffer.from("not-an-image"), "image/png"), null);
assert.equal(classroomFileHref("changes-of-state", "image", 1), "/api/chemistry/lesson-slides?slug=changes-of-state&part=image&n=1");
assert.equal(chemistryStorageStatus().configured, false);
assert.equal(chemistryStorageStatus().fileHost, "local");
assert.equal(detectSlideKind("notes.pptx", Buffer.from("PK\u0003\u0004rest")), "pptx");
assert.equal(detectSlideKind("notes.ppt", Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00])), "ppt");
assert.equal(detectSlideKind("notes.pptx", Buffer.from("not-a-deck")), null);
assert.equal(detectSlideKind("notes.pdf", Buffer.from("PK\u0003\u0004rest")), null);

const work = fs.mkdtempSync(path.join(os.tmpdir(), "chem-pptx-"));
const slideDir = path.join(work, "ppt", "slides");
fs.mkdirSync(slideDir, { recursive: true });
fs.writeFileSync(
  path.join(slideDir, "slide1.xml"),
  `<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Boiling happens throughout the liquid.</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`,
);
fs.writeFileSync(
  path.join(slideDir, "slide2.xml"),
  `<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Ice, water and vapour are the same substance.</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`,
);
const pptx = path.join(work, "lesson.pptx");
execFileSync("zip", ["-qr", pptx, "ppt"], { cwd: work });
const texts = await extractPptxText(pptx);
assert.equal(texts.length, 2);
assert.match(texts[0], /Boiling happens throughout the liquid/);
assert.match(texts[1], /same substance/);
fs.rmSync(work, { recursive: true, force: true });
