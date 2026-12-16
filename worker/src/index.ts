interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface Fetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

const MAX_PAYLOAD_BYTES = 51_200; // 50 KB
const MAX_GALLERY_THUMBNAIL_BYTES = 150_000;
const MAX_GALLERY_BODY_BYTES = 220_000;
const GALLERY_CATEGORIES = new Set([
  "but_ve",
  "tro_choi",
  "am_thanh",
  "bieu_do",
  "khac",
]);
const GALLERY_PAGE_SIZE = 12;
const TTL_90_DAYS = 90 * 86_400;
const NANOID_ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-";

function generateNanoId(size: number): string {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  let id = "";
  for (let i = 0; i < size; i++) {
    id += NANOID_ALPHABET[bytes[i] & 63];
  }
  return id;
}

function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function errorResponse(message: string, status: number): Response {
  return jsonResponse({ error: message }, status);
}

async function readJsonBody(
  request: Request,
  maxBytes = MAX_PAYLOAD_BYTES,
): Promise<
  | { ok: true; data: Record<string, unknown>; rawBytes: number }
  | { ok: false; response: Response }
> {
  const rawText = await request.text();
  const rawBytes = utf8Bytes(rawText);
  if (rawBytes > maxBytes) {
    return {
      ok: false,
      response: errorResponse(
        `Dữ liệu vượt quá giới hạn cho phép (tối đa ${maxBytes.toLocaleString("vi-VN")} byte).`,
        413,
      ),
    };
  }
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        ok: false,
        response: errorResponse("Dữ liệu JSON không hợp lệ.", 400),
      };
    }
    return {
      ok: true,
      data: parsed as Record<string, unknown>,
      rawBytes,
    };
  } catch {
    return {
      ok: false,
      response: errorResponse("Không thể phân tích nội dung JSON gửi lên.", 400),
    };
  }
}

interface GalleryItemRow {
  id: string;
  title: string;
  author_name: string;
  category: string;
  description: string;
  code: string;
  thumbnail_data: string;
  likes: number;
  remixes: number;
  created_at: number;
}
interface SnippetRow {
  id: string;
  title: string;
  code: string;
  created_at: number;
  expires_at: number;
}

interface AssignmentRow {
  id: string;
  teacher_key: string;
  title: string;
  teacher_name: string;
  grade: string;
  difficulty: string;
  description: string;
  starter_code: string;
  hints_json: string;
  test_cases_json: string;
  created_at: number;
  expires_at: number;
}

interface SubmissionRow {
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

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname;
  const method = request.method.toUpperCase();

  // 1. POST /api/snippets
  if (method === "POST" && path === "/api/snippets") {
    const body = await readJsonBody(request);
    if (!body.ok) return body.response;

    const code = typeof body.data.code === "string" ? body.data.code : "";
    const title =
      typeof body.data.title === "string" && body.data.title.trim()
        ? body.data.title.trim().slice(0, 120)
        : "Đoạn mã Bamboo Script";

    if (code.trim().length === 0) {
      return errorResponse("Mã nguồn không được để trống.", 400);
    }
    if (utf8Bytes(code) > MAX_PAYLOAD_BYTES) {
      return errorResponse(
        "Mã nguồn vượt quá giới hạn 50 KB (tối đa 51.200 byte).",
        413,
      );
    }

    const id = generateNanoId(10);
    const createdAt = nowSeconds();
    const expiresAt = createdAt + TTL_90_DAYS;

    await env.DB.prepare(
      "INSERT INTO snippets (id, title, code, created_at, expires_at) VALUES (?1, ?2, ?3, ?4, ?5)",
    )
      .bind(id, title, code, createdAt, expiresAt)
      .run();

    return jsonResponse(
      {
        id,
        url: `/s/${id}`,
        expires_at: expiresAt,
      },
      201,
    );
  }

