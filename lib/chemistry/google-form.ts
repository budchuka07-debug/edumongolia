import type {
  ChemAssignment,
  ChemGoogleFormSettings,
  ChemMarkedAnswer,
  ChemQuestion,
  ChemSubmission,
  ChemTopic,
  PublicAccount,
} from "./types";

export type GoogleFormField =
  | "studentName"
  | "studentEmail"
  | "testTitle"
  | "score"
  | "available"
  | "percent"
  | "answers"
  | "analysis"
  | "pending"
  | "className"
  | "extra";

const fieldEnv: Record<GoogleFormField, string> = {
  studentName: "EDU_CHEMISTRY_GFORM_STUDENT_NAME",
  studentEmail: "EDU_CHEMISTRY_GFORM_STUDENT_EMAIL",
  testTitle: "EDU_CHEMISTRY_GFORM_TEST_TITLE",
  score: "EDU_CHEMISTRY_GFORM_SCORE",
  available: "EDU_CHEMISTRY_GFORM_AVAILABLE",
  percent: "EDU_CHEMISTRY_GFORM_PERCENT",
  answers: "EDU_CHEMISTRY_GFORM_ANSWERS",
  analysis: "EDU_CHEMISTRY_GFORM_ANALYSIS",
  pending: "EDU_CHEMISTRY_GFORM_PENDING",
  className: "EDU_CHEMISTRY_GFORM_CLASS",
  extra: "EDU_CHEMISTRY_GFORM_EXTRA",
};

const defaultGoogleForm: ChemGoogleFormSettings = {
  formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSfp4iWvyF5YU6jg0hhUdH_Oi-Hj1xSKDolWNKgMzdNx5nHtBg/viewform",
  entries: {
    testTitle: "entry.1301277346",
    studentName: "entry.168311857",
    className: "entry.1570586763",
    score: "entry.39079671",
    percent: "entry.1683447537",
    analysis: "entry.1505871278",
    answers: "entry.1018448931",
    extra: "entry.1462076032",
  },
};

const requiredFields: GoogleFormField[] = ["score", "answers", "analysis"];

export type GoogleFormConfig = {
  actionUrl: string;
  entries: Partial<Record<GoogleFormField, string>>;
};

export type GoogleFormStatus = {
  configured: boolean;
  missing: string[];
};

function envValue(name: string) {
  return process.env[name]?.trim() ?? "";
}

export function normalizeEntryId(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^entry\.\d+$/.test(trimmed)) return trimmed;
  if (/^\d+$/.test(trimmed)) return `entry.${trimmed}`;
  return "";
}

export function formResponseUrl(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[A-Za-z0-9_-]+$/.test(trimmed) && !trimmed.includes("/")) {
    if (trimmed.startsWith("1FAIpQLS")) {
      return `https://docs.google.com/forms/d/e/${trimmed}/formResponse`;
    }
    return `https://docs.google.com/forms/d/${trimmed}/formResponse`;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "docs.google.com") return null;
  const published = url.pathname.match(/\/forms\/d\/e\/([A-Za-z0-9_-]+)/);
  if (published) return `https://docs.google.com/forms/d/e/${published[1]}/formResponse`;
  const edited = url.pathname.match(/\/forms\/d\/([A-Za-z0-9_-]+)/);
  if (edited && edited[1] !== "e") return `https://docs.google.com/forms/d/${edited[1]}/formResponse`;
  return null;
}

export function parseGoogleFormSettings(input: {
  formUrl?: string;
  entries?: Partial<Record<string, string>>;
}): ChemGoogleFormSettings | null {
  const formUrl = String(input.formUrl ?? "").trim();
  if (!formResponseUrl(formUrl)) return null;
  const entries: ChemGoogleFormSettings["entries"] = {};
  for (const field of Object.keys(fieldEnv) as GoogleFormField[]) {
    const entry = normalizeEntryId(String(input.entries?.[field] ?? ""));
    if (entry) entries[field] = entry;
  }
  if (!entries.score || !entries.answers || !entries.analysis) return null;
  return { formUrl, entries };
}

