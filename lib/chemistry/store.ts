import fs from "node:fs";
import path from "node:path";
import {
  chemistryDurableConfigured,
  loadDurableClassroomStore,
  saveDurableClassroomStore,
} from "./durable";
import { emptyStore, mergeSeed } from "./seed";
import type { ChemStoreData } from "./types";

export class ChemistryStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChemistryStoreError";
  }
}

function storePath() {
  return process.env.EDU_CHEMISTRY_FILE || path.join(process.cwd(), "data", "edu-chemistry.json");
}

function readLocalStore(): ChemStoreData {
  try {
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ storePath(), "utf8");
    const parsed = JSON.parse(raw) as ChemStoreData;
    return mergeSeed({
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      courses: Array.isArray(parsed.courses) ? parsed.courses : [],
      topics: Array.isArray(parsed.topics) ? parsed.topics : [],
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
      progress: Array.isArray(parsed.progress) ? parsed.progress : [],
      googleForm: parsed.googleForm ?? null,
      schoolAccess: parsed.schoolAccess ?? null,
      schoolSessions: Array.isArray(parsed.schoolSessions) ? parsed.schoolSessions : [],
      otherSchoolsPay: parsed.otherSchoolsPay === true,
      enrollments: Array.isArray(parsed.enrollments) ? parsed.enrollments : [],
    });
  } catch {
    return memoryStore ?? emptyStore();
  }
}

function writeLocalStore(data: ChemStoreData) {
  const file = storePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(data, null, 2));
  fs.renameSync(temporary, file);
}

let chain: Promise<unknown> = Promise.resolve();
let memoryStore: ChemStoreData | null = null;

async function hydrateStore() {
  if (chemistryDurableConfigured()) {
    const durable = await loadDurableClassroomStore();
    if (durable) {
      memoryStore = durable;
      return durable;
    }
  }
  const data = readLocalStore();
  memoryStore = data;
  return data;
}

export async function readChemistryStore() {
  return hydrateStore();
}

export function updateChemistryStore<T>(change: (data: ChemStoreData) => T): Promise<T> {
  const run = chain.then(async () => {
    const data = await hydrateStore();
    const result = change(data);
    memoryStore = data;
    try {
      writeLocalStore(data);
    } catch {
      // The host disk can be read-only. Durable mode still writes to Supabase.
    }
    if (chemistryDurableConfigured()) {
      const saved = await saveDurableClassroomStore(data);
      if (!saved.ok && !saved.skipped) {
        throw new ChemistryStoreError(saved.error || "The classroom store could not be saved.");
      }
    }
    return result;
  });
  chain = run.then(() => undefined, () => undefined);
  return run;
}
