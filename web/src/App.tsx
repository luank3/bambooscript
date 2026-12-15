import { lazy, Suspense, useState } from "react";
import { BookOpen, Code, FolderCode, GraduationCap } from "lucide-react";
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

type NavTab = "playground" | "docs" | "examples" | "exercises";

function PageFallback() {
  return (
    <div className="flex flex-1 items-center justify-center p-8 text-xs font-medium text-emerald-700">
      Đang tải nội dung...
    </div>
  );
}

export function App() {
  const [nav, setNav] = useState<NavTab>("playground");
  const [externalCode, setExternalCode] = useState<string | null>(null);

  const openInPlayground = (code: string) => {
    setExternalCode(code);
    setNav("playground");
  };

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: "playground", label: "Playground", icon: <Code className="h-4 w-4 shrink-0" /> },
    { id: "docs", label: "Tài liệu", icon: <BookOpen className="h-4 w-4 shrink-0" /> },
    { id: "examples", label: "Ví dụ", icon: <FolderCode className="h-4 w-4 shrink-0" /> },
    { id: "exercises", label: "Bài tập", icon: <GraduationCap className="h-4 w-4 shrink-0" /> },
  ];

  return (
    <div className="flex min-h-screen lg:h-screen w-full max-w-full flex-col overflow-x-hidden lg:overflow-hidden bg-emerald-50/40">
      {/* Thanh điều hướng chính */}
      <header className="flex w-full flex-col gap-2 border-b border-emerald-200 bg-gradient-to-r from-emerald-700 to-teal-700 px-3 py-2.5 text-white shadow-sm md:flex-row md:items-center md:justify-between md:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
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
        </div>

        <nav className="grid w-full grid-cols-4 gap-1 md:flex md:w-auto md:items-center md:gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setNav(item.id)}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap md:px-3 ${
                nav === item.id
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-emerald-50 hover:bg-white/15"
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>
      </header>

      {nav === "playground" && (
        <PlaygroundPage
          externalCode={externalCode}
          onExternalCodeConsumed={() => setExternalCode(null)}
        />
      )}
      {nav === "docs" && (
        <Suspense fallback={<PageFallback />}>
          <DocsPage onOpenInPlayground={openInPlayground} />
        </Suspense>
      )}
      {nav === "examples" && (
        <Suspense fallback={<PageFallback />}>
          <ExamplesPage onOpenInPlayground={openInPlayground} />
        </Suspense>
      )}
      {nav === "exercises" && (
        <Suspense fallback={<PageFallback />}>
          <ExercisesPage />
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