function configFrom(rawUrl: string, rawEntries: Partial<Record<GoogleFormField, string>>, missingUrlLabel: string) {
  const missing: string[] = [];
  if (!rawUrl) missing.push(missingUrlLabel);
  const actionUrl = rawUrl ? formResponseUrl(rawUrl) : null;
  if (rawUrl && !actionUrl) missing.push(missingUrlLabel);

  const entries: Partial<Record<GoogleFormField, string>> = {};
  for (const field of Object.keys(fieldEnv) as GoogleFormField[]) {
    const entry = normalizeEntryId(rawEntries[field] ?? "");
    if (entry) entries[field] = entry;
    else if (requiredFields.includes(field)) missing.push(fieldEnv[field]);
  }

  if (missing.length > 0 || !actionUrl) {
    return { config: null, status: { configured: false, missing } };
  }
  return { config: { actionUrl, entries }, status: { configured: true, missing: [] } };
}

export function readGoogleFormConfig(stored?: ChemGoogleFormSettings | null): {
  config: GoogleFormConfig | null;
  status: GoogleFormStatus;
} {
  const envUrl = envValue("EDU_CHEMISTRY_GOOGLE_FORM_URL") || envValue("EDU_CHEMISTRY_GOOGLE_FORM_ID");
  const envEntries: Partial<Record<GoogleFormField, string>> = {};
  for (const field of Object.keys(fieldEnv) as GoogleFormField[]) {
    envEntries[field] = envValue(fieldEnv[field]);
  }
  const fromEnv = configFrom(envUrl, envEntries, "EDU_CHEMISTRY_GOOGLE_FORM_URL or EDU_CHEMISTRY_GOOGLE_FORM_ID");
  if (fromEnv.config) return fromEnv;
  if (stored?.formUrl) {
    return configFrom(stored.formUrl, stored.entries, "Google Form URL");
  }
  return configFrom(defaultGoogleForm.formUrl, defaultGoogleForm.entries, "Google Form URL");
}

export function googleFormDeskSettings(stored?: ChemGoogleFormSettings | null) {
  const resolved = readGoogleFormConfig(stored);
  if (stored?.formUrl) {
    return { ...resolved.status, formUrl: stored.formUrl, entries: stored.entries };
  }
  if (resolved.config) {
    return { ...resolved.status, formUrl: defaultGoogleForm.formUrl, entries: defaultGoogleForm.entries };
  }
  return { ...resolved.status, formUrl: "", entries: {} };
}

function viewformUrl(actionUrl: string) {
  return actionUrl.replace(/\/formResponse$/, "/viewform");
}

function cookieHeader(response: Response) {
  const cookies = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
  return cookies.map((cookie) => cookie.split(";")[0]).filter(Boolean).join("; ");
}

function hiddenValue(html: string, name: string) {
  const match = html.match(new RegExp(`name="${name}"[^>]*value="([^"]*)"`)) ?? html.match(new RegExp(`name="${name}" value="([^"]*)"`));
  return match?.[1] ?? "";
}

function recordedResponse(html: string) {
  return /your response has been recorded/i.test(html);
}

function answerText(question: ChemQuestion | undefined, marked: ChemMarkedAnswer) {
  const value = marked.value;
  if (value.optionId) {
    return question?.options.find((option) => option.id === value.optionId)?.label ?? value.optionId;
  }
  if (value.text) return value.text;
  if (value.matches) {
    return Object.entries(value.matches)
      .map(([left, right]) => `${left} → ${right}`)
      .join("; ");
  }
  if (value.order?.length) {
    return value.order
      .map((id) => question?.orderItems.find((item) => String(item.id) === String(id))?.label ?? String(id))
      .join(", ");
  }
  return "";
}

