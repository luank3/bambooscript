import { lazy, Suspense, useEffect, useState, type MouseEvent } from "react";
import {
  BookOpen,
  Code,
  FolderCode,
  GraduationCap,
  Home,
  School,
  Users,
} from "lucide-react";
import { PlaygroundPage } from "./pages/PlaygroundPage";
import { EXAMPLES } from "./examples/examplesData";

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
const GalleryPage = lazy(() =>
  import("./pages/GalleryPage").then((m) => ({ default: m.GalleryPage })),
);

type NavTab =
  | "playground"
  | "docs"
  | "examples"
  | "exercises"
  | "gallery"
  | "teacher";

type RouteState =
  | { kind: "playground" }
  | { kind: "snippet"; id: string }
  | { kind: "example"; slug: string; code: string; label: string }
  | { kind: "docs"; slug: string | null }
  | { kind: "examples" }
  | { kind: "exercises"; gradeSlug: string | null; slug: string | null }
  | { kind: "gallery"; itemId: string | null }
  | { kind: "student_assignment"; id: string }
  | { kind: "teacher" }
  | { kind: "teacher_dashboard"; id: string; key: string }
  | { kind: "not_found"; path: string };

function parseLocation(): RouteState {
  if (typeof window === "undefined") {
    return { kind: "playground" };
  }
  const path = window.location.pathname;

  if (path === "/" || path === "/playground" || path === "/playground/") {
    return { kind: "playground" };
  }

  const snippetMatch = path.match(/^\/s\/([A-Za-z0-9_-]+)\/?$/);
  if (snippetMatch) {
    return { kind: "snippet", id: snippetMatch[1] };
  }

  if (path === "/tai-lieu" || path === "/tai-lieu/") {
    return { kind: "docs", slug: null };
  }
  const docsMatch = path.match(/^\/tai-lieu\/([A-Za-z0-9_-]+)\/?$/);
  if (docsMatch) {
    return { kind: "docs", slug: docsMatch[1] };
  }

  if (path === "/vi-du" || path === "/vi-du/") {
    return { kind: "examples" };
  }
  const exampleMatch = path.match(/^\/vi-du\/([A-Za-z0-9_-]+)\/?$/);
  if (exampleMatch) {
    const slug = exampleMatch[1];
    const found = EXAMPLES.find((ex) => ex.id === slug);
    if (found) {
      return { kind: "example", slug, code: found.code, label: found.label };
    }
    return { kind: "not_found", path };
  }

  if (path === "/bai-tap" || path === "/bai-tap/") {
    return { kind: "exercises", gradeSlug: null, slug: null };
  }
  // Khớp /bai-tap/lop-5..lop-10 và /bai-tap/de/:slug trước /bai-tap/:id để không xung đột với D1
  const exerciseGradeMatch = path.match(/^\/bai-tap\/(lop-(?:5|6|7|8|10))\/?$/);
  if (exerciseGradeMatch) {
    return { kind: "exercises", gradeSlug: exerciseGradeMatch[1], slug: null };
  }
  const exerciseSlugMatch = path.match(/^\/bai-tap\/de\/([A-Za-z0-9_-]+)\/?$/);
  if (exerciseSlugMatch) {
    return { kind: "exercises", gradeSlug: null, slug: exerciseSlugMatch[1] };
  }
  const studentMatch = path.match(/^\/bai-tap\/([A-Za-z0-9_-]+)\/?$/);
  if (studentMatch) {
    return { kind: "student_assignment", id: studentMatch[1] };
  }

  if (path === "/cong-dong" || path === "/cong-dong/") {
    return { kind: "gallery", itemId: null };
  }
  const galleryMatch = path.match(/^\/cong-dong\/([A-Za-z0-9_-]+)\/?$/);
  if (galleryMatch) {
    return { kind: "gallery", itemId: galleryMatch[1] };
  }

  if (path === "/giao-vien" || path === "/giao-vien/") {
    return { kind: "teacher" };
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

  return { kind: "not_found", path };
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
  const [externalCode, setExternalCode] = useState<string | null>(() => {
    const init = parseLocation();
    return init.kind === "example" ? init.code : null;
  });

  useEffect(() => {
    const onPop = () => {
      const next = parseLocation();
      setRoute(next);
      if (next.kind === "example") {
        setExternalCode(next.code);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Cập nhật document.title theo trang
  useEffect(() => {
    switch (route.kind) {
      case "playground":
        document.title = "Bamboo Script — Ngôn ngữ lập trình tiếng Việt";
        break;
      case "snippet":
        document.title = "Chia sẻ mã — Bamboo Script";
        break;
      case "example":
        document.title = `${route.label} — Bamboo Script`;
        break;
      case "docs":
        if (!route.slug) {
          document.title = "Tài liệu học tập — Bamboo Script";
        }
        break;
      case "examples":
        document.title = "Kho Ví dụ — Bamboo Script";
        break;
      case "exercises":
        if (!route.slug && !route.gradeSlug) {
          document.title = "Lộ trình 60 Bài tập GDPT 2018 — Bamboo Script";
        }
        break;
      case "gallery":
        if (!route.itemId) {
          document.title = "Thư viện Cộng đồng — Bamboo Script";
        }
        break;
      case "student_assignment":
        document.title = "Làm bài tập — Bamboo Script";
        break;
      case "teacher":
        document.title = "Chế độ Giáo viên — Bamboo Script";
        break;
      case "teacher_dashboard":
        document.title = "Bảng điểm Giáo viên — Bamboo Script";
        break;
      case "not_found":
        document.title = "Không tìm thấy trang — Bamboo Script";
        break;
    }
  }, [route]);

  const navigateUrl = (url: string) => {
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState(null, "", url);
    }
    const next = parseLocation();
    setRoute(next);
    if (next.kind === "example") {
      setExternalCode(next.code);
    }
  };

  const handleLinkClick = (
    e: MouseEvent<HTMLAnchorElement>,
    url: string,
  ) => {
    // Cho phép Ctrl+Click, Cmd+Click, Shift+Click, chuột giữa mở tab mới tự nhiên
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateUrl(url);
  };

  const openInPlayground = (code: string, slug?: string) => {
    setExternalCode(code);
    const target = slug ? `/vi-du/${slug}` : "/";
    if (window.location.pathname !== target) {
      window.history.pushState(null, "", target);
    }
    setRoute(
      slug
        ? {
            kind: "example",
            slug,
            code,
            label: EXAMPLES.find((e) => e.id === slug)?.label ?? slug,
          }
        : { kind: "playground" },
    );
  };

  const activeTab: NavTab | null =
    route.kind === "playground" ||
    route.kind === "snippet" ||
    route.kind === "example"
      ? "playground"
      : route.kind === "docs"
      ? "docs"
      : route.kind === "examples"
      ? "examples"
      : route.kind === "exercises"
      ? "exercises"
      : route.kind === "gallery"
      ? "gallery"
      : route.kind === "teacher" || route.kind === "teacher_dashboard"
      ? "teacher"
      : null;

  const navItems: {
    id: NavTab;
    href: string;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "playground",
      href: "/",
      label: "Playground",
      icon: <Code className="h-4 w-4 shrink-0" />,
    },
    {
      id: "docs",
      href: "/tai-lieu",
      label: "Tài liệu",
      icon: <BookOpen className="h-4 w-4 shrink-0" />,
    },
    {
      id: "examples",
      href: "/vi-du",
      label: "Ví dụ",
      icon: <FolderCode className="h-4 w-4 shrink-0" />,
    },
    {
      id: "exercises",
      href: "/bai-tap",
      label: "Bài tập",
      icon: <GraduationCap className="h-4 w-4 shrink-0" />,
    },
    {
      id: "gallery",
      href: "/cong-dong",
      label: "Cộng đồng",
      icon: <Users className="h-4 w-4 shrink-0" />,
    },
    {
      id: "teacher",
      href: "/giao-vien",
      label: "Giáo viên",
      icon: <School className="h-4 w-4 shrink-0" />,
    },
  ];

  return (
    <div className="flex min-h-screen lg:h-screen w-full max-w-full flex-col overflow-x-hidden lg:overflow-hidden bg-emerald-50/40">
      {/* Thanh điều hướng chính */}
      <header className="flex w-full flex-col gap-2 border-b border-emerald-200 bg-gradient-to-r from-emerald-700 to-teal-700 px-3 py-2.5 text-white shadow-sm md:flex-row md:items-center md:justify-between md:px-5">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, "/")}
          className="flex items-center gap-2.5 min-w-0 text-left text-white no-underline"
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
        </a>

        <nav className="grid w-full grid-cols-3 sm:grid-cols-6 gap-1 md:flex md:w-auto md:items-center md:gap-1">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => handleLinkClick(e, item.href)}
              className={`inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 rounded-lg px-1 py-1.5 text-[10px] sm:text-xs font-semibold transition whitespace-nowrap no-underline md:px-3 ${
                activeTab === item.id
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-emerald-50 hover:bg-white/15"
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full">{item.label}</span>
            </a>
          ))}
        </nav>
      </header>

      {(route.kind === "playground" ||
        route.kind === "snippet" ||
        route.kind === "example") && (
        <PlaygroundPage
          externalCode={externalCode}
          onExternalCodeConsumed={() => setExternalCode(null)}
          snippetId={route.kind === "snippet" ? route.id : null}
        />
      )}

      {route.kind === "docs" && (
        <Suspense fallback={<PageFallback />}>
          <DocsPage
            onOpenInPlayground={openInPlayground}
            initialSlug={route.slug}
            onChapterChange={(slug) => navigateUrl(`/tai-lieu/${slug}`)}
          />
        </Suspense>
      )}

      {route.kind === "examples" && (
        <Suspense fallback={<PageFallback />}>
          <ExamplesPage onOpenInPlayground={openInPlayground} />
        </Suspense>
      )}

      {route.kind === "exercises" && (
        <Suspense fallback={<PageFallback />}>
          <ExercisesPage
            initialGradeSlug={route.gradeSlug}
            initialSlug={route.slug}
            onGradeChange={(gradeSlug) =>
              navigateUrl(gradeSlug ? `/bai-tap/${gradeSlug}` : "/bai-tap")
            }
            onExerciseChange={(slug) => navigateUrl(`/bai-tap/de/${slug}`)}
          />
        </Suspense>
      )}

      {route.kind === "gallery" && (
        <Suspense fallback={<PageFallback />}>
          <GalleryPage
            initialItemId={route.itemId}
            onItemChange={(id) =>
              navigateUrl(id ? `/cong-dong/${id}` : "/cong-dong")
            }
            onRemixInPlayground={openInPlayground}
          />
        </Suspense>
      )}

      {route.kind === "teacher" && (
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

      {route.kind === "not_found" && (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-xs space-y-3">
            <div className="text-3xl font-bold text-emerald-700">404</div>
            <h2 className="text-base font-bold text-slate-800">
              Không tìm thấy đường dẫn này
            </h2>
            <p className="text-xs text-slate-500 font-mono break-all">
              {route.path}
            </p>
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, "/")}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 no-underline"
            >
              <Home className="h-3.5 w-3.5" />
              Quay về Playground
            </a>
          </div>
        </div>
      )}

      {/* Footer bản quyền */}
      <footer className="border-t border-emerald-200/80 bg-white/90 px-3 py-1.5 text-center text-[11px] text-slate-600">
        © 2026 <span className="font-semibold text-emerald-800">luank3</span> • Bamboo Script (.bs) — Ngôn ngữ lập trình tiếng Việt
      </footer>
    </div>
  );
}

export default App;
