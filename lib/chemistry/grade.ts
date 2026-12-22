import type {
  ChemAnswerValue,
  ChemMarkedAnswer,
  ChemQuestion,
} from "./types";

export function normalizeAnswer(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function isBlankAnswer(question: ChemQuestion, value: ChemAnswerValue | undefined) {
  if (!value) return true;
  if (question.type === "matching") {
    const matches = value.matches ?? {};
    return question.matchPairs.every((pair) => !String(matches[pair.left] ?? "").trim());
  }
  if (question.type === "ordering") {
    return !value.order || value.order.length === 0;
  }
  if (
    question.type === "multiple_choice" ||
    question.type === "true_false" ||
    question.type === "image_based"
  ) {
    return !String(value.optionId ?? "").trim();
  }
  return !String(value.text ?? "").trim();
}

function sameOrder(left: string[], right: string[]) {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

function matchingCorrect(question: ChemQuestion, value: ChemAnswerValue) {
  const matches = value.matches ?? {};
  return question.matchPairs.every(
    (pair) => normalizeAnswer(matches[pair.left] ?? "") === normalizeAnswer(pair.right),
  );
}

function textAccepted(question: ChemQuestion, value: ChemAnswerValue) {
  const given = normalizeAnswer(value.text ?? "");
  return question.acceptedAnswers.some((answer) => normalizeAnswer(answer) === given);
}

export function canAutoGrade(question: ChemQuestion) {
  if (
    question.type === "multiple_choice" ||
    question.type === "true_false" ||
    question.type === "fill_blank" ||
    question.type === "matching" ||
    question.type === "ordering" ||
    question.type === "image_based"
  ) {
    return true;
  }
  return question.autoGrade && question.acceptedAnswers.length > 0;
}

export function gradeOne(question: ChemQuestion, value: ChemAnswerValue | undefined): ChemMarkedAnswer {
  if (isBlankAnswer(question, value)) {
    return {
      questionId: question.id,
      value: value ?? {},
      status: "blank",
      marksEarned: 0,
      marksAvailable: 0,
    };
  }
  const answer = value ?? {};
  if (!canAutoGrade(question)) {
    return {
      questionId: question.id,
      value: answer,
      status: "pending",
      marksEarned: 0,
      marksAvailable: question.marks,
    };
  }

  let correct = false;
  if (
    question.type === "multiple_choice" ||
    question.type === "true_false" ||
    question.type === "image_based"
  ) {
    correct = Boolean(question.correctOptionId) && answer.optionId === question.correctOptionId;
  } else if (question.type === "matching") {
    correct = matchingCorrect(question, answer);
  } else if (question.type === "ordering") {
    correct = sameOrder(answer.order ?? [], question.correctOrder);
  } else {
    correct = textAccepted(question, answer);
  }

  return {
    questionId: question.id,
    value: answer,
    status: correct ? "correct" : "incorrect",
    marksEarned: correct ? question.marks : 0,
    marksAvailable: question.marks,
  };
}

export function gradeAttempt(questions: ChemQuestion[], answers: Record<string, ChemAnswerValue>) {
  const marked = questions.map((question) => gradeOne(question, answers[question.id]));
  const scored = marked.filter((item) => item.status !== "blank" && item.status !== "pending");
  const pending = marked.filter((item) => item.status === "pending");
  const score = scored.reduce((sum, item) => sum + item.marksEarned, 0);
  const available = scored.reduce((sum, item) => sum + item.marksAvailable, 0);
  const percent = available > 0 ? Math.round((score / available) * 100) : null;
  return {
    marked,
    score,
    available,
    percent,
    pendingReview: pending.length > 0,
  };
}

export function applyTeacherMark(
  question: ChemQuestion,
  current: ChemMarkedAnswer,
  decision: "correct" | "incorrect",
): ChemMarkedAnswer {
  if (current.status === "blank") return current;
  return {
    ...current,
    status: decision,
    marksEarned: decision === "correct" ? question.marks : 0,
    marksAvailable: question.marks,
  };
}

export function rescore(marked: ChemMarkedAnswer[]) {
  const scored = marked.filter((item) => item.status !== "blank" && item.status !== "pending");
  const pending = marked.filter((item) => item.status === "pending");
  const score = scored.reduce((sum, item) => sum + item.marksEarned, 0);
  const available = scored.reduce((sum, item) => sum + item.marksAvailable, 0);
  return {
    score,
    available,
    percent: available > 0 ? Math.round((score / available) * 100) : null,
    pendingReview: pending.length > 0,
  };
}