export function buildGoogleFormRecord(input: {
  student: PublicAccount;
  assignment: ChemAssignment;
  submission: ChemSubmission;
  questions: ChemQuestion[];
  topics: ChemTopic[];
}) {
  const answers = input.submission.marked
    .map((marked, index) => {
      const question = input.questions.find((item) => item.id === marked.questionId);
      const given = answerText(question, marked) || "(blank)";
      return `${index + 1}. ${question?.prompt ?? marked.questionId} | answer: ${given}`;
    })
    .join("\n");

  const topicLines = new Map<string, { earned: number; available: number }>();
  const analysisRows = input.submission.marked.map((marked, index) => {
    const question = input.questions.find((item) => item.id === marked.questionId);
    if (marked.status !== "blank" && marked.status !== "pending" && question) {
      const current = topicLines.get(question.topicId) ?? { earned: 0, available: 0 };
      current.earned += marked.marksEarned;
      current.available += marked.marksAvailable;
      topicLines.set(question.topicId, current);
    }
    const given = answerText(question, marked) || "(blank)";
    return `${index + 1}. ${marked.status}; marks ${marked.marksEarned}/${marked.marksAvailable}; answer: ${given}; ${question?.prompt ?? marked.questionId}`;
  });

  const topics = [...topicLines.entries()].map(([topicId, marks]) => {
    const topic = input.topics.find((item) => item.id === topicId);
    return `${topic?.title.en ?? topicId}: ${marks.earned}/${marks.available}`;
  });

  const analysis = [
    `Score ${input.submission.score}/${input.submission.available}` +
      (input.submission.percent !== null ? ` (${input.submission.percent}%)` : ""),
    input.submission.pendingReview ? "Some answers still need teacher review." : "No answers waiting for teacher review.",
    "Blank unanswered lines are left out of both marks earned and marks available.",
    ...analysisRows,
    topics.length ? `Topic performance: ${topics.join("; ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    studentName: input.student.name,
    studentEmail: input.student.email,
    testTitle: input.assignment.title,
    score: String(input.submission.score),
    available: String(input.submission.available),
    percent: input.submission.percent === null ? "" : String(input.submission.percent),
    answers,
    analysis,
    pending: input.submission.pendingReview ? "yes" : "no",
    className: input.student.grade ? String(input.student.grade) : "6",
    extra: "Grade 6 chemistry",
  };
}

export async function sendChemistryResultToGoogleForm(input: {
  student: PublicAccount;
  assignment: ChemAssignment;
  submission: ChemSubmission;
  questions: ChemQuestion[];
  topics: ChemTopic[];
  stored?: ChemGoogleFormSettings | null;
}) {
  const { config, status } = readGoogleFormConfig(input.stored);
  const at = new Date().toISOString();
  if (!config) {
    return {
      status: "skipped" as const,
      reason: `Google Form is not configured. Missing: ${status.missing.join(", ")}`,
      at,
    };
  }

  const record = buildGoogleFormRecord(input);
  const body = new URLSearchParams();
  for (const field of Object.keys(config.entries) as GoogleFormField[]) {
    const entry = config.entries[field];
    if (entry) body.set(entry, record[field]);
  }

  try {
    const view = await fetch(viewformUrl(config.actionUrl), {
      headers: { "User-Agent": "Mozilla/5.0" },
      redirect: "follow",
    });
    const viewHtml = await view.text();
    const fbzx = hiddenValue(viewHtml, "fbzx");
    if (fbzx) body.set("fbzx", fbzx);
    body.set("fvv", hiddenValue(viewHtml, "fvv") || "1");
    body.set("pageHistory", hiddenValue(viewHtml, "pageHistory") || "0");
    body.set("submissionTimestamp", hiddenValue(viewHtml, "submissionTimestamp") || "-1");

    const headers: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0",
      Referer: viewformUrl(config.actionUrl),
    };
    const cookies = cookieHeader(view);
    if (cookies) headers.Cookie = cookies;

    const response = await fetch(config.actionUrl, {
      method: "POST",
      headers,
      body,
      redirect: "follow",
    });
    const html = await response.text();
    if (response.ok && recordedResponse(html)) {
      return { status: "sent" as const, reason: "Recorded in the Google Form.", at };
    }
    return { status: "failed" as const, reason: `Google Form returned ${response.status} without a recorded confirmation.`, at };
  } catch {
    return { status: "failed" as const, reason: "Google Form request failed.", at };
  }
}
