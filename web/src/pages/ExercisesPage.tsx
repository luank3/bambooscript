import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Play,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { BambooEditor } from "../editor/BambooEditor";
import { BambooWorkerClient } from "../worker/bambooClient";
import type { DrawCommand, SyntaxDiagnostic } from "../types/bamboo";

type GradeLabel = "Lớp 5" | "Lớp 6" | "Lớp 7" | "Lớp 8" | "Lớp 10";

interface GradePathMeta {
  slug: string;
  grade: GradeLabel;
  stage: string;
  title: string;
  description: string;
  badgeColor: string;
  accentBar: string;
}

const GRADE_PATHS: GradePathMeta[] = [
  {
    slug: "lop-5",
    grade: "Lớp 5",
    stage: "Tiểu học",
    title: "Khởi đầu & Đồ họa bút_vẽ",
    description:
      "Làm quen lệnh hiện/nhập, phép tính đơn giản, rẽ nhánh cơ bản, vòng lặp và vẽ hình học bằng bút_vẽ.",
    badgeColor: "bg-emerald-100 text-emerald-800",
    accentBar: "bg-emerald-500",
  },
  {
    slug: "lop-6",
    grade: "Lớp 6",
    stage: "THCS",
    title: "Thuật toán & Điều khiển",
    description:
      "Biến và kiểu dữ liệu, biểu thức, rẽ nhánh nhiều nhánh (hoặc_nếu), vòng lặp khi và bài toán thực tế.",
    badgeColor: "bg-teal-100 text-teal-800",
    accentBar: "bg-teal-500",
  },
  {
    slug: "lop-7",
    grade: "Lớp 7",
    stage: "THCS",
    title: "Danh sách, Tìm kiếm & Sắp xếp",
    description:
      "Duyệt và biến đổi danh sách, tìm kiếm tuần tự, lọc dữ liệu, sắp xếp chọn/nổi bọt và xử lý chuỗi.",
    badgeColor: "bg-sky-100 text-sky-800",
    accentBar: "bg-sky-500",
  },
  {
    slug: "lop-8",
    grade: "Lớp 8",
    stage: "THCS",
    title: "Hàm, Đệ quy & Thống kê",
    description:
      "Thiết kế hàm tái sử dụng, thuật toán số học (nguyên tố, Euclid), từ điển và thống kê với toán/biểu_đồ.",
    badgeColor: "bg-indigo-100 text-indigo-800",
    accentBar: "bg-indigo-500",
  },
  {
    slug: "lop-10",
    grade: "Lớp 10",
    stage: "THPT",
    title: "Python GDPT 2018, CTDL & OOP",
    description:
      "Chuỗi nâng cao, ma trận 2 chiều, tìm kiếm nhị phân, sàng nguyên tố, ngăn xếp, xử lý lỗi và lập trình OOP.",
    badgeColor: "bg-amber-100 text-amber-800",
    accentBar: "bg-amber-500",
  },
];

const GRADE_ORDER: Record<string, number> = {
  "Lớp 5": 1,
  "Lớp 6": 2,
  "Lớp 7": 3,
  "Lớp 8": 4,
  "Lớp 10": 5,
};

interface ExpectedDrawSpec {
  color: string;
  exact_lines?: number;
  min_lines?: number;
  min_circles?: number;
}

interface ExerciseTestCase {
  inputs: string[];
  expected_stdout: string[];
  expected_draw?: ExpectedDrawSpec;
  hidden?: boolean;
  ẩn?: boolean;
}

