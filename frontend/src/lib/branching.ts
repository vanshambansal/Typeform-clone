import type { Answers, FormDefinition, Question } from "./forms";

export function nextQuestionIndex(
  definition: FormDefinition,
  index: number,
  answers: Answers,
): number {
  const question = definition.questions[index];
  const rule = question?.rules?.find(
    (rule) => rule.value === answers[question.id],
  );
  if (rule?.target === "end") return definition.questions.length;
  const target = rule
    ? definition.questions.findIndex((item) => item.id === rule.target)
    : -1;
  // Incomplete editor previews must also stay safe when a rule target was moved.
  return target > index ? target : index + 1;
}

export function questionPath(
  definition: FormDefinition,
  answers: Answers,
): Question[] {
  const path: Question[] = [];
  let index = 0;
  while (index < definition.questions.length) {
    path.push(definition.questions[index]);
    index = nextQuestionIndex(definition, index, answers);
  }
  return path;
}
