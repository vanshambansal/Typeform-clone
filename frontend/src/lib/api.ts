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
      "We couldn't connect. Check that the backend is running and try again.",
      "NETWORK_ERROR",
      0,
    );
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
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
  forms: (search = "", page = 1) =>
    request<Page<FormSummary>>(
      `/forms?${new URLSearchParams({ search, page: String(page), page_size: "24" })}`,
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
    },
  ) =>
    send<{ submission_id: string; submitted_at: string }>(
      `/public/forms/${slug}/responses`,
      "POST",
      payload,
    ),
  versions: (id: string) =>
    request<{ items: Version[] }>(`/forms/${id}/versions`),
  responses: (id: string, versionId: string, page = 1) =>
    request<Page<Submission> & { definition: FormDefinition | null }>(
      `/forms/${id}/responses?${new URLSearchParams({ ...(versionId ? { version_id: versionId } : {}), page: String(page) })}`,
    ),
  response: (id: string, responseId: string) =>
    request<SubmissionDetail>(`/forms/${id}/responses/${responseId}`),
  summary: (id: string, versionId: string) =>
    request<ResultsSummary>(`/forms/${id}/summary?version_id=${versionId}`),
};