interface ExerciseItem {
  id: string;
  tiêu_đề: string;
  khối_lớp: GradeLabel;
  thứ_tự: number;
  chủ_đề: string;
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

const rawExercises = import.meta.glob("../../../content/exercises/*/*.json", {
  import: "default",
  eager: true,
}) as Record<string, ExerciseItem>;

const EXERCISES: ExerciseItem[] = Object.values(rawExercises).sort((a, b) => {
  const ga = GRADE_ORDER[a.khối_lớp] ?? 99;
  const gb = GRADE_ORDER[b.khối_lớp] ?? 99;
  if (ga !== gb) return ga - gb;
  return a.thứ_tự - b.thứ_tự;
});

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
  spec: ExpectedDrawSpec,
): { passed: boolean; expectedDesc: string; actualDesc: string } {
  const lineCount = commands.filter((c) => c.type === "line").length;
  const circleCount = commands.filter((c) => c.type === "circle").length;
  const hasColor = commands.some(
    (c) => c.type === "color" && c.value.toLowerCase() === spec.color.toLowerCase(),
  );

  const linesOk =
    (spec.exact_lines === undefined || lineCount === spec.exact_lines) &&
    (spec.min_lines === undefined || lineCount >= spec.min_lines);
  const circlesOk =
    spec.min_circles === undefined || circleCount >= spec.min_circles;

  const expectedParts: string[] = [];
  if (spec.exact_lines !== undefined) expectedParts.push(`${spec.exact_lines} nét thẳng`);
  if (spec.min_lines !== undefined) expectedParts.push(`>= ${spec.min_lines} nét thẳng`);
  if (spec.min_circles !== undefined) expectedParts.push(`>= ${spec.min_circles} hình tròn`);
  expectedParts.push(`màu ${spec.color}`);

  return {
    passed: linesOk && circlesOk && hasColor,
    expectedDesc: `Vẽ ${expectedParts.join(", ")}`,
    actualDesc: `Đã vẽ ${lineCount} nét thẳng, ${circleCount} hình tròn`,
  };
}

interface ExercisesPageProps {
  initialGradeSlug?: string | null;
  initialSlug?: string | null;
  onGradeChange?: (gradeSlug: string | null) => void;
  onExerciseChange?: (slug: string) => void;
}

