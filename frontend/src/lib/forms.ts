import { z } from "zod";

export const questionTypes = [
  "short_text",
  "long_text",
  "multiple_choice",
  "dropdown",
  "email",
  "number",
  "yes_no",
  "rating",
  "file_upload",
] as const;
export type QuestionType = (typeof questionTypes)[number];
export interface FileAnswer {
  name: string;
  content_type: string;
  data?: string;
  size?: number;
  sha256?: string;
}
export type AnswerValue = string | number | boolean | FileAnswer | null;
export type Answers = Record<string, AnswerValue>;

export interface QuestionOption {
  id: string;
  label: string;
}
export interface Question {
  id: string;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  settings: { steps?: number; max_length?: number; placeholder?: string };
  options: QuestionOption[];
  rules?: { value: string | boolean; target: string }[];
}
export interface FormConfig {
  theme: {
    question: string;
    answer: string;
    button: string;
    button_text: string;
    background: string;
    font: "inter" | "system" | "serif";
  };
  ending: { title: string; message: string };
}
export const defaultConfig: FormConfig = {
  theme: {
    question: "#2a222b",
    answer: "#3c323e",
    button: "#3c323e",
    button_text: "#ffffff",
    background: "#ffffff",
    font: "inter",
  },
  ending: {
    title: "Thanks for your time.",
    message: "Your response has been sent. You’ve made a difference.",
  },
};
export interface FormDefinition {
  title: string;
  questions: Question[];
  config?: FormConfig;
}
export interface FormSummary {
  id: string;
  title: string;
  public_slug: string;
  public_path: string;
  revision: number;
  is_published: boolean;
  has_unpublished_changes: boolean;
  active_version_id: string | null;
  active_version_number: number | null;
  response_count: number;
  completion_rate?: number | null;
  question_count: number;
  created_at: string;
  updated_at: string;
}
export interface DraftResponse {
  form: FormSummary;
  revision: number;
  draft: FormDefinition;
}
export interface PublishedForm {
  form_id: string;
  version_id: string;
  version_number: number;
  definition: FormDefinition;
}
export interface Version {
  id: string;
  version_number: number;
  title: string;
  is_active: boolean;
  published_at: string;
  response_count: number;
}
export interface Submission {
  id: string;
  version_id: string;
  version_number: number;
  submitted_at: string;
  answers: { question_id: string; value: AnswerValue }[];
}
export interface SubmissionDetail extends Submission {
  definition: FormDefinition;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
export interface Distribution {
  value: AnswerValue;
  label: string;
  count: number;
  percentage: number;
}
export interface QuestionSummary {
  question_id: string;
  title: string;
  type: QuestionType;
  answered_count: number;
  skipped_count: number;
  distribution: Distribution[];
  average?: number | null;
  minimum?: number | null;
  maximum?: number | null;
}
export interface ResultsSummary {
  version_id: string;
  version_number: number;
  response_count: number;
  questions: QuestionSummary[];
}

export const typeDetails: Record<
  QuestionType,
  { label: string; description: string; color: string }
> = {
  file_upload: {
    label: "File Upload",
    description: "PDF, PNG or JPEG up to 2 MB",
    color: "#b8e3df",
  },
  short_text: {
    label: "Short Text",
    description: "A little space for a big idea",
    color: "#c4d7f2",
  },
  long_text: {
    label: "Long Text",
    description: "Give people room to express themselves",
    color: "#c4d7f2",
  },
  multiple_choice: {
    label: "Multiple Choice",
    description: "Let people choose from a list",
    color: "#d0c4ee",
  },
  dropdown: {
    label: "Dropdown",
    description: "A compact list of possibilities",
    color: "#d0c4ee",
  },
  email: {
    label: "Email",
    description: "Keep the conversation going",
    color: "#f5c3d5",
  },
  number: {
    label: "Number",
    description: "When the answer is a number",
    color: "#ffe19c",
  },
  yes_no: {
    label: "Yes/No",
    description: "Sometimes it really is that simple",
    color: "#d0c4ee",
  },
  rating: {
    label: "Rating",
    description: "Find out how they really feel",
    color: "#c5e6b5",
  },
};

export function createQuestion(type: QuestionType): Question {
  return {
    id: crypto.randomUUID(),
    type,
    title: "",
    description: "",
    required: false,
    rules: [],
    settings: type === "rating" ? { steps: 5 } : {},
    options: ["multiple_choice", "dropdown"].includes(type)
      ? ["Choice 1", "Choice 2"].map((label) => ({
          id: crypto.randomUUID(),
          label,
        }))
      : [],
  };
}

export function cloneQuestion(question: Question): Question {
  const optionIds = new Map(
    question.options.map((option) => [option.id, crypto.randomUUID()]),
  );
  return {
    ...structuredClone(question),
    id: crypto.randomUUID(),
    options: question.options.map((option) => ({
      ...option,
      id: optionIds.get(option.id)!,
    })),
    rules: question.rules?.map((rule) => ({
      ...rule,
      value:
        typeof rule.value === "string"
          ? (optionIds.get(rule.value) ?? rule.value)
          : rule.value,
    })),
  };
}

const textSchema = z
  .string()
  .trim()
  .max(1000, "Keep your answer under 1,000 characters.");
const longTextSchema = z
  .string()
  .trim()
  .max(10000, "Keep your answer under 10,000 characters.");

export function validateAnswer(
  question: Question,
  value: AnswerValue | undefined,
): string | null {
  const missing =
    value === null ||
    value === undefined ||
    (typeof value === "string" && !value.trim());
  if (missing) return question.required ? "Please fill this in" : null;
  switch (question.type) {
    case "file_upload":
      return typeof value === "object" &&
        value !== null &&
        "name" in value &&
        Boolean(value.data)
        ? null
        : "Choose a PDF, PNG or JPEG up to 2 MB";
    case "short_text":
    case "long_text": {
      const maximum = question.settings.max_length;
      if (typeof value === "string" && maximum && value.length > maximum)
        return `Use ${maximum} characters or fewer`;
      const result = (
        question.type === "long_text" ? longTextSchema : textSchema
      ).safeParse(value);
      return result.success ? null : result.error.issues[0].message;
    }
    case "email":
      return z
        .email()
        .safeParse(typeof value === "string" ? value.trim() : value).success
        ? null
        : "Hmm… that email doesn't look right";
    case "number":
      return typeof value === "number" && Number.isFinite(value)
        ? null
        : "Please enter a valid number";
    case "yes_no":
      return typeof value === "boolean" ? null : "Please choose Yes or No";
    case "rating":
      return typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 1 &&
        value <= (question.settings.steps ?? 5)
        ? null
        : "Please select a rating";
    default:
      return question.options.some((option) => option.id === value)
        ? null
        : "Please choose an available option";
  }
}

export function displayAnswer(
  question: Question,
  value: AnswerValue | undefined,
): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return value.name;
  if (question.type === "yes_no") return value ? "Yes" : "No";
  if (question.type === "multiple_choice" || question.type === "dropdown")
    return question.options.find((option) => option.id === value)?.label ?? "—";
  return String(value);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}
