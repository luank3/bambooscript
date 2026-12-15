import { useEffect, useMemo, useState } from "react";
import { Code, Download, RefreshCw, X } from "lucide-react";
import {
  fetchTeacherSubmissions,
  type SubmissionRecord,
  type TeacherSubmissionsResponse,
} from "../api/cloudApi";
import { highlightBambooCode } from "../editor/bambooHighlight";

interface TeacherDashboardPageProps {
  assignmentId: string;
  teacherKey: string;
}

export function TeacherDashboardPage({
  assignmentId,
  teacherKey,
}: TeacherDashboardPageProps) {
  const [data, setData] = useState<TeacherSubmissionsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewingSubmission, setViewingSubmission] =
    useState<SubmissionRecord | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchTeacherSubmissions(assignmentId, teacherKey);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể tải bảng điểm.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignmentId, teacherKey]);

  const stats = useMemo(() => {
    const subs = data?.submissions ?? [];
    const total = subs.length;
    const avg =
      total > 0
        ? (subs.reduce((acc, s) => acc + s.score, 0) / total).toFixed(2)
        : "0.00";
    const fullCount = subs.filter(
      (s) => s.total_count > 0 && s.passed_count === s.total_count,
    ).length;
    return { total, avg, fullCount };
  }, [data]);

  const handleExportCsv = () => {
    if (!data) return;
    const header = ["Họ và tên", "Lớp", "Số test đạt", "Tổng test", "Điểm", "Thời gian nộp"];
    const rows = data.submissions.map((s) => [
      `"${s.student_name.replace(/"/g, '""')}"`,
      `"${s.class_name.replace(/"/g, '""')}"`,
      String(s.passed_count),
      String(s.total_count),
      String(s.score),
      `"${new Date(s.submitted_at * 1000).toLocaleString("vi-VN")}"`,
    ]);
    const csv =
      "\uFEFF" +
      [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bang-diem-${data.assignment.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-xs text-slate-500">
        Đang tải bảng điểm giáo viên...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-900">
          {error}
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="flex-1 min-w-0 max-w-full overflow-y-auto bg-emerald-50/30 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Tiêu đề + nút thao tác */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <div>
            <div className="text-xs font-semibold text-emerald-700">
              Bảng điểm Giáo viên • {data.assignment.grade} • {data.assignment.difficulty}
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {data.assignment.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Làm mới
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất bảng điểm (.csv)
            </button>
          </div>
        </div>

        {/* Thẻ thống kê */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
            <div className="text-xs text-slate-500">Tổng số bài nộp</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {stats.total}
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
            <div className="text-xs text-slate-500">Điểm trung bình</div>
            <div className="mt-1 text-2xl font-bold text-emerald-700">
              {stats.avg} / 10
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
            <div className="text-xs text-slate-500">Số học sinh đạt 100%</div>
            <div className="mt-1 text-2xl font-bold text-sky-700">
              {stats.fullCount}
            </div>
          </div>
        </div>

        {/* Bảng danh sách bài nộp */}
        <div className="overflow-x-auto rounded-2xl border border-emerald-200 bg-white shadow-xs">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-emerald-200 bg-emerald-50 text-emerald-950">
                <th className="px-4 py-3 font-semibold">Họ và tên</th>
                <th className="px-4 py-3 font-semibold">Lớp</th>
                <th className="px-4 py-3 font-semibold">Test đạt</th>
                <th className="px-4 py-3 font-semibold">Điểm</th>
                <th className="px-4 py-3 font-semibold">Thời gian nộp</th>
                <th className="px-4 py-3 font-semibold text-right">Bài làm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.submissions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-xs text-slate-400 italic"
                  >
                    Chưa có học sinh nào nộp bài.
                  </td>
                </tr>
              ) : (
                data.submissions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {s.student_name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.class_name || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {s.passed_count} / {s.total_count}
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700">
                      {s.score}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(s.submitted_at * 1000).toLocaleString("vi-VN")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setViewingSubmission(s)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        <Code className="h-3.5 w-3.5" />
                        Xem mã
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal xem mã bài làm học sinh */}
      {viewingSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-emerald-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Bài làm của {viewingSubmission.student_name} (
                  {viewingSubmission.class_name || "—"})
                </h3>
                <p className="text-xs text-emerald-700">
                  Kết quả: {viewingSubmission.passed_count}/
                  {viewingSubmission.total_count} test — {viewingSubmission.score}{" "}
                  điểm
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingSubmission(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {highlightBambooCode(viewingSubmission.code)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
