import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  HelpCircle,
  Play,
  Send,
  XCircle,
} from "lucide-react";
import { BambooEditor } from "../editor/BambooEditor";
import { BambooWorkerClient } from "../worker/bambooClient";
import {
  fetchAssignment,
  submitAssignment,
  type PublicAssignment,
} from "../api/cloudApi";
import type { SyntaxDiagnostic } from "../types/bamboo";

interface StudentAssignmentPageProps {
  assignmentId: string;
}

interface GradeOutcome {
  index: number;
  passed: boolean;
  hidden: boolean;
  expected: string;
  actual: string;
  errorMsg: string | null;
}

export function StudentAssignmentPage({
  assignmentId,
}: StudentAssignmentPageProps) {
  const [assignment, setAssignment] = useState<PublicAssignment | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [code, setCode] = useState<string>("");
  const [studentName, setStudentName] = useState<string>("");
  const [className, setClassName] = useState<string>("");
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [diagnostics, setDiagnostics] = useState<SyntaxDiagnostic[]>([]);

  const [grading, setGrading] = useState(false);
  const [outcomes, setOutcomes] = useState<GradeOutcome[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const clientRef = useRef<BambooWorkerClient | null>(null);

  useEffect(() => {
    const client = new BambooWorkerClient();
    clientRef.current = client;
    return () => {
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    fetchAssignment(assignmentId)
      .then((data) => {
        if (cancelled) return;
        setAssignment(data);
        setCode(data.starter_code || "");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : "Không thể tải đề bài tập.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [assignmentId]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (!clientRef.current) return;
      try {
        const res = await clientRef.current.checkSyntax(code);
        setDiagnostics(res.diagnostics);
      } catch {
        // Bỏ qua
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [code]);

  const handleGrade = async () => {
    if (!clientRef.current || !assignment) return;
    setGrading(true);
    setSubmitSuccess(null);
    setSubmitError(null);
    const results: GradeOutcome[] = [];

    try {
      for (let i = 0; i < assignment.test_cases.length; i++) {
        const tc = assignment.test_cases[i];
        const res = await clientRef.current.run(code, tc.inputs, 100_000);
        if (!res.ok || res.error) {
          results.push({
            index: i + 1,
            passed: false,
            hidden: Boolean(tc.hidden),
            expected: tc.expected_stdout.join("\n"),
            actual: res.stdout.join("\n"),
            errorMsg: res.error
              ? `${res.error.loai_loi} (dòng ${res.error.dong}): ${res.error.thong_bao}`
              : "Lỗi thực thi",
          });
          continue;
        }
        const expNorm = tc.expected_stdout.map((l) => l.trimEnd());
        const actNorm = res.stdout.map((l) => l.trimEnd());
        const passed =
          expNorm.length === actNorm.length &&
          expNorm.every((line, idx) => line === actNorm[idx]);

        results.push({
          index: i + 1,
          passed,
          hidden: Boolean(tc.hidden),
          expected: expNorm.join("\n"),
          actual: actNorm.join("\n"),
          errorMsg: null,
        });
      }
      setOutcomes(results);
    } finally {
      setGrading(false);
    }
  };

  const handleSubmitResult = async () => {
    if (!assignment || !outcomes) return;
    if (!studentName.trim()) {
      setSubmitError("Vui lòng nhập Họ và tên học sinh trước khi nộp bài.");
      return;
    }

    const passedCount = outcomes.filter((o) => o.passed).length;
    const totalCount = outcomes.length;
    const score =
      totalCount > 0 ? Math.round((passedCount / totalCount) * 100) / 10 : 0;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitAssignment(assignment.id, {
        student_name: studentName.trim(),
        class_name: className.trim(),
        passed_count: passedCount,
        total_count: totalCount,
        score,
        code,
      });
      setSubmitSuccess(
        `Đã nộp bài thành công! Kết quả: ${passedCount}/${totalCount} test (${score} điểm).`,
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Không thể nộp kết quả.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-900">
          {loadError}
        </div>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-xs text-slate-500">
        Đang tải đề bài tập...
      </div>
    );
  }

  return (
    <div className="grid flex-1 min-w-0 max-w-full grid-cols-1 lg:grid-cols-12 lg:overflow-hidden">
      {/* Cột trái: Đề bài + thông tin học sinh + kết quả chấm */}
      <div className="flex min-w-0 flex-col border-b lg:border-b-0 lg:border-r border-emerald-200 bg-white lg:col-span-5 lg:overflow-y-auto p-4 space-y-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
              {assignment.grade}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
              {assignment.difficulty}
            </span>
            <span className="text-slate-500">
              Giáo viên: <strong>{assignment.teacher_name}</strong>
            </span>
          </div>
          <h2 className="mt-2 text-lg font-bold text-slate-900">
            {assignment.title}
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {assignment.description}
          </p>
        </div>

        {/* Thông tin học sinh */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emerald-900">
              Họ và tên học sinh *
            </label>
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Minh An"
              className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emerald-900">
              Lớp
            </label>
            <input
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Ví dụ: 7A1"
              className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Gợi ý */}
        {assignment.hints.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <HelpCircle className="h-4 w-4 text-amber-600" />
                Gợi ý ({revealedHints}/{assignment.hints.length})
              </span>
              {revealedHints < assignment.hints.length && (
                <button
                  type="button"
                  onClick={() => setRevealedHints((n) => n + 1)}
                  className="rounded-lg bg-amber-200/80 px-2.5 py-1 text-[11px] font-semibold text-amber-950 cursor-pointer"
                >
                  Xem gợi ý
                </button>
              )}
            </div>
            {assignment.hints.slice(0, revealedHints).map((hint, idx) => (
              <p
                key={idx}
                className="text-xs text-amber-950 bg-white/80 rounded-lg p-2 border border-amber-100"
              >
                {idx + 1}. {hint}
              </p>
            ))}
          </div>
        )}

        {/* Kết quả chấm + nút nộp bài */}
        {outcomes && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Kết quả chấm ({outcomes.filter((o) => o.passed).length}/
                {outcomes.length} đạt)
              </h3>
              <button
                type="button"
                onClick={handleSubmitResult}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Đang nộp..." : "Nộp kết quả cho giáo viên"}
              </button>
            </div>

            {submitSuccess && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                {submitSuccess}
              </div>
            )}
            {submitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                {submitError}
              </div>
            )}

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
                  <p className="mt-1 font-mono text-[11px] text-rose-700">
                    {o.errorMsg}
                  </p>
                )}
                {!o.passed && !o.hidden && !o.errorMsg && (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="rounded bg-white/80 p-2 border border-rose-200">
                      <div className="font-sans font-semibold text-slate-500 mb-1">
                        Mong đợi:
                      </div>
                      <pre className="whitespace-pre-wrap">{o.expected}</pre>
                    </div>
                    <div className="rounded bg-white/80 p-2 border border-rose-200">
                      <div className="font-sans font-semibold text-slate-500 mb-1">
                        Thực tế:
                      </div>
                      <pre className="whitespace-pre-wrap">{o.actual}</pre>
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

      {/* Cột phải: Trình soạn thảo */}
      <div className="flex min-w-0 flex-col lg:col-span-7 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
          <span className="text-xs font-semibold text-slate-700">
            Bài làm của bạn (.bs)
          </span>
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

        <div className="h-[340px] lg:h-auto lg:flex-1 min-w-0 overflow-hidden">
          <BambooEditor
            value={code}
            onChange={setCode}
            diagnostics={diagnostics}
          />
        </div>
      </div>
    </div>
  );
}
