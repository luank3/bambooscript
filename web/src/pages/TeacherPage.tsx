import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  School,
  Trash2,
} from "lucide-react";
import {
  createAssignment,
  formatViDate,
  type AssignmentTestCase,
} from "../api/cloudApi";

interface SavedTeacherAssignment {
  id: string;
  title: string;
  teacher_key: string;
  student_url: string;
  teacher_url: string;
  expires_at: number;
}

const TEACHER_HISTORY_KEY = "bamboo_teacher_assignments_v1";

function loadHistory(): SavedTeacherAssignment[] {
  try {
    const raw = window.localStorage.getItem(TEACHER_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as SavedTeacherAssignment[]) : [];
  } catch {
    return [];
  }
}

interface DraftTestCase {
  inputsText: string;
  expectedText: string;
  hidden: boolean;
}

interface TeacherPageProps {
  onNavigateUrl: (path: string) => void;
}

export function TeacherPage({ onNavigateUrl }: TeacherPageProps) {
  const [title, setTitle] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [grade, setGrade] = useState("THCS");
  const [difficulty, setDifficulty] = useState("Trung bình");
  const [description, setDescription] = useState("");
  const [starterCode, setStarterCode] = useState(
    "n = số_nguyên(nhập())\n# Viết mã xử lý tại đây\n",
  );
  const [hints, setHints] = useState<string[]>([""]);
  const [testCases, setTestCases] = useState<DraftTestCase[]>([
    { inputsText: "5", expectedText: "10", hidden: false },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<SavedTeacherAssignment | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedTeacherAssignment[]>(loadHistory);

  const handleCopy = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Bỏ qua
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const normalizedCases: AssignmentTestCase[] = testCases.map((tc) => ({
        inputs: tc.inputsText.length === 0 ? [] : tc.inputsText.split(/\r?\n/),
        expected_stdout:
          tc.expectedText.length === 0 ? [] : tc.expectedText.split(/\r?\n/),
        hidden: tc.hidden,
      }));

      const res = await createAssignment({
        title,
        teacher_name: teacherName,
        grade,
        difficulty,
        description,
        starter_code: starterCode,
        hints: hints.map((h) => h.trim()).filter(Boolean),
        test_cases: normalizedCases,
      });

      const entry: SavedTeacherAssignment = {
        id: res.id,
        title,
        teacher_key: res.teacher_key,
        student_url: res.student_url,
        teacher_url: res.teacher_url,
        expires_at: res.expires_at,
      };
      setCreated(entry);

      const nextHistory = [entry, ...history].slice(0, 20);
      setHistory(nextHistory);
      try {
        window.localStorage.setItem(
          TEACHER_HISTORY_KEY,
          JSON.stringify(nextHistory),
        );
      } catch {
        // Bỏ qua
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể tạo đề bài tập.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="flex-1 min-w-0 max-w-full overflow-y-auto bg-emerald-50/30 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form tạo đề bài */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 space-y-5 rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6 shadow-xs"
        >
          <div className="flex items-center gap-3 border-b border-emerald-100 pb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <School className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Chế độ Giáo viên — Tạo đề bài chấm tự động
              </h2>
              <p className="text-xs text-slate-600">
                Tạo đề bài kèm test case công khai/ẩn và nhận link gửi học sinh làm bài ngay.
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          {created && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-4 space-y-3">
              <div className="text-sm font-bold text-emerald-900">
                Đã tạo liên kết bài tập thành công!
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-emerald-800 block mb-1">
                    1. Link gửi học sinh làm bài:
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={`${origin}${created.student_url}`}
                      className="flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`${origin}${created.student_url}`, "student")
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white cursor-pointer"
                    >
                      {copiedField === "student" ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedField === "student" ? "Đã chép" : "Chép"}
                    </button>
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-amber-900 block mb-1">
                    2. Link xem bảng điểm Giáo viên (giữ bí mật):
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={`${origin}${created.teacher_url}`}
                      className="flex-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`${origin}${created.teacher_url}`, "teacher")
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white cursor-pointer"
                    >
                      {copiedField === "teacher" ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedField === "teacher" ? "Đã chép" : "Chép"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateUrl(created.teacher_url)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-semibold text-amber-900 cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Mở
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tiêu đề bài tập *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Tính chu vi hình chữ nhật"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tên giáo viên *
              </label>
              <input
                required
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="Ví dụ: Thầy Minh / Cô Lan"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Cấp học
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Tiểu học">Tiểu học</option>
                <option value="THCS">THCS</option>
                <option value="THPT">THPT</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Độ khó
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Dễ">Dễ</option>
                <option value="Trung bình">Trung bình</option>
                <option value="Khó">Khó</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Mô tả đề bài *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả rõ yêu cầu đầu vào (nhập()) và định dạng đầu ra (hiện())..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Mã khởi đầu (.bs)
            </label>
            <textarea
              rows={3}
              value={starterCode}
              onChange={(e) => setStarterCode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Gợi ý */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Gợi ý từng bước (tùy chọn)
              </label>
              <button
                type="button"
                onClick={() => setHints((h) => [...h, ""])}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm gợi ý
              </button>
            </div>
            {hints.map((h, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  value={h}
                  onChange={(e) =>
                    setHints((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item)),
                    )
                  }
                  placeholder={`Gợi ý ${idx + 1}...`}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                />
                {hints.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setHints((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Test cases */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Danh sách Test case ({testCases.length}) *
              </label>
              <button
                type="button"
                onClick={() =>
                  setTestCases((prev) => [
                    ...prev,
                    { inputsText: "", expectedText: "", hidden: false },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm Test case
              </button>
            </div>

            {testCases.map((tc, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Test #{idx + 1}</span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tc.hidden}
                        onChange={(e) =>
                          setTestCases((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, hidden: e.target.checked }
                                : item,
                            ),
                          )
                        }
                        className="accent-emerald-600"
                      />
                      <span>Test ẩn</span>
                    </label>
                    {testCases.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setTestCases((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        className="text-rose-600 hover:underline cursor-pointer"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="text-[11px] text-slate-500 block mb-1">
                      Đầu vào `nhập()` (mỗi dòng 1 lần)
                    </span>
                    <textarea
                      rows={2}
                      value={tc.inputsText}
                      onChange={(e) =>
                        setTestCases((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, inputsText: e.target.value }
                              : item,
                          ),
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block mb-1">
                      Đầu ra `hiện()` mong đợi (mỗi dòng 1 lần)
                    </span>
                    <textarea
                      rows={2}
                      value={tc.expectedText}
                      onChange={(e) =>
                        setTestCases((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, expectedText: e.target.value }
                              : item,
                          ),
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Đang tạo đề bài..." : "Tạo liên kết bài tập"}
          </button>
        </form>

        {/* Lịch sử đề đã tạo trên trình duyệt này */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-800">
              Đề bài đã tạo gần đây
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 italic">
                Chưa có đề nào được tạo trên trình duyệt này.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2 text-xs"
                  >
                    <div className="font-bold text-slate-800 truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Hết hạn: {formatViDate(item.expires_at)}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNavigateUrl(item.student_url)}
                        className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                      >
                        Trang học sinh
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateUrl(item.teacher_url)}
                        className="rounded-lg bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        Xem bảng điểm
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
