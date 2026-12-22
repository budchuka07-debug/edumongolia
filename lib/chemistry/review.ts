import type { ChemAnswerValue, ChemMarkedAnswer, ChemQuestion, ChemTopic } from "./types";

export function formatAnswer(question: ChemQuestion | undefined, value: ChemAnswerValue) {
  if (!question) return "";
  if (value.optionId) {
    return question.options.find((option) => option.id === value.optionId)?.label ?? value.optionId;
  }
  if (value.text) return value.text;
  if (value.matches) {
    return Object.entries(value.matches)
      .map(([left, right]) => `${left} → ${right}`)
      .join("; ");
  }
  if (value.order?.length) {
    return value.order
      .map((id) => question.orderItems.find((item) => String(item.id) === String(id))?.label ?? String(id))
      .join(", ");
  }
  return "";
}

export function correctAnswerText(question: ChemQuestion | undefined) {
  if (!question) return "";
  if (question.correctOptionId) {
    return question.options.find((option) => option.id === question.correctOptionId)?.label ?? question.correctOptionId;
  }
  if (question.acceptedAnswers.length) return question.acceptedAnswers.join(", ");
  if (question.matchPairs.length) return question.matchPairs.map((pair) => `${pair.left} → ${pair.right}`).join("; ");
  if (question.correctOrder.length) {
    return question.correctOrder
      .map((id) => question.orderItems.find((item) => String(item.id) === String(id))?.label ?? String(id))
      .join(", ");
  }
  return "";
}

export function buildErrorAnalysis(input: {
  marked: ChemMarkedAnswer[];
  questions: ChemQuestion[];
  topics: ChemTopic[];
}) {
  const counts = { correct: 0, incorrect: 0, blank: 0, pending: 0 };
  const topicMap = new Map<string, { earned: number; available: number; missed: number }>();
  const mistakes = [];

  for (const marked of input.marked) {
    counts[marked.status] += 1;
    const question = input.questions.find((item) => item.id === marked.questionId);
    if (question && marked.status !== "blank" && marked.status !== "pending") {
      const current = topicMap.get(question.topicId) ?? { earned: 0, available: 0, missed: 0 };
      current.earned += marked.marksEarned;
      current.available += marked.marksAvailable;
      if (marked.status === "incorrect") current.missed += 1;
      topicMap.set(question.topicId, current);
    }
    if (marked.status === "incorrect" || marked.status === "blank") {
      mistakes.push({
        questionId: marked.questionId,
        prompt: question?.prompt ?? marked.questionId,
        status: marked.status,
        yourAnswer: formatAnswer(question, marked.value) || "",
        correctAnswer: correctAnswerText(question),
        explanationEn: question?.explanationEn ?? "",
        explanationMn: question?.explanationMn ?? "",
        topicId: question?.topicId ?? "",
      });
    }
  }

  return {
    counts,
    topics: [...topicMap.entries()].map(([topicId, marks]) => ({
      topicId,
      title: input.topics.find((topic) => topic.id === topicId)?.title ?? { mn: topicId, en: topicId },
      ...marks,
    })),
    mistakes,
  };
}