  // 2. GET /api/snippets/:id
  const snippetMatch = path.match(/^\/api\/snippets\/([A-Za-z0-9_-]{4,32})$/);
  if (method === "GET" && snippetMatch) {
    const id = snippetMatch[1];
    const row = await env.DB.prepare(
      "SELECT id, title, code, created_at, expires_at FROM snippets WHERE id = ?1",
    )
      .bind(id)
      .first<SnippetRow>();

    if (!row) {
      return errorResponse("Không tìm thấy liên kết chia sẻ này.", 404);
    }
    if (row.expires_at < nowSeconds()) {
      await env.DB.prepare("DELETE FROM snippets WHERE id = ?1").bind(id).run();
      return errorResponse("Liên kết chia sẻ này đã hết hạn (sau 90 ngày).", 410);
    }
    return jsonResponse(row);
  }

  // 3. POST /api/assignments
  if (method === "POST" && path === "/api/assignments") {
    const body = await readJsonBody(request);
    if (!body.ok) return body.response;

    const title =
      typeof body.data.title === "string" ? body.data.title.trim() : "";
    const teacherName =
      typeof body.data.teacher_name === "string"
        ? body.data.teacher_name.trim()
        : "";
    const grade =
      typeof body.data.grade === "string" ? body.data.grade.trim() : "THCS";
    const difficulty =
      typeof body.data.difficulty === "string"
        ? body.data.difficulty.trim()
        : "Trung bình";
    const description =
      typeof body.data.description === "string" ? body.data.description.trim() : "";
    const starterCode =
      typeof body.data.starter_code === "string" ? body.data.starter_code : "";
    const hints = Array.isArray(body.data.hints) ? body.data.hints : [];
    const testCases = Array.isArray(body.data.test_cases)
      ? body.data.test_cases
      : [];

    if (!title || !teacherName || !description) {
      return errorResponse(
        "Vui lòng nhập đầy đủ Tiêu đề, Tên giáo viên và Mô tả bài tập.",
        400,
      );
    }
    if (testCases.length === 0) {
      return errorResponse("Đề bài phải có ít nhất 1 test case để chấm tự động.", 400);
    }

    const id = generateNanoId(10);
    const teacherKey = generateNanoId(24);
    const createdAt = nowSeconds();
    const expiresAt = createdAt + TTL_90_DAYS;

    await env.DB.prepare(
      `INSERT INTO assignments
       (id, teacher_key, title, teacher_name, grade, difficulty, description, starter_code, hints_json, test_cases_json, created_at, expires_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`,
    )
      .bind(
        id,
        teacherKey,
        title.slice(0, 160),
        teacherName.slice(0, 100),
        grade.slice(0, 40),
        difficulty.slice(0, 40),
        description,
        starterCode,
        JSON.stringify(hints),
        JSON.stringify(testCases),
        createdAt,
        expiresAt,
      )
      .run();

    return jsonResponse(
      {
        id,
        teacher_key: teacherKey,
        student_url: `/bai-tap/${id}`,
        teacher_url: `/giao-vien/${id}?key=${teacherKey}`,
        expires_at: expiresAt,
      },
      201,
    );
  }

  // 4. GET /api/assignments/:id (không trả teacher_key)
  const assignmentMatch = path.match(
    /^\/api\/assignments\/([A-Za-z0-9_-]{4,32})$/,
  );
  if (method === "GET" && assignmentMatch) {
    const id = assignmentMatch[1];
    const row = await env.DB.prepare(
      `SELECT id, title, teacher_name, grade, difficulty, description, starter_code, hints_json, test_cases_json, created_at, expires_at
       FROM assignments WHERE id = ?1`,
    )
      .bind(id)
      .first<Omit<AssignmentRow, "teacher_key">>();

    if (!row) {
      return errorResponse("Không tìm thấy đề bài tập này.", 404);
    }
    if (row.expires_at < nowSeconds()) {
      await env.DB.prepare("DELETE FROM assignments WHERE id = ?1").bind(id).run();
      await env.DB.prepare("DELETE FROM submissions WHERE assignment_id = ?1")
        .bind(id)
        .run();
      return errorResponse("Đề bài tập này đã hết hạn (sau 90 ngày).", 410);
    }

    return jsonResponse({
      id: row.id,
      title: row.title,
      teacher_name: row.teacher_name,
      grade: row.grade,
      difficulty: row.difficulty,
      description: row.description,
      starter_code: row.starter_code,
      hints: JSON.parse(row.hints_json),
      test_cases: JSON.parse(row.test_cases_json),
      created_at: row.created_at,
      expires_at: row.expires_at,
    });
  }

