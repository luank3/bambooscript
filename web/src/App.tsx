import { useState } from "react";
import { BookOpen, Code, FolderCode, GraduationCap, Sprout } from "lucide-react";
import { PlaygroundPage } from "./pages/PlaygroundPage";

type NavTab = "playground" | "docs" | "examples" | "exercises";

export function App() {
  const [nav, setNav] = useState<NavTab>("playground");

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

      {nav === "playground" ? (
        <PlaygroundPage />
      ) : (
        <div className="flex flex-1 items-center justify-center p-8">
          <div className="max-w-md rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
            <Sprout className="mx-auto h-10 w-10 text-emerald-600" />
            <h2 className="mt-3 text-lg font-bold text-slate-800">
              Đang phát triển ở Milestone 5
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Phần Tài liệu (8 chương), Kho Ví dụ và 12 Đề bài tập chấm tự động sẽ được tích hợp ở bước tiếp theo.
            </p>
            <button
              type="button"
              onClick={() => setNav("playground")}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              Quay lại Playground
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
