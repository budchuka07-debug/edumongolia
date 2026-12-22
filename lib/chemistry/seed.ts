import { seedLessons } from "./lessons-seed";
import { originalPaperAssignments, originalPaperQuestions } from "./original-papers";
import type {
  ChemAssignment,
  ChemCourse,
  ChemQuestion,
  ChemStoreData,
  ChemTopic,
} from "./types";
import { CHEM_COURSE_ID } from "./types";

export { seedLessons };

const now = "2026-12-23T00:00:00.000Z";

function topic(
  slug: string,
  mn: string,
  en: string,
  summaryMn: string,
  summaryEn: string,
  officialCodes: string[],
): ChemTopic {
  return {
    id: `topic-${slug}`,
    courseId: CHEM_COURSE_ID,
    slug,
    title: { mn, en },
    summary: { mn: summaryMn, en: summaryEn },
    workingNote: "Working classroom topic, not an official Cambridge syllabus heading.",
    officialCodes,
    createdBy: null,
  };
}

export const seedTopics: ChemTopic[] = [
  topic("materials-properties", "Материал ба шинж чанар", "Materials and properties", "Бодисын шинж чанарыг ажиглаж харьцуулна.", "Observe and compare properties of substances.", ["6Cp.01", "6Cp.03"]),
  topic("solids-liquids-gases", "Хатуу, шингэн, хий", "Solids, liquids and gases", "Гурван төлөвийн ялгаа, хийн масс.", "The three states, including that gases have mass.", ["6Cp.02"]),
  topic("changes-of-state", "Төлөв өөрчлөгдөх", "Changes of state", "Хайлах, буцлах, ууршихын ялгаа.", "Melting, boiling, and evaporation.", ["6Cp.01", "6Cc.03"]),
  topic("reversible-irreversible", "Буцах ба үл буцах өөрчлөлт", "Reversible and irreversible changes", "Физик өөрчлөлт буцаж болно.", "Some physical changes can be reversed.", ["6Cc.01"]),
  topic("mixtures-separation", "Холимог ба ялгах", "Mixtures and separation", "Холимогийг физик аргаар ялгана.", "Mixtures can be separated by physical methods.", []),
  topic("solutions-dissolving", "Уусмал ба уусах", "Solutions and dissolving", "Температур уусалтыг өөрчилнө.", "Temperature affects dissolving.", ["6Cc.02"]),
  topic("chemical-changes", "Химийн өөрчлөлт", "Chemical changes", "Урвалж шинэ бүтээгдэхүүн болно.", "Reactants form new products.", ["6Cc.04", "6Cc.05"]),
  topic("acids-alkalis", "Хүчил ба шүлт", "Acids and alkalis", "Ангийн ажлын сэдэв. Stage 6 химийн албан ёсны код энд байхгүй.", "Working classroom topic. Stage 6 chemistry codes do not list acids and alkalis.", []),
  topic("everyday-materials", "Өдөр тутмын материал", "Everyday materials", "Материалыг зориулалтаар нь сонгоно.", "Choose materials for a use from their properties.", ["6Cp.03"]),
];

function baseQuestion(partial: Partial<ChemQuestion> & Pick<ChemQuestion, "id" | "topicId" | "type" | "prompt">): ChemQuestion {
  return {
    courseId: CHEM_COURSE_ID,
    bank: "classroom",
    grade: 6,
    subject: "chemistry",
    imagePath: null,
    options: [],
    matchPairs: [],
    orderItems: [],
    correctOptionId: null,
    acceptedAnswers: [],
    correctOrder: [],
    explanationEn: "",
    explanationMn: "",
    difficulty: "easy",
    marks: 1,
    timeLimitSec: null,
    autoGrade: true,
    createdBy: null,
    updatedAt: now,
    promptLanguage: "en",
    ...partial,
    prompt: partial.prompt.startsWith("Sample:") ? partial.prompt : `Sample: ${partial.prompt}`,
  };
}

