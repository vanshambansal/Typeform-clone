import type { FormDefinition, Question } from "@/lib/forms";

export type BuilderAction =
  | { type: "title"; title: string }
  | { type: "add"; question: Question; after?: string }
  | { type: "update"; id: string; changes: Partial<Question> }
  | { type: "delete"; id: string }
  | { type: "reorder"; active: string; over: string };

export function builderReducer(
  state: FormDefinition,
  action: BuilderAction,
): FormDefinition {
  switch (action.type) {
    case "title":
      return { ...state, title: action.title };
    case "add": {
      const questions = [...state.questions];
      const index = action.after
        ? questions.findIndex((question) => question.id === action.after) + 1
        : questions.length;
      questions.splice(index, 0, action.question);
      return { ...state, questions };
    }
    case "update":
      return {
        ...state,
        questions: state.questions.map((question) =>
          question.id === action.id
            ? { ...question, ...action.changes, id: question.id }
            : question,
        ),
      };
    case "delete":
      return {
        ...state,
        questions: state.questions.filter(
          (question) => question.id !== action.id,
        ),
      };
    case "reorder": {
      const from = state.questions.findIndex(
        (question) => question.id === action.active,
      );
      const to = state.questions.findIndex(
        (question) => question.id === action.over,
      );
      if (from < 0 || to < 0 || from === to) return state;
      const questions = [...state.questions];
      questions.splice(to, 0, questions.splice(from, 1)[0]);
      return { ...state, questions };
    }
  }
}
