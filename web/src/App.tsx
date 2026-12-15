import { useState } from "react";
import { BookOpen, Code, FolderCode, GraduationCap, Sprout } from "lucide-react";
import { PlaygroundPage } from "./pages/PlaygroundPage";
import { DocsPage } from "./pages/DocsPage";
import { ExamplesPage } from "./pages/ExamplesPage";
import { ExercisesPage } from "./pages/ExercisesPage";

type NavTab = "playground" | "docs" | "examples" | "exercises";

export function App() {
  const [nav, setNav] = useState<NavTab>("playground");
  const [externalCode, setExternalCode] = useState<string | null>(null);

  const openInPlayground = (code: string) => {
    setExternalCode(code);
    setNav("playground");
  };

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: "playground", label: "Playground", icon: <Code className="h-4 w-4" /> },
    { id: "docs", label: "Tài liệu", icon: <BookOpen className="h-4 w-4" /> },
    { id: "examples", label: "Ví dụ", icon: <FolderCode className="h-4 w-4" /> },
    { id: "exercises", label: "Bài tập", icon: <GraduationCap className="h-4 w-4" /> },
  ];

  return (
    <div className="flex h-screen flex-col bg-emerald-50/40">
      {/* Thanh điều hướng chính */}
      <header className="flex items-center justify-between border-b border-emerald-200 bg-gradient-to-r from-emerald-700 to-teal-700 px-5 py-2.5 text-white shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
            <Sprout className="h-5 w-5 text-emerald-200" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight leading-tight">
              Bamboo Script
            </h1>
            <p className="text-[11px] text-emerald-100/90">
              Ngôn ngữ lập trình tiếng Việt
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setNav(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                nav === item.id
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-emerald-50 hover:bg-white/15"
              }`}
            >
              {item.icon}
              {item.label}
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
      {nav === "docs" && <DocsPage onOpenInPlayground={openInPlayground} />}
      {nav === "examples" && <ExamplesPage onOpenInPlayground={openInPlayground} />}
      {nav === "exercises" && <ExercisesPage />}
    </div>
  );
}

export default App;
