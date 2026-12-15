import { lazy, Suspense, useEffect, useState } from "react";
import {
  BookOpen,
  Code,
  FolderCode,
  GraduationCap,
  School,
} from "lucide-react";
import { PlaygroundPage } from "./pages/PlaygroundPage";

const DocsPage = lazy(() =>
  import("./pages/DocsPage").then((m) => ({ default: m.DocsPage })),
);
const ExamplesPage = lazy(() =>
  import("./pages/ExamplesPage").then((m) => ({ default: m.ExamplesPage })),
);
const ExercisesPage = lazy(() =>
  import("./pages/ExercisesPage").then((m) => ({ default: m.ExercisesPage })),
);
const TeacherPage = lazy(() =>
  import("./pages/TeacherPage").then((m) => ({ default: m.TeacherPage })),
);
const StudentAssignmentPage = lazy(() =>
  import("./pages/StudentAssignmentPage").then((m) => ({
    default: m.StudentAssignmentPage,
  })),
);
const TeacherDashboardPage = lazy(() =>
  import("./pages/TeacherDashboardPage").then((m) => ({
    default: m.TeacherDashboardPage,
  })),
);

type NavTab = "playground" | "docs" | "examples" | "exercises" | "teacher";

type RouteState =
  | { kind: "tab"; tab: NavTab }
  | { kind: "snippet"; id: string }
  | { kind: "student_assignment"; id: string }
  | { kind: "teacher_dashboard"; id: string; key: string };

function parseLocation(): RouteState {
  if (typeof window === "undefined") {
    return { kind: "tab", tab: "playground" };
  }
  const path = window.location.pathname;

  const snippetMatch = path.match(/^\/s\/([A-Za-z0-9_-]+)\/?$/);
  if (snippetMatch) {
    return { kind: "snippet", id: snippetMatch[1] };
  }

  const studentMatch = path.match(/^\/bai-tap\/([A-Za-z0-9_-]+)\/?$/);
  if (studentMatch) {
    return { kind: "student_assignment", id: studentMatch[1] };
  }

  const teacherDashMatch = path.match(/^\/giao-vien\/([A-Za-z0-9_-]+)\/?$/);
  if (teacherDashMatch) {
    const params = new URLSearchParams(window.location.search);
    return {
      kind: "teacher_dashboard",
      id: teacherDashMatch[1],
      key: params.get("key") ?? "",
    };
  }

  if (path === "/giao-vien" || path === "/giao-vien/") {
    return { kind: "tab", tab: "teacher" };
  }

  return { kind: "tab", tab: "playground" };
}

function PageFallback() {
  return (
    <div className="flex flex-1 items-center justify-center p-8 text-xs font-medium text-emerald-700">
      Đang tải nội dung...
    </div>
  );
}

export function App() {
  const [route, setRoute] = useState<RouteState>(parseLocation);
  const [externalCode, setExternalCode] = useState<string | null>(null);

  useEffect(() => {
    const onPop = () => setRoute(parseLocation());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigateTab = (tab: NavTab) => {
    if (window.location.pathname !== "/") {
      window.history.pushState(null, "", tab === "teacher" ? "/giao-vien" : "/");
    } else if (tab === "teacher") {
      window.history.pushState(null, "", "/giao-vien");
    }
    setRoute({ kind: "tab", tab });
  };

  const navigateUrl = (url: string) => {
    window.history.pushState(null, "", url);
    setRoute(parseLocation());
  };

  const openInPlayground = (code: string) => {
    setExternalCode(code);
    if (window.location.pathname !== "/") {
      window.history.pushState(null, "", "/");
    }
    setRoute({ kind: "tab", tab: "playground" });
  };

  const activeTab: NavTab | null =
    route.kind === "tab"
      ? route.tab
      : route.kind === "snippet"
      ? "playground"
      : route.kind === "teacher_dashboard"
      ? "teacher"
      : null;

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: "playground", label: "Playground", icon: <Code className="h-4 w-4 shrink-0" /> },
    { id: "docs", label: "Tài liệu", icon: <BookOpen className="h-4 w-4 shrink-0" /> },
    { id: "examples", label: "Ví dụ", icon: <FolderCode className="h-4 w-4 shrink-0" /> },
    { id: "exercises", label: "Bài tập", icon: <GraduationCap className="h-4 w-4 shrink-0" /> },
    { id: "teacher", label: "Giáo viên", icon: <School className="h-4 w-4 shrink-0" /> },
  ];

  return (
    <div className="flex min-h-screen lg:h-screen w-full max-w-full flex-col overflow-x-hidden lg:overflow-hidden bg-emerald-50/40">
      {/* Thanh điều hướng chính */}
      <header className="flex w-full flex-col gap-2 border-b border-emerald-200 bg-gradient-to-r from-emerald-700 to-teal-700 px-3 py-2.5 text-white shadow-sm md:flex-row md:items-center md:justify-between md:px-5">
        <button
          type="button"
          onClick={() => navigateTab("playground")}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          <img
            src="/logo.png"
            alt="Bamboo Script Logo"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight leading-tight whitespace-nowrap">
              Bamboo Script
            </h1>
            <p className="hidden md:block text-[11px] text-emerald-100/90 whitespace-nowrap">
              Ngôn ngữ lập trình tiếng Việt
            </p>
          </div>
        </button>

        <nav className="grid w-full grid-cols-5 gap-1 md:flex md:w-auto md:items-center md:gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTab(item.id)}
              className={`inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 rounded-lg px-1 py-1.5 text-[10px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap md:px-3 ${
                activeTab === item.id
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-emerald-50 hover:bg-white/15"
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          ))}
        </nav>
      </header>

      {(route.kind === "snippet" ||
        (route.kind === "tab" && route.tab === "playground")) && (
        <PlaygroundPage
          externalCode={externalCode}
          onExternalCodeConsumed={() => setExternalCode(null)}
          snippetId={route.kind === "snippet" ? route.id : null}
        />
      )}

      {route.kind === "tab" && route.tab === "docs" && (
        <Suspense fallback={<PageFallback />}>
          <DocsPage onOpenInPlayground={openInPlayground} />
        </Suspense>
      )}
      {route.kind === "tab" && route.tab === "examples" && (
        <Suspense fallback={<PageFallback />}>
          <ExamplesPage onOpenInPlayground={openInPlayground} />
        </Suspense>
      )}
      {route.kind === "tab" && route.tab === "exercises" && (
        <Suspense fallback={<PageFallback />}>
          <ExercisesPage />
        </Suspense>
      )}
      {route.kind === "tab" && route.tab === "teacher" && (
        <Suspense fallback={<PageFallback />}>
          <TeacherPage onNavigateUrl={navigateUrl} />
        </Suspense>
      )}

      {route.kind === "student_assignment" && (
        <Suspense fallback={<PageFallback />}>
          <StudentAssignmentPage assignmentId={route.id} />
        </Suspense>
      )}
      {route.kind === "teacher_dashboard" && (
        <Suspense fallback={<PageFallback />}>
          <TeacherDashboardPage
            assignmentId={route.id}
            teacherKey={route.key}
          />
        </Suspense>
      )}

      {/* Footer bản quyền */}
      <footer className="border-t border-emerald-200/80 bg-white/90 px-3 py-1.5 text-center text-[11px] text-slate-600">
        © 2026 <span className="font-semibold text-emerald-800">luank3</span> • Bamboo Script (.bs) — Ngôn ngữ lập trình tiếng Việt
      </footer>
    </div>
  );
}

export default App;
