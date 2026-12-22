export const CHEM_BASE = "/grade-6/cambridge-science/chemistry";
export const CHEM_SESSION_COOKIE = "edu_chem_session";
export const CHEM_SCHOOL_COOKIE = "edu_chem_school";
export const CHEM_GRADE = 6;
export const CHEM_SUBJECT = "chemistry";

export type ChemRole = "student" | "teacher";
export type ChemDifficulty = "easy" | "medium" | "hard";
export type ChemQuestionType =
  | "multiple_choice"
  | "true_false"
  | "fill_blank"
  | "matching"
  | "short_answer"
  | "image_based"
  | "ordering"
  | "scientific_reasoning"
  | "practical_experiment";

export type ChemAssignmentKind = "practice" | "topic_test" | "final";
export type ChemAssignmentStatus = "draft" | "published";
export type ChemLocaleText = { mn: string; en: string };
export type ChemLessonAccess = "free" | "paid";
export type ChemExamBank = "classroom" | "international" | "eesh_variant";
export const CHEM_COURSE_ID = "course-grade6-chemistry";

export type ChemAccount = {
  id: string;
  email: string;
  name: string;
  role: ChemRole;
  grade: number | null;
  salt: string;
  passwordHash: string;
  createdAt: string;
};

export type ChemSession = {
  id: string;
  accountId: string;
  createdAt: string;
};

export type ChemCourse = {
  id: string;
  slug: string;
  title: ChemLocaleText;
  summary: ChemLocaleText;
  subject: string;
  grade: number | null;
  published: boolean;
  createdBy: string | null;
};

export type ChemTopic = {
  id: string;
  courseId: string;
  slug: string;
  title: ChemLocaleText;
  summary: ChemLocaleText;
  workingNote: string;
  officialCodes: string[];
  createdBy: string | null;
};

export type ChemLessonSlides = {
  originalName: string;
  kind: "ppt" | "pptx";
  slideCount: number;
  preview: "images" | "text" | "none";
  textSlides: string[];
};

export type ChemLessonImage = {
  originalName: string;
  storedName: string;
  host?: "local" | "cloudinary";
  externalUrl?: string | null;
};

export type ChemLessonFileLink = {
  kind: "original" | "slide" | "image";
  storedName: string;
  originalName: string;
  href: string;
  host: "local" | "cloudinary";
  externalUrl: string | null;
};

export type ChemLesson = {
  id: string;
  courseId: string;
  topicId: string;
  slug: string;
  title: ChemLocaleText;
  body: ChemLocaleText[];
  published: boolean;
  access: ChemLessonAccess;
  createdBy: string | null;
  slides?: ChemLessonSlides | null;
  images?: ChemLessonImage[] | null;
  fileLinks?: ChemLessonFileLink[] | null;
  videoUrl?: string | null;
  videoEmbedUrl?: string | null;
  assignedStudentIds?: string[] | null;
};

export type ChemSchoolAccess = {
  salt: string;
  codeHash: string;
};

export type ChemSchoolSession = {
  id: string;
  createdAt: string;
};

export type ChemOption = {
  id: string;
  label: string;
};

export type ChemMatchPair = {
  left: string;
  right: string;
};

export type ChemQuestion = {
  id: string;
  courseId: string;
  bank: ChemExamBank;
  grade: number;
  subject: string;
  topicId: string;
  type: ChemQuestionType;
  prompt: string;
  promptLanguage: "en" | "mn";
  imagePath: string | null;
  options: ChemOption[];
  matchPairs: ChemMatchPair[];
  orderItems: ChemOption[];
  correctOptionId: string | null;
  acceptedAnswers: string[];
  correctOrder: string[];
  explanationEn: string;
  explanationMn: string;
  difficulty: ChemDifficulty;
  marks: number;
  timeLimitSec: number | null;
  autoGrade: boolean;
  createdBy: string | null;
  updatedAt: string;
};

export type ChemAssignment = {
  id: string;
  courseId: string;
  bank: ChemExamBank;
  title: string;
  kind: ChemAssignmentKind;
  topicId: string | null;
  questionIds: string[];
  timeLimitSec: number | null;
  randomize: boolean;
  status: ChemAssignmentStatus;
  createdBy: string | null;
  assignedStudentIds?: string[] | null;
  updatedAt: string;
};

export type ChemEnrollment = {
  teacherId: string;
  studentId: string;
  createdAt: string;
};

export type ChemAnswerValue = {
  optionId?: string;
  text?: string;
  matches?: Record<string, string>;
  order?: string[];
};

export type ChemMarkStatus = "correct" | "incorrect" | "pending" | "blank";

export type ChemMarkedAnswer = {
  questionId: string;
  value: ChemAnswerValue;
  status: ChemMarkStatus;
  marksEarned: number;
  marksAvailable: number;
};

export type ChemSubmission = {
  id: string;
  assignmentId: string;
  studentId: string;
  mode: "practice" | "test";
  startedAt: string;
  submittedAt: string | null;
  answers: Record<string, ChemAnswerValue>;
  marked: ChemMarkedAnswer[];
  score: number;
  available: number;
  percent: number | null;
  pendingReview: boolean;
  googleForm?: {
    status: "sent" | "skipped" | "failed";
    reason: string;
    at: string;
  };
};

export type ChemProgress = {
  studentId: string;
  lessonIds: string[];
  practiceQuestionIds: string[];
};

export type ChemGoogleFormSettings = {
  formUrl: string;
  entries: {
    studentName?: string;
    studentEmail?: string;
    testTitle?: string;
    score?: string;
    available?: string;
    percent?: string;
    answers?: string;
    analysis?: string;
    pending?: string;
    className?: string;
    extra?: string;
  };
};

export type ChemStoreData = {
  accounts: ChemAccount[];
  sessions: ChemSession[];
  courses: ChemCourse[];
  topics: ChemTopic[];
  lessons: ChemLesson[];
  questions: ChemQuestion[];
  assignments: ChemAssignment[];
  submissions: ChemSubmission[];
  progress: ChemProgress[];
  googleForm: ChemGoogleFormSettings | null;
  schoolAccess: ChemSchoolAccess | null;
  schoolSessions: ChemSchoolSession[];
  otherSchoolsPay: boolean;
  enrollments: ChemEnrollment[];
};

export type PublicQuestion = {
  id: string;
  topicId: string;
  type: ChemQuestionType;
  prompt: string;
  imagePath: string | null;
  options: ChemOption[];
  matchLeft: string[];
  matchRight: string[];
  orderItems: ChemOption[];
  difficulty: ChemDifficulty;
  marks: number;
  timeLimitSec: number | null;
};

export type PublicAccount = {
  id: string;
  email: string;
  name: string;
  role: ChemRole;
  grade: number | null;
};