export const seedQuestions: ChemQuestion[] = [
  baseQuestion({
    id: "q-mp-1",
    topicId: "topic-materials-properties",
    type: "multiple_choice",
    prompt: "Which property tells us the temperature at which a solid becomes a liquid?",
    options: [
      { id: "a", label: "Melting point" },
      { id: "b", label: "Colour" },
      { id: "c", label: "Mass" },
      { id: "d", label: "Volume" },
    ],
    correctOptionId: "a",
    explanationEn: "The melting point is the temperature at which a solid changes to a liquid. It is a property of the substance.",
    explanationMn: "Хайлах цэг нь хатуу бодис шингэн болох температур. Энэ нь бодисын шинж чанар.",
    difficulty: "easy",
  }),
  baseQuestion({
    id: "q-mp-2",
    topicId: "topic-materials-properties",
    type: "true_false",
    prompt: "Electrical conductivity is a property of a substance.",
    options: [
      { id: "true", label: "True" },
      { id: "false", label: "False" },
    ],
    correctOptionId: "true",
    explanationEn: "Electrical conductivity and thermal conductivity are properties of a substance.",
    explanationMn: "Цахилгаан болон дулаан дамжуулалт нь бодисын шинж чанар.",
  }),
  baseQuestion({
    id: "q-slg-1",
    topicId: "topic-solids-liquids-gases",
    type: "fill_blank",
    prompt: "A gas has mass and fills the ______ it is in.",
    acceptedAnswers: ["space", "container", "volume"],
    explanationEn: "A gas spreads out and fills the space available. Gases have mass.",
    explanationMn: "Хий байгаа орон зайгаа дүүргэнэ. Хий масстай.",
  }),
  baseQuestion({
    id: "q-slg-2",
    topicId: "topic-solids-liquids-gases",
    type: "image_based",
    prompt: "Look at the particle diagram. Which state has particles close together in a fixed pattern?",
    imagePath: "/chemistry/particle-states.svg",
    options: [
      { id: "a", label: "Solid" },
      { id: "b", label: "Liquid" },
      { id: "c", label: "Gas" },
      { id: "d", label: "Solution" },
    ],
    correctOptionId: "a",
    explanationEn: "In a solid, particles are close and held in a regular pattern.",
    explanationMn: "Хатуу төлөвт бөөмс ойр, тогтмол байрлалтай.",
  }),
  baseQuestion({
    id: "q-cos-1",
    topicId: "topic-changes-of-state",
    type: "multiple_choice",
    prompt: "How is boiling different from evaporation?",
    options: [
      { id: "a", label: "Boiling happens throughout the liquid at its boiling point. Evaporation can happen at the surface below that temperature." },
      { id: "b", label: "Boiling makes a new substance. Evaporation does not." },
      { id: "c", label: "Evaporation only happens in solids." },
      { id: "d", label: "Boiling and evaporation are the same process with different names." },
    ],
    correctOptionId: "a",
    explanationEn: "Boiling is a change throughout the liquid at the boiling point. Evaporation is a surface change that can happen at lower temperatures.",
    explanationMn: "Буцлах нь буцлах цэг дээр шингэний бүх хэсэгт явагдана. Уурших нь гадаргаас, түүнээс доош температурт ч явж болно.",
    difficulty: "medium",
    marks: 2,
  }),
  baseQuestion({
    id: "q-rev-1",
    topicId: "topic-reversible-irreversible",
    type: "true_false",
    prompt: "Melting ice is a reversible physical change.",
    options: [
      { id: "true", label: "True" },
      { id: "false", label: "False" },
    ],
    correctOptionId: "true",
    explanationEn: "Water can freeze again. The substance is still water. This physical change is reversible.",
    explanationMn: "Ус дахин хөлдөж болно. Бодис ус хэвээр. Энэ физик өөрчлөлт буцна.",
  }),
  baseQuestion({
    id: "q-mix-1",
    topicId: "topic-mixtures-separation",
    type: "matching",
    prompt: "Match each mixture with a useful way to separate it.",
    matchPairs: [
      { left: "Sand and water", right: "Filtering" },
      { left: "Iron filings and sand", right: "A magnet" },
      { left: "Salt water", right: "Evaporation" },
    ],
    explanationEn: "Filtering keeps sand and lets water through. A magnet attracts iron. Evaporation leaves salt behind.",
    explanationMn: "Шүүлтүүр элсийг үлдээж усыг нэвтрүүлнэ. Соронз төмрийг татна. Ууршуулахад давс үлдэнэ.",
    difficulty: "medium",
    marks: 2,
  }),
  baseQuestion({
    id: "q-sol-1",
    topicId: "topic-solutions-dissolving",
    type: "scientific_reasoning",
    prompt: "A student dissolves sugar in cold water and in warm water. The warm water dissolves the sugar faster. Explain why, using the particle model.",
    acceptedAnswers: [],
    autoGrade: false,
    explanationEn: "In warmer water the particles have more energy and move faster, so the sugar particles mix into the water more quickly.",
    explanationMn: "Дулаан усанд бөөмс илүү энергитэй, хурдан хөдөлнө. Тиймээс сахар хурдан холилдоно.",
    difficulty: "medium",
    marks: 2,
  }),
  baseQuestion({
    id: "q-chem-1",
    topicId: "topic-chemical-changes",
    type: "multiple_choice",
    prompt: "Which observation is evidence that a chemical reaction has taken place at this stage?",
    options: [
      { id: "a", label: "A gas is produced" },
      { id: "b", label: "The mixture is stirred" },
      { id: "c", label: "The solid is cut into pieces" },
      { id: "d", label: "The liquid is poured" },
    ],
    correctOptionId: "a",
    explanationEn: "At this stage, evidence is limited to a gas being produced, a colour change, or a temperature change.",
    explanationMn: "Энэ түвшинд хий гарах, өнгө өөрчлөгдөх, температур өөрчлөгдөх нь химийн урвалын нотолгоо.",
  }),
  baseQuestion({
    id: "q-chem-2",
    topicId: "topic-chemical-changes",
    type: "ordering",
    prompt: "Put these ideas in order for a chemical reaction.",
    orderItems: [
      { id: "1", label: "Reactants are brought together" },
      { id: "2", label: "Reactants interact" },
      { id: "3", label: "New products form" },
    ],
    correctOrder: ["1", "2", "3"],
    explanationEn: "Reactants interact and form new substances called products.",
    explanationMn: "Урвалж харилцан үйлчилж, бүтээгдэхүүн гэж нэрлэгдэх шинэ бодис үүснэ.",
    marks: 2,
  }),
  baseQuestion({
    id: "q-acid-1",
    topicId: "topic-acids-alkalis",
    type: "short_answer",
    prompt: "Name one safe way to test whether a liquid is acidic in a school laboratory. Do not taste it.",
    acceptedAnswers: ["indicator", "universal indicator", "litmus", "ph paper", "pH paper"],
    autoGrade: true,
    explanationEn: "Use an indicator such as universal indicator or litmus. Never taste a laboratory liquid.",
    explanationMn: "Универсал индикатор эсвэл лакмус хэрэглэнэ. Лабораторийн шингэнийг амтлахгүй.",
  }),
  baseQuestion({
    id: "q-prac-1",
    topicId: "topic-chemical-changes",
    type: "practical_experiment",
    prompt: "Plan a fair test to find out whether temperature affects how quickly sugar dissolves. Name the independent variable, the dependent variable, and one control variable.",
    acceptedAnswers: [],
    autoGrade: false,
    explanationEn: "Independent: temperature of the water. Dependent: time for the sugar to dissolve, or amount dissolved in a set time. Control: volume of water, mass of sugar, stirring.",
    explanationMn: "Бие даасан хувьсагч: усны температур. Хамаарах хувьсагч: сахар уусах хугацаа. Тогтмол: усны эзэлхүүн, сахарын масс, хутгах.",
    difficulty: "hard",
    marks: 3,
  }),
  baseQuestion({
    id: "q-ev-1",
    topicId: "topic-everyday-materials",
    type: "multiple_choice",
    prompt: "Why is a metal pan often given a plastic or wooden handle?",
    options: [
      { id: "a", label: "The handle should not conduct heat well" },
      { id: "b", label: "Plastic melts at a lower temperature than water boils" },
      { id: "c", label: "Wood conducts electricity better than metal" },
      { id: "d", label: "The handle must be magnetic" },
    ],
    correctOptionId: "a",
    explanationEn: "A handle is chosen because it is a poor thermal conductor, so the pan can be held.",
    explanationMn: "Бариулыг дулаан муу дамжуулдаг тул сонгоно. Ингэснээр тогоог барьж болно.",
  }),
  baseQuestion({
    id: "q-cos-2",
    topicId: "topic-changes-of-state",
    type: "true_false",
    prompt: "Ice, liquid water and water vapour are the same substance.",
    options: [
      { id: "true", label: "True" },
      { id: "false", label: "False" },
    ],
    correctOptionId: "true",
    explanationEn: "A change of state does not make a new substance. Ice, water and water vapour are all water.",
    explanationMn: "Төлөв өөрчлөгдөхөд шинэ бодис үүсэхгүй. Мөс, ус, water vapour бүгд ус.",
  }),
  baseQuestion({
    id: "q-rev-2",
    topicId: "topic-reversible-irreversible",
    type: "multiple_choice",
    prompt: "Which change is irreversible?",
    options: [
      { id: "a", label: "Burning paper" },
      { id: "b", label: "Melting ice" },
      { id: "c", label: "Freezing water" },
      { id: "d", label: "Dissolving sugar, then evaporating the water" },
    ],
    correctOptionId: "a",
    explanationEn: "Burning paper makes ash, a new substance. The other changes can be undone.",
    explanationMn: "Цаас шатахад үнс гэсэн шинэ бодис үүснэ. Бусад өөрчлөлтийг буцааж болно.",
  }),
  baseQuestion({
    id: "q-mix-2",
    topicId: "topic-mixtures-separation",
    type: "multiple_choice",
    prompt: "Which method separates sand from water?",
    options: [
      { id: "a", label: "Filtering" },
      { id: "b", label: "Burning" },
      { id: "c", label: "Melting" },
      { id: "d", label: "A chemical reaction" },
    ],
    correctOptionId: "a",
    explanationEn: "Sand does not dissolve. Filtering keeps the sand and lets the water through.",
    explanationMn: "Элс уусахгүй. Шүүлтүүр элсийг үлдээж усыг нэвтрүүлнэ.",
  }),
  baseQuestion({
    id: "q-sol-2",
    topicId: "topic-solutions-dissolving",
    type: "fill_blank",
    prompt: "In sugar water, sugar is the solute and water is the ______.",
    acceptedAnswers: ["solvent"],
    explanationEn: "The solvent is the liquid that dissolves the solute.",
    explanationMn: "Solvent нь solute-ийг уусгах шингэн.",
  }),
  baseQuestion({
    id: "q-acid-2",
    topicId: "topic-acids-alkalis",
    type: "true_false",
    prompt: "In a school laboratory we taste a liquid to find out if it is an acid.",
    options: [
      { id: "true", label: "True" },
      { id: "false", label: "False" },
    ],
    correctOptionId: "false",
    explanationEn: "Never taste a laboratory liquid. Use an indicator.",
    explanationMn: "Лабораторийн шингэнийг амтлахгүй. Indicator хэрэглэнэ.",
  }),
  baseQuestion({
    id: "q-ev-2",
    topicId: "topic-everyday-materials",
    type: "fill_blank",
    prompt: "Plastic around a metal wire is used because plastic does not ______ electricity.",
    acceptedAnswers: ["conduct"],
    explanationEn: "Plastic is an insulator. The metal conducts electricity.",
    explanationMn: "Хуванцар insulator. Металл цахилгаан дамжуулна.",
  }),
];