  // 5. POST /api/assignments/:id/submissions & GET /api/assignments/:id/submissions?key=...
  const submissionsMatch = path.match(
    /^\/api\/assignments\/([A-Za-z0-9_-]{4,32})\/submissions$/,
  );
  if (submissionsMatch) {
    const assignmentId = submissionsMatch[1];

    if (method === "POST") {
      const assignment = await env.DB.prepare(
        "SELECT id, expires_at FROM assignments WHERE id = ?1",
      )
        .bind(assignmentId)
        .first<{ id: string; expires_at: number }>();

      if (!assignment) {
        return errorResponse("Không tìm thấy đề bài tập này.", 404);
      }
      if (assignment.expires_at < nowSeconds()) {
        return errorResponse("Đề bài tập này đã hết hạn nộp bài.", 410);
      }

      const body = await readJsonBody(request);
      if (!body.ok) return body.response;

      const studentName =
        typeof body.data.student_name === "string"
          ? body.data.student_name.trim()
          : "";
      const className =
        typeof body.data.class_name === "string"
          ? body.data.class_name.trim()
          : "";
      const code = typeof body.data.code === "string" ? body.data.code : "";
      const passedCount = Number(body.data.passed_count ?? 0);
      const totalCount = Number(body.data.total_count ?? 0);
      const score = Number(body.data.score ?? 0);

      if (!studentName) {
        return errorResponse("Vui lòng nhập Họ và tên học sinh trước khi nộp.", 400);
      }
      if (utf8Bytes(code) > MAX_PAYLOAD_BYTES) {
        return errorResponse("Mã bài làm vượt quá giới hạn 50 KB.", 413);
      }

      const subId = generateNanoId(10);
      const submittedAt = nowSeconds();

      await env.DB.prepare(
        `INSERT INTO submissions
         (id, assignment_id, student_name, class_name, passed_count, total_count, score, code, submitted_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
      )
        .bind(
          subId,
          assignmentId,
          studentName.slice(0, 100),
          className.slice(0, 50),
          Math.max(0, Math.floor(passedCount)),
          Math.max(0, Math.floor(totalCount)),
          Number.isFinite(score) ? Math.max(0, Math.min(10, score)) : 0,
          code,
          submittedAt,
        )
        .run();

      return jsonResponse(
        {
          id: subId,
          assignment_id: assignmentId,
          student_name: studentName,
          class_name: className,
          passed_count: passedCount,
          total_count: totalCount,
          score,
          submitted_at: submittedAt,
        },
        201,
      );
    }

    if (method === "GET") {
      const key = url.searchParams.get("key") ?? "";
      const assignment = await env.DB.prepare(
        `SELECT id, teacher_key, title, teacher_name, grade, difficulty, created_at, expires_at
         FROM assignments WHERE id = ?1`,
      )
        .bind(assignmentId)
        .first<
          Pick<
            AssignmentRow,
            | "id"
            | "teacher_key"
            | "title"
            | "teacher_name"
            | "grade"
            | "difficulty"
            | "created_at"
            | "expires_at"
          >
        >();

      if (!assignment) {
        return errorResponse("Không tìm thấy đề bài tập này.", 404);
      }
      if (!key || key !== assignment.teacher_key) {
        return errorResponse(
          "Mã xác thực giáo viên (teacher_key) không hợp lệ.",
          403,
        );
      }
      if (assignment.expires_at < nowSeconds()) {
        return errorResponse("Đề bài tập này đã hết hạn.", 410);
      }

      const { results } = await env.DB.prepare(
        `SELECT id, assignment_id, student_name, class_name, passed_count, total_count, score, code, submitted_at
         FROM submissions
         WHERE assignment_id = ?1
         ORDER BY submitted_at DESC`,
      )
        .bind(assignmentId)
        .all<SubmissionRow>();

      return jsonResponse({
        assignment: {
          id: assignment.id,
          title: assignment.title,
          teacher_name: assignment.teacher_name,
          grade: assignment.grade,
          difficulty: assignment.difficulty,
          created_at: assignment.created_at,
          expires_at: assignment.expires_at,
        },
        submissions: results,
      });
    }
  }

  // 6. GET /api/gallery?category=&q=&sort=newest|popular&page=1
  if (method === "GET" && path === "/api/gallery") {
    const category = (url.searchParams.get("category") ?? "").trim();
    const q = (url.searchParams.get("q") ?? "").trim();
    const sort = url.searchParams.get("sort") === "popular" ? "popular" : "newest";
    const pageRaw = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
    const offset = (page - 1) * GALLERY_PAGE_SIZE;

    const conditions: string[] = [];
    const bindings: unknown[] = [];
    let paramIdx = 1;

    if (category && GALLERY_CATEGORIES.has(category)) {
      conditions.push(`category = ?${paramIdx}`);
      bindings.push(category);
      paramIdx += 1;
    }
    if (q) {
      conditions.push(`(title LIKE ?${paramIdx} OR author_name LIKE ?${paramIdx})`);
      bindings.push(`%${q}%`);
      paramIdx += 1;
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderClause =
      sort === "popular"
        ? "ORDER BY likes DESC, created_at DESC"
        : "ORDER BY created_at DESC";

    const countRow = await env.DB.prepare(
      `SELECT COUNT(*) as total FROM gallery_items ${whereClause}`,
    )
      .bind(...bindings)
      .first<{ total: number }>();

    const total = Number(countRow?.total ?? 0);

    const { results } = await env.DB.prepare(
      `SELECT id, title, author_name, category, description, code, thumbnail_data, likes, remixes, created_at
       FROM gallery_items
       ${whereClause}
       ${orderClause}
       LIMIT ?${paramIdx} OFFSET ?${paramIdx + 1}`,
    )
      .bind(...bindings, GALLERY_PAGE_SIZE, offset)
      .all<GalleryItemRow>();

    return jsonResponse({
      items: results,
      page,
      page_size: GALLERY_PAGE_SIZE,
      total,
      has_more: offset + results.length < total,
    });
  }

  // 7. POST /api/gallery
  if (method === "POST" && path === "/api/gallery") {
    const body = await readJsonBody(request, MAX_GALLERY_BODY_BYTES);
    if (!body.ok) return body.response;

    const title =
      typeof body.data.title === "string" ? body.data.title.trim() : "";
    const authorName =
      typeof body.data.author_name === "string"
        ? body.data.author_name.trim()
        : "";
    const category =
      typeof body.data.category === "string" ? body.data.category.trim() : "";
    const description =
      typeof body.data.description === "string"
        ? body.data.description.trim()
        : "";
    const code = typeof body.data.code === "string" ? body.data.code : "";
    const thumbnailData =
      typeof body.data.thumbnail_data === "string"
        ? body.data.thumbnail_data.trim()
        : "";

    if (!title) {
      return errorResponse("Vui lòng nhập tiêu đề tác phẩm.", 400);
    }
    if (title.length > 80) {
      return errorResponse("Tiêu đề không được vượt quá 80 ký tự.", 400);
    }
    if (!authorName) {
      return errorResponse("Vui lòng nhập tên tác giả.", 400);
    }
    if (authorName.length > 50) {
      return errorResponse("Tên tác giả không được vượt quá 50 ký tự.", 400);
    }
    if (!GALLERY_CATEGORIES.has(category)) {
      return errorResponse("Danh mục tác phẩm không hợp lệ.", 400);
    }
    if (description.length > 240) {
      return errorResponse("Mô tả không được vượt quá 240 ký tự.", 400);
    }
    if (!code.trim()) {
      return errorResponse("Mã nguồn tác phẩm không được để trống.", 400);
    }
    if (utf8Bytes(code) > MAX_PAYLOAD_BYTES) {
      return errorResponse("Mã nguồn vượt quá giới hạn 50 KB.", 413);
    }
    if (thumbnailData) {
      if (utf8Bytes(thumbnailData) > MAX_GALLERY_THUMBNAIL_BYTES) {
        return errorResponse("Ảnh preview vượt quá giới hạn 150 KB.", 413);
      }
      if (
        !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(thumbnailData)
      ) {
        return errorResponse("Định dạng ảnh preview không hợp lệ.", 400);
      }
    }

    const id = generateNanoId(10);
    const createdAt = nowSeconds();

    await env.DB.prepare(
      `INSERT INTO gallery_items
       (id, title, author_name, category, description, code, thumbnail_data, likes, remixes, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 0, 0, ?8)`,
    )
      .bind(
        id,
        title,
        authorName,
        category,
        description,
        code,
        thumbnailData,
        createdAt,
      )
      .run();

    return jsonResponse({ id, url: `/cong-dong/${id}` }, 201);
  }

  // 8. GET /api/gallery/:id
  const galleryItemMatch = path.match(/^\/api\/gallery\/([A-Za-z0-9_-]{4,32})$/);
  if (method === "GET" && galleryItemMatch) {
    const id = galleryItemMatch[1];
    const row = await env.DB.prepare(
      `SELECT id, title, author_name, category, description, code, thumbnail_data, likes, remixes, created_at
       FROM gallery_items WHERE id = ?1`,
    )
      .bind(id)
      .first<GalleryItemRow>();
    if (!row) {
      return errorResponse("Không tìm thấy tác phẩm này trong Cộng đồng.", 404);
    }
    return jsonResponse(row);
  }

  // 9. POST /api/gallery/:id/like
  const galleryLikeMatch = path.match(
    /^\/api\/gallery\/([A-Za-z0-9_-]{4,32})\/like$/,
  );
  if (method === "POST" && galleryLikeMatch) {
    const id = galleryLikeMatch[1];
    let action: "like" | "unlike" = "like";
    const rawBody = await request.text();
    if (rawBody.trim().length > 0) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        return errorResponse("Dữ liệu JSON không hợp lệ.", 400);
      }
      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed) &&
        "action" in parsed
      ) {
        const rawAction = (parsed as { action?: unknown }).action;
        if (rawAction === "like" || rawAction === "unlike") {
          action = rawAction;
        } else {
          return errorResponse(
            'Trường "action" chỉ chấp nhận "like" hoặc "unlike".',
            400,
          );
        }
      }
    }

    const sql =
      action === "unlike"
        ? `UPDATE gallery_items
           SET likes = MAX(0, likes - 1)
           WHERE id = ?1
           RETURNING id, likes`
        : `UPDATE gallery_items
           SET likes = likes + 1
           WHERE id = ?1
           RETURNING id, likes`;

    const row = await env.DB.prepare(sql)
      .bind(id)
      .first<{ id: string; likes: number }>();
    if (!row) {
      return errorResponse("Không tìm thấy tác phẩm để cập nhật lượt thích.", 404);
    }
    return jsonResponse({ id: row.id, likes: Number(row.likes) });
  }

  // 10. POST /api/gallery/:id/remix
  const galleryRemixMatch = path.match(
    /^\/api\/gallery\/([A-Za-z0-9_-]{4,32})\/remix$/,
  );
  if (method === "POST" && galleryRemixMatch) {
    const id = galleryRemixMatch[1];
    const row = await env.DB.prepare(
      `UPDATE gallery_items
       SET remixes = remixes + 1
       WHERE id = ?1
       RETURNING remixes, code, title`,
    )
      .bind(id)
      .first<{ remixes: number; code: string; title: string }>();
    if (!row) {
      return errorResponse("Không tìm thấy tác phẩm để Remix.", 404);
    }
    return jsonResponse({
      remixes: Number(row.remixes),
      code: row.code,
      title: row.title,
    });
  }

  return errorResponse("Đường dẫn API không tồn tại.", 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, url);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Lỗi máy chủ nội bộ.";
        return errorResponse(`Lỗi xử lý API: ${msg}`, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(_event: unknown, env: Env): Promise<void> {
    const now = nowSeconds();
    await env.DB.prepare("DELETE FROM snippets WHERE expires_at < ?1")
      .bind(now)
      .run();
    await env.DB.prepare("DELETE FROM assignments WHERE expires_at < ?1")
      .bind(now)
      .run();
    await env.DB.prepare(
      "DELETE FROM submissions WHERE assignment_id NOT IN (SELECT id FROM assignments)",
    ).run();
  },
};
