export const CHEM_BASE = "/grade-6/cambridge-science/chemistry";

export const chemPaths = {
  home: CHEM_BASE,
  materials: `${CHEM_BASE}/materials`,
  lessons: `${CHEM_BASE}/lessons`,
  lesson: (slug: string) => `${CHEM_BASE}/lessons/${slug}`,
  practice: `${CHEM_BASE}/practice`,
  tests: `${CHEM_BASE}/tests`,
  final: `${CHEM_BASE}/final`,
  results: `${CHEM_BASE}/results`,
  result: (id: string) => `${CHEM_BASE}/results/${id}`,
  quiz: (id: string) => `${CHEM_BASE}/quiz/${id}`,
  account: `${CHEM_BASE}/account`,
  teacher: `${CHEM_BASE}/teacher`,
  teacherQuestionNew: `${CHEM_BASE}/teacher/questions/new`,
  teacherQuestion: (id: string) => `${CHEM_BASE}/teacher/questions/${id}`,
  teacherTests: `${CHEM_BASE}/teacher/tests`,
  teacherResults: `${CHEM_BASE}/teacher/results`,
  banks: `${CHEM_BASE}/banks`,
  bank: (kind: string) => `${CHEM_BASE}/banks/${kind}`,
  classroom: "/classroom",
};