function topicAssignment(
  id: string,
  title: string,
  kind: ChemAssignment["kind"],
  topicId: string,
  questionIds: string[],
  timeLimitSec: number | null,
): ChemAssignment {
  return {
    id,
    courseId: CHEM_COURSE_ID,
    bank: "classroom",
    title,
    kind,
    topicId,
    questionIds,
    timeLimitSec,
    randomize: kind !== "practice",
    status: "published",
    createdBy: null,
    updatedAt: now,
  };
}

export const seedAssignments: ChemAssignment[] = [
  topicAssignment("asg-practice-materials", "Practice: materials and properties", "practice", "topic-materials-properties", ["q-mp-1", "q-mp-2"], null),
  topicAssignment("asg-test-materials", "Topic test: materials and properties", "topic_test", "topic-materials-properties", ["q-mp-1", "q-mp-2"], 480),
  topicAssignment("asg-practice-states", "Practice: solids, liquids and gases", "practice", "topic-solids-liquids-gases", ["q-slg-1", "q-slg-2"], null),
  topicAssignment("asg-test-states", "Topic test: solids, liquids and gases", "topic_test", "topic-solids-liquids-gases", ["q-slg-1", "q-slg-2"], 480),
  topicAssignment("asg-practice-changes", "Practice: changes of state", "practice", "topic-changes-of-state", ["q-cos-1", "q-cos-2"], null),
  topicAssignment("asg-test-changes", "Topic test: changes of state", "topic_test", "topic-changes-of-state", ["q-cos-1", "q-cos-2"], 480),
  topicAssignment("asg-practice-reversible", "Practice: reversible and irreversible changes", "practice", "topic-reversible-irreversible", ["q-rev-1", "q-rev-2"], null),
  topicAssignment("asg-test-reversible", "Topic test: reversible and irreversible changes", "topic_test", "topic-reversible-irreversible", ["q-rev-1", "q-rev-2"], 480),
  topicAssignment("asg-practice-mixtures", "Practice: mixtures and separation", "practice", "topic-mixtures-separation", ["q-mix-1", "q-mix-2"], null),
  topicAssignment("asg-test-mixtures", "Topic test: mixtures and separation", "topic_test", "topic-mixtures-separation", ["q-mix-1", "q-mix-2"], 600),
  topicAssignment("asg-practice-solutions", "Practice: solutions and dissolving", "practice", "topic-solutions-dissolving", ["q-sol-1", "q-sol-2"], null),
  topicAssignment("asg-test-solutions", "Topic test: solutions and dissolving", "topic_test", "topic-solutions-dissolving", ["q-sol-1", "q-sol-2"], 600),
  topicAssignment("asg-practice-chemical", "Practice: chemical changes", "practice", "topic-chemical-changes", ["q-chem-1", "q-chem-2"], null),
  {
    id: "asg-topic-chemical",
    courseId: CHEM_COURSE_ID,
    bank: "classroom",
    title: "Topic test: chemical changes",
    kind: "topic_test",
    topicId: "topic-chemical-changes",
    questionIds: ["q-chem-1", "q-chem-2", "q-prac-1"],
    timeLimitSec: 600,
    randomize: true,
    status: "published",
    createdBy: null,
    updatedAt: now,
  },
  topicAssignment("asg-practice-acids", "Practice: acids and alkalis", "practice", "topic-acids-alkalis", ["q-acid-1", "q-acid-2"], null),
  topicAssignment("asg-test-acids", "Topic test: acids and alkalis", "topic_test", "topic-acids-alkalis", ["q-acid-1", "q-acid-2"], 480),
  topicAssignment("asg-practice-everyday", "Practice: everyday materials", "practice", "topic-everyday-materials", ["q-ev-1", "q-ev-2"], null),
  topicAssignment("asg-test-everyday", "Topic test: everyday materials", "topic_test", "topic-everyday-materials", ["q-ev-1", "q-ev-2"], 480),
  {
    id: "asg-final",
    courseId: CHEM_COURSE_ID,
    bank: "classroom",
    title: "Final assessment: Grade 6 chemistry working set",
    kind: "final",
    topicId: null,
    questionIds: ["q-mp-1", "q-mp-2", "q-slg-2", "q-cos-1", "q-mix-1", "q-sol-1", "q-chem-1", "q-acid-1", "q-ev-1"],
    timeLimitSec: 1200,
    randomize: true,
    status: "published",
    createdBy: null,
    updatedAt: now,
  },
];

