import type {
  DraftResponse,
  FormDefinition,
  FormSummary,
  Page,
  PublishedForm,
  ResultsSummary,
  Submission,
  SubmissionDetail,
  Version,
  AnswerValue,
} from "./forms";

export interface FieldError {
  question_id?: string;
  field: string;
  message: string;
}
export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    public fieldErrors: FieldError[] = [],
    public currentRevision?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const baseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      signal: options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(30000)])
        : AbortSignal.timeout(30000),
      cache: "no-store",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new ApiError(
      "We couldn't connect. Check your connection and try again.",
      "NETWORK_ERROR",
      0,
    );
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (response.ok && body === null)
    throw new ApiError(
      "We couldn't confirm the response. Please try again.",
      "INVALID_RESPONSE",
      0,
    );
  if (!response.ok) {
    const error = body?.error;
    throw new ApiError(
      error?.message ?? "Something went wrong. Please try again.",
      error?.code ?? "HTTP_ERROR",
      response.status,
      error?.field_errors ?? [],
      error?.current_revision,
    );
  }
  return body as T;
}

function send<T>(path: string, method: string, payload?: unknown) {
  return request<T>(path, {
    method,
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
  });
}

export const api = {
  csvUrl: (id: string, versionId: string) =>
    `${baseUrl}/forms/${id}/export.csv?version_id=${encodeURIComponent(versionId)}`,
  forms: (search = "", page = 1, sort = "updated") =>
    request<
      Page<FormSummary> & {
        workspace_total: number;
        total_response_count: number;
      }
    >(
      `/forms?${new URLSearchParams({ search, page: String(page), page_size: "24", sort })}`,
    ),
  create: (title: string) => send<DraftResponse>("/forms", "POST", { title }),
  draft: (id: string) => request<DraftResponse>(`/forms/${id}/draft`),
  save: (id: string, expected_revision: number, draft: FormDefinition) =>
    send<DraftResponse>(`/forms/${id}/draft`, "PUT", {
      expected_revision,
      draft,
    }),
  rename: (id: string, expected_revision: number, title: string) =>
    send<DraftResponse>(`/forms/${id}`, "PATCH", { expected_revision, title }),
  duplicate: (id: string, expected_revision: number) =>
    send<DraftResponse>(`/forms/${id}/duplicate`, "POST", {
      expected_revision,
    }),
  delete: (id: string) => send<void>(`/forms/${id}`, "DELETE"),
  publish: (id: string, expected_revision: number) =>
    send<{
      version_id: string;
      version_number: number;
      published_revision: number;
      public_path: string;
      form: FormSummary;
    }>(`/forms/${id}/publish`, "POST", { expected_revision }),
  unpublish: (id: string) =>
    send<DraftResponse>(`/forms/${id}/unpublish`, "POST"),
  publicForm: (slug: string, signal?: AbortSignal) =>
    request<PublishedForm>(`/public/forms/${slug}`, { signal }),
  submit: (
    slug: string,
    payload: {
      version_id: string;
      request_key: string;
      answers: { question_id: string; value: AnswerValue }[];
      session_id?: string;
    },
  ) =>
    send<{ submission_id: string; submitted_at: string }>(
      `/public/forms/${slug}/responses`,
      "POST",
      payload,
    ),
  versions: (id: string) =>
    request<{ items: Version[] }>(`/forms/${id}/versions`),
  saveProgress: (
    slug: string,
    versionId: string,
    sessionId: string,
    answers: Record<string, AnswerValue>,
  ) =>
    send<ProgressSession>(`/public/forms/${slug}/sessions`, "POST", {
      version_id: versionId,
      session_id: sessionId,
      answers: Object.entries(answers).map(([question_id, value]) => ({
        question_id,
        value,
      })),
    }),
  progress: (slug: string, sessionId: string) =>
    request<ProgressSession>(`/public/forms/${slug}/sessions/${sessionId}`),
  activity: (id: string, versionId: string, page = 1) =>
    request<Activity>(
      `/forms/${id}/activity?${new URLSearchParams({ ...(versionId ? { version_id: versionId } : {}), page: String(page) })}`,
    ),
  partialResponse: (id: string, sessionId: string) =>
    request<SubmissionDetail>(`/forms/${id}/partials/${sessionId}`),
  fileUrl: (id: string, responseId: string, questionId: string) =>
    `${baseUrl}/forms/${id}/responses/${responseId}/files/${questionId}`,
  responses: (id: string, versionId: string, page = 1, search = "") =>
    request<Page<Submission> & { definition: FormDefinition | null }>(
      `/forms/${id}/responses?${new URLSearchParams({ ...(versionId ? { version_id: versionId } : {}), page: String(page), search })}`,
    ),
  response: (id: string, responseId: string) =>
    request<SubmissionDetail>(`/forms/${id}/responses/${responseId}`),
  summary: (id: string, versionId: string) =>
    request<ResultsSummary>(`/forms/${id}/summary?version_id=${versionId}`),
};

export interface ProgressSession {
  id: string;
  version_id: string;
  answers: { question_id: string; value: AnswerValue }[];
  completed: boolean;
  updated_at: string;
}
export interface Activity {
  started_count: number;
  completed_count: number;
  partial_count: number;
  completion_rate: number | null;
  items: {
    id: string;
    version_id: string;
    updated_at: string;
    answered_count: number;
  }[];
  page: number;
  page_size: number;
  total: number;
}
