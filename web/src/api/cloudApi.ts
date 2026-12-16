export const MAX_CODE_BYTES = 51_200;

export function utf8ByteSize(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function formatViDate(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export interface SnippetResponse {
  id: string;
  title: string;
  code: string;
  created_at: number;
  expires_at: number;
}

export interface CreateSnippetResult {
  id: string;
  url: string;
  expires_at: number;
}

export interface AssignmentTestCase {
  inputs: string[];
  expected_stdout: string[];
  hidden?: boolean;
}

export interface CreateAssignmentPayload {
  title: string;
  teacher_name: string;
  grade: string;
  difficulty: string;
  description: string;
  starter_code: string;
  hints: string[];
  test_cases: AssignmentTestCase[];
}

export interface CreateAssignmentResult {
  id: string;
  teacher_key: string;
  student_url: string;
  teacher_url: string;
  expires_at: number;
}

export interface PublicAssignment {
  id: string;
  title: string;
  teacher_name: string;
  grade: string;
  difficulty: string;
  description: string;
  starter_code: string;
  hints: string[];
  test_cases: AssignmentTestCase[];
  created_at: number;
  expires_at: number;
}

export interface SubmissionRecord {
  id: string;
  assignment_id: string;
  student_name: string;
  class_name: string;
  passed_count: number;
  total_count: number;
  score: number;
  code: string;
  submitted_at: number;
}

export interface TeacherSubmissionsResponse {
  assignment: {
    id: string;
    title: string;
    teacher_name: string;
    grade: string;
    difficulty: string;
    created_at: number;
    expires_at: number;
  };
  submissions: SubmissionRecord[];
}

export type GalleryCategory =
  | "but_ve"
  | "tro_choi"
  | "am_thanh"
  | "bieu_do"
  | "khac";

export interface GalleryItem {
  id: string;
  title: string;
  author_name: string;
  category: GalleryCategory;
  description: string;
  code: string;
  thumbnail_data: string;
  likes: number;
  remixes: number;
  created_at: number;
}

export interface GalleryListResponse {
  items: GalleryItem[];
  page: number;
  page_size: number;
  total: number;
  has_more: boolean;
}

async function parseApiJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error("Máy chủ API không phản hồi JSON hợp lệ.");
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `Lỗi máy chủ (${res.status})`,
    );
  }
  return data as unknown as T;
}

export async function saveSnippet(
  code: string,
  title: string,
): Promise<CreateSnippetResult> {
  const res = await fetch("/api/snippets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, title }),
  });
  return parseApiJson<CreateSnippetResult>(res);
}

export async function fetchSnippet(id: string): Promise<SnippetResponse> {
  const res = await fetch(`/api/snippets/${encodeURIComponent(id)}`);
  return parseApiJson<SnippetResponse>(res);
}

export async function createAssignment(
  payload: CreateAssignmentPayload,
): Promise<CreateAssignmentResult> {
  const res = await fetch("/api/assignments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<CreateAssignmentResult>(res);
}

export async function fetchAssignment(id: string): Promise<PublicAssignment> {
  const res = await fetch(`/api/assignments/${encodeURIComponent(id)}`);
  return parseApiJson<PublicAssignment>(res);
}

export async function submitAssignment(
  assignmentId: string,
  payload: {
    student_name: string;
    class_name: string;
    passed_count: number;
    total_count: number;
    score: number;
    code: string;
  },
): Promise<{ id: string; submitted_at: number }> {
  const res = await fetch(
    `/api/assignments/${encodeURIComponent(assignmentId)}/submissions`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  return parseApiJson<{ id: string; submitted_at: number }>(res);
}

export async function fetchTeacherSubmissions(
  assignmentId: string,
  teacherKey: string,
): Promise<TeacherSubmissionsResponse> {
  const res = await fetch(
    `/api/assignments/${encodeURIComponent(assignmentId)}/submissions?key=${encodeURIComponent(teacherKey)}`,
  );
  return parseApiJson<TeacherSubmissionsResponse>(res);
}

export async function fetchGallery(params: {
  category?: string;
  q?: string;
  sort?: "newest" | "popular";
  page?: number;
}): Promise<GalleryListResponse> {
  const sp = new URLSearchParams();
  if (params.category && params.category !== "all") {
    sp.set("category", params.category);
  }
  if (params.q && params.q.trim()) {
    sp.set("q", params.q.trim());
  }
  if (params.sort) {
    sp.set("sort", params.sort);
  }
  if (params.page && params.page > 1) {
    sp.set("page", String(params.page));
  }
  const qs = sp.toString();
  const res = await fetch(`/api/gallery${qs ? `?${qs}` : ""}`);
  return parseApiJson<GalleryListResponse>(res);
}

export async function publishToGallery(payload: {
  title: string;
  author_name: string;
  category: GalleryCategory;
  description: string;
  code: string;
  thumbnail_data: string;
}): Promise<{ id: string; url: string }> {
  const res = await fetch("/api/gallery", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<{ id: string; url: string }>(res);
}

export async function fetchGalleryItem(id: string): Promise<GalleryItem> {
  const res = await fetch(`/api/gallery/${encodeURIComponent(id)}`);
  return parseApiJson<GalleryItem>(res);
}

export async function likeGalleryItem(
  id: string,
  action: "like" | "unlike" = "like",
): Promise<{ id: string; likes: number }> {
  const res = await fetch(`/api/gallery/${encodeURIComponent(id)}/like`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
  return parseApiJson<{ id: string; likes: number }>(res);
}

export async function remixGalleryItem(
  id: string,
): Promise<{ remixes: number; code: string; title: string }> {
  const res = await fetch(`/api/gallery/${encodeURIComponent(id)}/remix`, {
    method: "POST",
  });
  return parseApiJson<{ remixes: number; code: string; title: string }>(res);
}
