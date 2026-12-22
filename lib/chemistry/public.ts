import type { ChemQuestion, PublicQuestion } from "./types";

export function toPublicQuestion(question: ChemQuestion): PublicQuestion {
  return {
    id: question.id,
    topicId: question.topicId,
    type: question.type,
    prompt: question.prompt,
    imagePath: question.imagePath,
    options: question.options.map((option) => ({ id: option.id, label: option.label })),
    matchLeft: question.matchPairs.map((pair) => pair.left),
    matchRight: question.matchPairs.map((pair) => pair.right),
    orderItems: question.orderItems.map((item) => ({ id: item.id, label: item.label })),
    difficulty: question.difficulty,
    marks: question.marks,
    timeLimitSec: question.timeLimitSec,
  };
}

export function publicQuestionHasKey(question: PublicQuestion) {
  return (
    "correctOptionId" in question ||
    "acceptedAnswers" in question ||
    "correctOrder" in question ||
    "explanationEn" in question ||
    "explanationMn" in question ||
    "matchPairs" in question
  );
}
