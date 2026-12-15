import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { BambooEditor } from "../editor/BambooEditor";
import { BambooWorkerClient } from "../worker/bambooClient";
import type { DrawCommand, SyntaxDiagnostic } from "../types/bamboo";

interface ExerciseTestCase {
  inputs: string[];
  expected_stdout: string[];
  expected_draw?: {
    color: string;
    exact_lines: number;
  };
  ẩn: boolean;
}

interface ExerciseItem {
  id: string;
  tiêu_đề: string;
  cấp_học: "Tiểu học" | "THCS" | "THPT";
  độ_khó: "Dễ" | "Trung bình" | "Khó";
  mô_tả: string;
  mã_khởi_đầu: string;
  gợi_ý: string[];
  test_cases: ExerciseTestCase[];
}

interface TestCaseOutcome {
  index: number;
  passed: boolean;
  hidden: boolean;
  expected: string;
  actual: string;
  errorMsg: string | null;
}

const rawExercises = import.meta.glob("../../../content/exercises/*.json", {
  import: "default",
  eager: true,
}) as Record<string, ExerciseItem>;

const EXERCISES: ExerciseItem[] = Object.values(rawExercises).sort((a, b) =>
  a.id.localeCompare(b.id),
);

const COMPLETED_STORAGE_KEY = "bamboo_completed_exercises_v1";

function loadCompletedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(COMPLETED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function normalizeLines(lines: string[]): string[] {
  return lines.map((l) => l.trimEnd());
}

function checkDrawMatch(
  commands: DrawCommand[],
  spec: { color: string; exact_lines: number },
): boolean {
  const lineCount = commands.filter((c) => c.type === "line").length;
  const hasColor = commands.some(
    (c) => c.type === "color" && c.value.toLowerCase() === spec.color.toLowerCase(),
  );
  return lineCount === spec.exact_lines && hasColor;
}

interface ExercisesPageProps {
  initialSlug?: string | null;
  onExerciseChange?: (slug: string) => void;
}

export function ExercisesPage({
  initialSlug = null,
  onExerciseChange,
}: ExercisesPageProps) {
  const [levelFilter, setLevelFilter] = useState<string>("Tất cả");
  const [diffFilter, setDiffFilter] = useState<string>("Tất cả");
  const [selectedId, setSelectedId] = useState<string>(
    () =>
      (initialSlug && EXERCISES.find((e) => e.id === initialSlug)?.id) ??
      EXERCISES[0]?.id ??
      "",
  );
  const [codeByExercise, setCodeByExercise] = useState<Record<string, string>>({});
  const [completedIds, setCompletedIds] = useState<string[]>(loadCompletedIds);
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [diagnostics, setDiagnostics] = useState<SyntaxDiagnostic[]>([]);
  const [grading, setGrading] = useState<boolean>(false);
  const [outcomes, setOutcomes] = useState<TestCaseOutcome[] | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  useEffect(() => {
    if (initialSlug && EXERCISES.some((e) => e.id === initialSlug)) {
      setSelectedId(initialSlug);
      setOutcomes(null);
      setRevealedHints(0);
    } else if (!initialSlug && EXERCISES[0]) {
      setSelectedId(EXERCISES[0].id);
    }
  }, [initialSlug]);

  const clientRef = useRef<BambooWorkerClient | null>(null);

  useEffect(() => {
    const client = new BambooWorkerClient();
    clientRef.current = client;
    return () => {
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  const filtered = useMemo(() => {
    return EXERCISES.filter((ex) => {
      if (levelFilter !== "Tất cả" && ex.cấp_học !== levelFilter) return false;
      if (diffFilter !== "Tất cả" && ex.độ_khó !== diffFilter) return false;
      return true;
    });
  }, [levelFilter, diffFilter]);

  const active =
    EXERCISES.find((e) => e.id === selectedId) ?? filtered[0] ?? EXERCISES[0];

  const currentCode = active
    ? codeByExercise[active.id] ?? active.mã_khởi_đầu
    : "";

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (!clientRef.current || !active) return;
      try {
        const res = await clientRef.current.checkSyntax(currentCode);
        setDiagnostics(res.diagnostics);
      } catch {
        // Bỏ qua lỗi tạm
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [currentCode, active]);

  useEffect(() => {
    if (active) {
      document.title = `${active.tiêu_đề} — Bài tập Bamboo Script`;
    }
  }, [active]);

  const handleSelectExercise = (id: string) => {
    setSelectedId(id);
    setOutcomes(null);
    setRevealedHints(0);
    setDrawerOpen(false);
    onExerciseChange?.(id);
  };

  const handleGrade = async () => {
    if (!clientRef.current || !active) return;
    setGrading(true);
    const results: TestCaseOutcome[] = [];

    try {
      for (let i = 0; i < active.test_cases.length; i++) {
        const tc = active.test_cases[i];
        const res = await clientRef.current.run(currentCode, tc.inputs, 100_000);

        if (!res.ok || res.error) {
          results.push({
            index: i + 1,
            passed: false,
            hidden: tc.ẩn,
            expected: tc.expected_stdout.join("\n"),
            actual: res.stdout.join("\n"),
            errorMsg: res.error
              ? `${res.error.loai_loi} (dòng ${res.error.dong}): ${res.error.thong_bao}`
              : "Lỗi thực thi",
          });
          continue;
        }

        let passed = false;
        let expectedStr = tc.expected_stdout.join("\n");
        let actualStr = normalizeLines(res.stdout).join("\n");

        if (tc.expected_draw) {
          passed = checkDrawMatch(res.draw_commands, tc.expected_draw);
          expectedStr = `Vẽ ${tc.expected_draw.exact_lines} nét màu ${tc.expected_draw.color}`;
          const actualLines = res.draw_commands.filter((c) => c.type === "line").length;
          actualStr = `Đã vẽ ${actualLines} nét`;
        } else {
          const expNorm = normalizeLines(tc.expected_stdout);
          const actNorm = normalizeLines(res.stdout);
          passed =
            expNorm.length === actNorm.length &&
            expNorm.every((line, idx) => line === actNorm[idx]);
        }

        results.push({
          index: i + 1,
          passed,
          hidden: tc.ẩn,
          expected: expectedStr,
          actual: actualStr,
          errorMsg: null,
        });
      }

      setOutcomes(results);
      if (results.length > 0 && results.every((r) => r.passed)) {
        if (!completedIds.includes(active.id)) {
          const next = [...completedIds, active.id];
          setCompletedIds(next);
          try {
            window.localStorage.setItem(
              COMPLETED_STORAGE_KEY,
              JSON.stringify(next),
            );
          } catch {
            // Bỏ qua
          }
        }
      }
    } finally {
      setGrading(false);
    }
  };

  return (
    <div className="grid flex-1 min-w-0 max-w-full grid-cols-1 lg:grid-cols-12 lg:overflow-hidden">
      {/* Thanh chọn bài tập trên mobile/tablet (< lg) */}
      <div className="border-b border-emerald-200 bg-white p-3 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <GraduationCap className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="truncate">
              Bài tập ({completedIds.length}/{EXERCISES.length}): {active?.tiêu_đề}
            </span>
          </span>
          {drawerOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </button>
      </div>

      {/* Danh sách 12 bài tập bên trái (đóng mở trên < lg, luôn hiện trên lg+) */}
      <aside
        className={`${
          drawerOpen ? "flex max-h-80" : "hidden"
        } lg:flex lg:max-h-none flex-col border-b lg:border-b-0 lg:border-r border-emerald-200 bg-white lg:col-span-4 xl:col-span-3 overflow-hidden min-w-0`}
      >
        <div className="border-b border-slate-200 p-3 space-y-2 bg-emerald-50/50">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
            <span>Kho Bài tập ({completedIds.length}/{EXERCISES.length} đã xong)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs text-slate-700"
            >
              <option value="Tất cả">Mọi cấp học</option>
              <option value="Tiểu học">Tiểu học</option>
              <option value="THCS">THCS</option>
              <option value="THPT">THPT</option>
            </select>
            <select
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value)}
              className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs text-slate-700"
            >
              <option value="Tất cả">Mọi độ khó</option>
              <option value="Dễ">Dễ</option>
              <option value="Trung bình">Trung bình</option>
              <option value="Khó">Khó</option>
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {filtered.map((ex) => {
            const done = completedIds.includes(ex.id);
            const isActive = ex.id === active?.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleSelectExercise(ex.id)}
                className={`w-full rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  isActive
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 truncate">
                    {ex.tiêu_đề}
                  </span>
                  {done && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                    {ex.cấp_học}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-medium ${
                      ex.độ_khó === "Dễ"
                        ? "bg-emerald-100 text-emerald-800"
                        : ex.độ_khó === "Trung bình"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {ex.độ_khó}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Khu vực làm bài & chấm tự động */}
      {active && (
        <div className="grid flex-1 min-w-0 grid-cols-1 lg:grid-cols-12 lg:col-span-8 xl:col-span-9 lg:overflow-hidden">
          {/* Đề bài + Gợi ý + Kết quả chấm */}
          <div className="flex min-w-0 flex-col border-b lg:border-b-0 lg:border-r border-slate-200 bg-white lg:col-span-5 lg:overflow-y-auto p-3 sm:p-4 space-y-4">
            <div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                  {active.cấp_học}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                  {active.độ_khó}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                {active.tiêu_đề}
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {active.mô_tả}
              </p>
            </div>

            {/* Gợi ý từng bước */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                  <HelpCircle className="h-4 w-4 text-amber-600" />
                  Gợi ý ({revealedHints}/{active.gợi_ý.length})
                </span>
                {revealedHints < active.gợi_ý.length && (
                  <button
                    type="button"
                    onClick={() => setRevealedHints((n) => n + 1)}
                    className="rounded-lg bg-amber-200/80 px-2.5 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-300 cursor-pointer"
                  >
                    Xem gợi ý tiếp theo
                  </button>
                )}
              </div>
              {active.gợi_ý.slice(0, revealedHints).map((hint, idx) => (
                <p key={idx} className="text-xs text-amber-950 bg-white/80 rounded-lg p-2 border border-amber-100">
                  {idx + 1}. {hint}
                </p>
              ))}
            </div>

            {/* Bảng kết quả chấm tự động */}
            {outcomes && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Kết quả chấm ({outcomes.filter((o) => o.passed).length}/
                  {outcomes.length} đạt)
                </h3>
                {outcomes.map((o) => (
                  <div
                    key={o.index}
                    className={`rounded-xl border p-3 text-xs ${
                      o.passed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-rose-200 bg-rose-50 text-rose-900"
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="flex items-center gap-1.5">
                        {o.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        )}
                        Test #{o.index} {o.hidden && "(Ẩn)"}
                      </span>
                      <span>{o.passed ? "Đạt" : "Chưa đạt"}</span>
                    </div>
                    {o.errorMsg && (
                      <p className="mt-1.5 font-mono text-[11px] text-rose-700">
                        {o.errorMsg}
                      </p>
                    )}
                    {!o.passed && !o.hidden && !o.errorMsg && (
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] overflow-x-auto">
                        <div className="min-w-0 rounded bg-white/80 p-2 border border-rose-200 overflow-x-auto">
                          <div className="font-sans font-semibold text-slate-500 mb-1">
                            Mong đợi:
                          </div>
                          <pre className="whitespace-pre-wrap break-words">{o.expected}</pre>
                        </div>
                        <div className="min-w-0 rounded bg-white/80 p-2 border border-rose-200 overflow-x-auto">
                          <div className="font-sans font-semibold text-slate-500 mb-1">
                            Thực tế:
                          </div>
                          <pre className="whitespace-pre-wrap break-words">{o.actual}</pre>
                        </div>
                      </div>
                    )}
                    {!o.passed && o.hidden && !o.errorMsg && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-rose-700">
                        <EyeOff className="h-3.5 w-3.5" />
                        Test ẩn không khớp đầu ra mong đợi.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Trình soạn thảo làm bài */}
          <div className="flex min-w-0 flex-col lg:col-span-7 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 sm:px-4 py-2">
              <span className="text-xs font-semibold text-slate-700">
                Bài làm của bạn (.bs)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCodeByExercise((prev) => ({
                      ...prev,
                      [active.id]: active.mã_khởi_đầu,
                    }));
                    setOutcomes(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại
                </button>
                <button
                  type="button"
                  onClick={handleGrade}
                  disabled={grading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {grading ? "Đang chấm..." : "Chấm bài"}
                </button>
              </div>
            </div>

            <div className="h-[300px] sm:h-[360px] lg:h-auto lg:flex-1 min-w-0 overflow-hidden">
              <BambooEditor
                value={currentCode}
                onChange={(next) =>
                  setCodeByExercise((prev) => ({ ...prev, [active.id]: next }))
                }
                diagnostics={diagnostics}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