export const seedCourse: ChemCourse = {
  id: CHEM_COURSE_ID,
  slug: "grade-6-chemistry",
  title: { mn: "6-р анги · Хими", en: "Grade 6 chemistry" },
  summary: {
    mn: "Ажлын хичээл. Cambridge-ийн албан ёсны syllabus биш.",
    en: "Working classroom course. It is not an official Cambridge syllabus.",
  },
  subject: "chemistry",
  grade: 6,
  published: true,
  createdBy: null,
};

function withTopicDefaults(topic: ChemTopic): ChemTopic {
  return { ...topic, courseId: topic.courseId || CHEM_COURSE_ID };
}

function withLessonDefaults(lesson: ChemStoreData["lessons"][number]) {
  return {
    ...lesson,
    courseId: lesson.courseId || CHEM_COURSE_ID,
    access: lesson.access === "paid" ? "paid" as const : "free" as const,
    slides: lesson.slides ?? null,
    images: lesson.images ?? null,
    fileLinks: lesson.fileLinks ?? null,
    videoUrl: lesson.videoUrl ?? null,
    videoEmbedUrl: lesson.videoEmbedUrl ?? null,
    assignedStudentIds: lesson.assignedStudentIds ?? null,
  };
}

function withQuestionDefaults(question: ChemQuestion): ChemQuestion {
  const samplePrompt =
    !question.createdBy &&
    question.prompt &&
    !question.prompt.startsWith("Sample:") &&
    !question.prompt.startsWith("Original practice:")
      ? `Sample: ${question.prompt}`
      : question.prompt;
  return {
    ...question,
    prompt: samplePrompt,
    courseId: question.courseId || CHEM_COURSE_ID,
    bank: question.bank === "international" || question.bank === "eesh_variant" ? question.bank : "classroom",
  };
}

