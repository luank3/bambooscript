-- Bamboo Script v1.5b: Cloudflare D1 Schema
-- Lưu trữ Snippets (hết hạn sau 90 ngày), Đề bài Giáo viên và Bài nộp Học sinh

CREATE TABLE IF NOT EXISTS snippets (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    code TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_snippets_expires_at
    ON snippets (expires_at);

CREATE TABLE IF NOT EXISTS assignments (
    id TEXT PRIMARY KEY,
    teacher_key TEXT NOT NULL,
    title TEXT NOT NULL,
    teacher_name TEXT NOT NULL,
    grade TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    description TEXT NOT NULL,
    starter_code TEXT NOT NULL,
    hints_json TEXT NOT NULL,
    test_cases_json TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_assignments_expires_at
    ON assignments (expires_at);

CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    assignment_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    class_name TEXT NOT NULL,
    passed_count INTEGER NOT NULL,
    total_count INTEGER NOT NULL,
    score REAL NOT NULL,
    code TEXT NOT NULL,
    submitted_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment_submitted
    ON submissions (assignment_id, submitted_at DESC);