export function ExercisesPage({
  initialGradeSlug = null,
  initialSlug = null,
  onGradeChange,
  onExerciseChange,
}: ExercisesPageProps) {
  const [selectedGradeSlug, setSelectedGradeSlug] = useState<string | null>(() => {
    if (initialSlug) {
      const found = EXERCISES.find((e) => e.id === initialSlug);
      if (found) {
        return GRADE_PATHS.find((g) => g.grade === found.khối_lớp)?.slug ?? null;
      }
    }
    return initialGradeSlug;
  });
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

  // Đồng bộ khi URL thay đổi từ ngoài (pushState / popstate)
  useEffect(() => {
    if (initialSlug) {
      const found = EXERCISES.find((e) => e.id === initialSlug);
      if (found) {
        const gMeta = GRADE_PATHS.find((g) => g.grade === found.khối_lớp);
        setSelectedGradeSlug(gMeta?.slug ?? null);
        setSelectedId(found.id);
        setOutcomes(null);
        setRevealedHints(0);
      }
      return;
    }
    if (initialGradeSlug) {
      const gMeta = GRADE_PATHS.find((g) => g.slug === initialGradeSlug);
      if (gMeta) {
        setSelectedGradeSlug(gMeta.slug);
        setDiffFilter("Tất cả");
        const firstInGrade = EXERCISES.find((e) => e.khối_lớp === gMeta.grade);
        if (firstInGrade) {
          setSelectedId(firstInGrade.id);
        }
        setOutcomes(null);
        setRevealedHints(0);
      }
      return;
    }
    setSelectedGradeSlug(null);
  }, [initialGradeSlug, initialSlug]);

  const clientRef = useRef<BambooWorkerClient | null>(null);

  useEffect(() => {
    const client = new BambooWorkerClient();
    clientRef.current = client;
    return () => {
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  const activeGradeMeta = useMemo(
    () => GRADE_PATHS.find((g) => g.slug === selectedGradeSlug) ?? null,
    [selectedGradeSlug],
  );

  const filtered = useMemo(() => {
    return EXERCISES.filter((ex) => {
      if (activeGradeMeta && ex.khối_lớp !== activeGradeMeta.grade) return false;
      if (diffFilter !== "Tất cả" && ex.độ_khó !== diffFilter) return false;
      return true;
    });
  }, [activeGradeMeta, diffFilter]);

  const active = useMemo(() => {
    if (!activeGradeMeta) return null;
    return (
      filtered.find((e) => e.id === selectedId) ??
      filtered[0] ??
      EXERCISES.find((e) => e.khối_lớp === activeGradeMeta.grade) ??
      null
    );
  }, [activeGradeMeta, filtered, selectedId]);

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
      document.title = `${active.tiêu_đề} (${active.khối_lớp}) — Bài tập Bamboo Script`;
    } else if (activeGradeMeta) {
      document.title = `${activeGradeMeta.grade}: ${activeGradeMeta.title} — Bamboo Script`;
    } else {
      document.title = "Lộ trình 60 Bài tập GDPT 2018 — Bamboo Script";
    }
  }, [active, activeGradeMeta]);

  const handleSelectGrade = (gradeSlug: string) => {
    const gMeta = GRADE_PATHS.find((g) => g.slug === gradeSlug);
    if (!gMeta) return;
    setSelectedGradeSlug(gradeSlug);
    setDiffFilter("Tất cả");
    const firstInGrade = EXERCISES.find((e) => e.khối_lớp === gMeta.grade);
    if (firstInGrade) {
      setSelectedId(firstInGrade.id);
    }
    setOutcomes(null);
    setRevealedHints(0);
    setDrawerOpen(false);
    onGradeChange?.(gradeSlug);
  };

  const handleBackToOverview = () => {
    setSelectedGradeSlug(null);
    setOutcomes(null);
    setRevealedHints(0);
    onGradeChange?.(null);
  };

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
        const isHidden = Boolean(tc.hidden ?? tc.ẩn);
        const res = await clientRef.current.run(currentCode, tc.inputs, 100_000);

        if (!res.ok || res.error) {
          results.push({
            index: i + 1,
            passed: false,
            hidden: isHidden,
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
          const drawCheck = checkDrawMatch(res.draw_commands, tc.expected_draw);
          passed = drawCheck.passed;
          expectedStr = drawCheck.expectedDesc;
          actualStr = drawCheck.actualDesc;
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
          hidden: isHidden,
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

  // Giao diện Tổng quan 5 Lộ trình theo Khối lớp (GDPT 2018)
  if (!activeGradeMeta) {
    const totalDone = completedIds.filter((id) =>
      EXERCISES.some((e) => e.id === id),
    ).length;

    return (
      <div className="flex-1 overflow-y-auto bg-emerald-50/30 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Lộ trình Tin học GDPT 2018
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  60 Bài tập Thực hành Chấm Tự động
                </h1>
                <p className="text-sm text-slate-600">
                  Chọn khối lớp phù hợp để luyện tập từ cơ bản đến nâng cao. Mỗi
                  lộ trình gồm 12 bài tập kèm gợi ý từng bước và chấm tự động tức
                  thì bằng WebAssembly.
                </p>
              </div>
              <div className="shrink-0 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-center sm:text-right">
                <div className="flex items-center justify-center sm:justify-end gap-1.5 text-xs font-semibold text-emerald-800">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Tiến độ toàn khóa
                </div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-900">
                  {totalDone} / {EXERCISES.length}
                </div>
                <div className="text-[11px] text-emerald-700">bài đã hoàn thành</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {GRADE_PATHS.map((g) => {
              const gradeExercises = EXERCISES.filter(
                (e) => e.khối_lớp === g.grade,
              );
              const doneInGrade = gradeExercises.filter((e) =>
                completedIds.includes(e.id),
              ).length;
              const pct =
                gradeExercises.length > 0
                  ? Math.round((doneInGrade / gradeExercises.length) * 100)
                  : 0;

              return (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => handleSelectGrade(g.slug)}
                  className="group flex flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${g.badgeColor}`}
                      >
                        {g.grade} • {g.stage}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {gradeExercises.length} bài
                      </span>
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 group-hover:text-emerald-700">
                        {g.title}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {g.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600">
                        {doneInGrade} / {gradeExercises.length} bài đã xong
                      </span>
                      <span className="text-emerald-700">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${g.accentBar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-end gap-1 pt-1 text-xs font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                      Bắt đầu luyện tập
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const gradeExercisesAll = EXERCISES.filter(
    (e) => e.khối_lớp === activeGradeMeta.grade,
  );
  const doneInActiveGrade = gradeExercisesAll.filter((e) =>
    completedIds.includes(e.id),
  ).length;

  return (
    <div className="grid flex-1 min-w-0 max-w-full grid-cols-1 lg:grid-cols-12 lg:overflow-hidden">
      {/* Thanh chọn bài tập trên mobile/tablet (< lg) */}
      <div className="border-b border-emerald-200 bg-white p-3 space-y-2 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackToOverview}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            5 Lộ trình
          </button>
          <span className="text-xs font-semibold text-emerald-800">
            {activeGradeMeta.grade}: {doneInActiveGrade}/{gradeExercisesAll.length} xong
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <GraduationCap className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="truncate">
              Bài {active?.thứ_tự ?? 1}: {active?.tiêu_đề}
            </span>
          </span>
          {drawerOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </button>
      </div>

      {/* Danh sách 12 bài tập trong khối lớp đang chọn */}
      <aside
        className={`${
          drawerOpen ? "flex max-h-96" : "hidden"
        } lg:flex lg:max-h-none flex-col border-b lg:border-b-0 lg:border-r border-emerald-200 bg-white lg:col-span-4 xl:col-span-3 overflow-hidden min-w-0`}
      >
        <div className="border-b border-slate-200 p-3 space-y-2.5 bg-emerald-50/50">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBackToOverview}
              className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
            >
              <ArrowLeft className="h-3 w-3" />
              5 Lộ trình
            </button>
            <span className="text-xs font-bold text-emerald-900">
              {activeGradeMeta.grade} ({doneInActiveGrade}/{gradeExercisesAll.length} xong)
            </span>
          </div>

          {/* Chuyển nhanh giữa 5 khối lớp */}
          <div className="flex flex-wrap gap-1">
            {GRADE_PATHS.map((g) => (
              <button
                key={g.slug}
                type="button"
                onClick={() => handleSelectGrade(g.slug)}
                className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  g.slug === activeGradeMeta.slug
                    ? "bg-emerald-600 text-white"
                    : "bg-white border border-emerald-200 text-slate-700 hover:bg-emerald-50"
                }`}
              >
                {g.grade}
              </button>
            ))}
          </div>

          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value)}
            className="w-full rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            <option value="Tất cả">Mọi độ khó</option>
            <option value="Dễ">Dễ</option>
            <option value="Trung bình">Trung bình</option>
            <option value="Khó">Khó</option>
          </select>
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
                    {ex.thứ_tự}. {ex.tiêu_đề}
                  </span>
                  {done && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600 truncate">
                    {ex.chủ_đề}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-medium shrink-0 ${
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
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                  {active.khối_lớp} • Bài {active.thứ_tự}/12
                </span>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 font-semibold text-sky-800">
                  {active.chủ_đề}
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
                <p
                  key={idx}
                  className="text-xs text-amber-950 bg-white/80 rounded-lg p-2 border border-amber-100"
                >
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
                          <pre className="whitespace-pre-wrap break-words">
                            {o.expected}
                          </pre>
                        </div>
                        <div className="min-w-0 rounded bg-white/80 p-2 border border-rose-200 overflow-x-auto">
                          <div className="font-sans font-semibold text-slate-500 mb-1">
                            Thực tế:
                          </div>
                          <pre className="whitespace-pre-wrap break-words">
                            {o.actual}
                          </pre>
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