function withAssignmentDefaults(assignment: ChemAssignment): ChemAssignment {
  return {
    ...assignment,
    courseId: assignment.courseId || CHEM_COURSE_ID,
    bank: assignment.bank === "international" || assignment.bank === "eesh_variant" ? assignment.bank : "classroom",
    assignedStudentIds: assignment.assignedStudentIds ?? null,
  };
}

export function emptyStore(): ChemStoreData {
  return {
    accounts: [],
    sessions: [],
    courses: [seedCourse],
    topics: seedTopics,
    lessons: seedLessons,
    questions: [...seedQuestions, ...originalPaperQuestions],
    assignments: [...seedAssignments, ...originalPaperAssignments],
    submissions: [],
    progress: [],
    googleForm: null,
    schoolAccess: null,
    schoolSessions: [],
    otherSchoolsPay: false,
    enrollments: [],
  };
}

export function mergeSeed(data: ChemStoreData): ChemStoreData {
  const courseIds = new Set((data.courses ?? []).map((item) => item.id));
  const topicIds = new Set(data.topics.map((item) => item.id));
  const questionIds = new Set(data.questions.map((item) => item.id));
  const assignmentIds = new Set(data.assignments.map((item) => item.id));
  return {
    ...data,
    schoolAccess: data.schoolAccess ?? null,
    schoolSessions: Array.isArray(data.schoolSessions) ? data.schoolSessions : [],
    otherSchoolsPay: data.otherSchoolsPay === true,
    enrollments: Array.isArray(data.enrollments) ? data.enrollments : [],
    courses: [seedCourse, ...(data.courses ?? []).filter((item) => item.id !== seedCourse.id && courseIds.has(item.id))],
    topics: [...data.topics, ...seedTopics.filter((item) => !topicIds.has(item.id))].map(withTopicDefaults),
    lessons: [
      ...seedLessons.map((seed) => {
        const existing = data.lessons.find((item) => item.id === seed.id);
        if (existing?.createdBy) return withLessonDefaults(existing);
        return seed;
      }),
      ...data.lessons.filter((item) => !seedLessons.some((seed) => seed.id === item.id)).map(withLessonDefaults),
    ],
    questions: [
      ...data.questions.map((question) => {
        const original = originalPaperQuestions.find((item) => item.id === question.id);
        if (original && !question.createdBy) return original;
        const seed = seedQuestions.find((item) => item.id === question.id);
        if (seed && !question.createdBy) return seed;
        return question;
      }),
      ...seedQuestions.filter((item) => !questionIds.has(item.id)),
      ...originalPaperQuestions.filter((item) => !questionIds.has(item.id)),
    ].map(withQuestionDefaults),
    assignments: [
      ...data.assignments.map((assignment) => {
        const original = originalPaperAssignments.find((item) => item.id === assignment.id);
        if (original && !assignment.createdBy) return original;
        const seed = seedAssignments.find((item) => item.id === assignment.id);
        if (seed && !assignment.createdBy) return seed;
        return assignment;
      }),
      ...seedAssignments.filter((item) => !assignmentIds.has(item.id)),
      ...originalPaperAssignments.filter((item) => !assignmentIds.has(item.id)),
    ].map(withAssignmentDefaults),
  };
}
