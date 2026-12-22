/**
 * Typed client for the Interview Coach API.
 * All requests go through `request`, which attaches the bearer token,
 * normalises errors into `ApiError`, and broadcasts session expiry.
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");
const API_BASE = `${API_URL}/api/v1`;
const TOKEN_KEY = "interview_coach_token";
export const AUTH_EXPIRED_EVENT = "interview-coach:auth-expired";

// --- types -------------------------------------------------------------------

export type Difficulty = "easy" | "medium" | "hard";
export type InterviewStatus = "pending" | "in_progress" | "completed";

export type User = { id: number; name: string; email: string; created_at?: string | null };

export type AuthResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
};

export type ForgotPasswordResponse = {
  message: string;
  reset_token?: string | null;
};

export type MessageResponse = {
  message: string;
};

export type Answer = {
  id: number;
  question_id: number;
  content: string;
  created_at: string;
  updated_at?: string | null;
};

export type Feedback = {
  id: number;
  answer_id: number;
  content: string;
  score: number | null;
  strengths: string | null;
  improvements: string | null;
  created_at: string;
  updated_at?: string | null;
};

export type Question = {
  id: number;
  interview_id: number;
  content: string;
  order: number;
  created_at?: string | null;
  answer: Answer | null;
  feedback: Feedback | null;
};

export type InterviewSummary = {
  id: number;
  title: string;
  role: string | null;
  topic: string | null;
  difficulty: Difficulty;
  status: InterviewStatus;
  created_at: string;
  updated_at?: string | null;
  completed_at?: string | null;
  question_count: number;
  answered_count: number;
  evaluated_count: number;
  average_score: number | null;
};

export type InterviewDetail = InterviewSummary & { questions: Question[] };

export type InterviewList = { items: InterviewSummary[]; total: number; limit: number; offset: number };

export type DashboardStats = {
  total_interviews: number;
  completed_interviews: number;
  questions_answered: number;
  average_score: number | null;
  recent_scores: number[];
};

// --- token storage -------------------------------------------------------------

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  set(token: string) {
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    window.localStorage.removeItem(TOKEN_KEY);
  },
};

// --- core request --------------------------------------------------------------

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string = "error",
    public requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  json?: unknown;
  form?: Record<string, string>;
  auth?: boolean;
  timeoutMs?: number;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { json, form, auth = true, timeoutMs = 60_000, headers, ...init } = options;
  const finalHeaders = new Headers(headers);
  let body: BodyInit | undefined;

  if (json !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
    body = JSON.stringify(json);
  } else if (form) {
    body = new URLSearchParams(form);
  }

  const token = auth ? tokenStore.get() : null;
  if (token) finalHeaders.set("Authorization", `Bearer ${token}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (init.signal) init.signal.addEventListener("abort", () => controller.abort());

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers: finalHeaders, body, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.", 0, "timeout");
    }
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0, "network");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let message = "Something went wrong. Please try again.";
    let code = "error";
    try {
      const data = await res.json();
      if (typeof data.detail === "string") message = data.detail;
      if (typeof data.code === "string") code = data.code;
    } catch {
      /* non-JSON error body */
    }
    if (res.status === 401 && token) {
      tokenStore.clear();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    throw new ApiError(message, res.status, code, res.headers.get("X-Request-ID") ?? undefined);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// --- endpoints -----------------------------------------------------------------

export const api = {
  submitSupport: (input: { kind: "feedback" | "report"; message: string; email?: string }) =>
    request<{ reference: string }>("/support", { method: "POST", json: input, auth: false }),

  register: (input: { name: string; email: string; password: string }) =>
    request<User>("/auth/register", { method: "POST", json: input, auth: false }),

  login: (input: { email: string; password: string }) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      form: { username: input.email, password: input.password },
      auth: false,
    }),

  forgotPassword: (email: string) =>
    request<ForgotPasswordResponse>("/auth/forgot-password", {
      method: "POST",
      json: { email },
      auth: false,
    }),

  resetPassword: (input: { token: string; new_password: string }) =>
    request<MessageResponse>("/auth/reset-password", {
      method: "POST",
      json: input,
      auth: false,
    }),

  me: () => request<User>("/users/me"),
  updateMe: (input: { name: string }) => request<User>("/users/me", { method: "PATCH", json: input }),
  changePassword: (input: { current_password: string; new_password: string }) =>
    request<void>("/users/me/password", { method: "POST", json: input }),
  deleteMe: () => request<void>("/users/me", { method: "DELETE" }),

  stats: () => request<DashboardStats>("/interviews/stats"),
  listInterviews: (params: { limit?: number; offset?: number; status?: InterviewStatus; q?: string } = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") search.set(k, String(v));
    });
    const qs = search.toString();
    return request<InterviewList>(`/interviews${qs ? `?${qs}` : ""}`);
  },
  createInterview: (input: {
    title: string;
    role?: string;
    topic?: string;
    difficulty: Difficulty;
    question_count: number;
  }) => request<InterviewDetail>("/interviews", { method: "POST", json: input, timeoutMs: 120_000 }),
  getInterview: (id: number) => request<InterviewDetail>(`/interviews/${id}`),
  updateInterview: (
    id: number,
    input: Partial<{ title: string; role: string | null; topic: string | null; difficulty: Difficulty; status: InterviewStatus }>,
  ) => request<InterviewDetail>(`/interviews/${id}`, { method: "PATCH", json: input }),
  deleteInterview: (id: number) => request<void>(`/interviews/${id}`, { method: "DELETE" }),

  addQuestion: (interviewId: number, content: string) =>
    request<Question>(`/interviews/${interviewId}/questions`, { method: "POST", json: { content } }),
  generateQuestions: (
    interviewId: number,
    input: { count: number; role?: string; topic?: string; difficulty?: Difficulty },
  ) =>
    request<Question[]>(`/interviews/${interviewId}/questions/generate`, {
      method: "POST",
      json: input,
      timeoutMs: 120_000,
    }),
  deleteQuestion: (interviewId: number, questionId: number) =>
    request<void>(`/interviews/${interviewId}/questions/${questionId}`, { method: "DELETE" }),
  saveAnswer: (interviewId: number, questionId: number, content: string) =>
    request<Question>(`/interviews/${interviewId}/questions/${questionId}/answer`, {
      method: "PUT",
      json: { content },
    }),
  evaluate: (interviewId: number, questionId: number) =>
    request<Question>(`/interviews/${interviewId}/questions/${questionId}/evaluate`, {
      method: "POST",
      timeoutMs: 120_000,
    }),
};

export function errorMessage(err: unknown, fallback = "Something went wrong."): string {
  return err instanceof Error && err.message ? err.message : fallback;
}
