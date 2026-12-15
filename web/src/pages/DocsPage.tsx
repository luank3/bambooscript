import { useState, type ReactNode } from "react";
import { BookOpen, ChevronDown, ChevronUp, Play } from "lucide-react";

interface DocsPageProps {
  onOpenInPlayground: (code: string) => void;
}

interface DocChapter {
  id: string;
  title: string;
  content: string;
}

const rawDocs = import.meta.glob("../../../content/docs/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const CHAPTERS: DocChapter[] = Object.entries(rawDocs)
  .map(([path, content]) => {
    const id = path.split("/").pop()?.replace(/\.md$/, "") ?? path;
    const firstHeading = content.match(/^#\s+(.+)$/m)?.[1] ?? id;
    return { id, title: firstHeading, content };
  })
  .sort((a, b) => a.id.localeCompare(b.id));

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[13px] text-emerald-800 border border-emerald-200/70"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

export function DocsPage({ onOpenInPlayground }: DocsPageProps) {
  const [activeId, setActiveId] = useState<string>(CHAPTERS[0]?.id ?? "");
  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const active = CHAPTERS.find((c) => c.id === activeId) ?? CHAPTERS[0];

  const renderMarkdown = (md: string) => {
    const blocks: ReactNode[] = [];
    const lines = md.split(/\r?\n/);
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.startsWith("```")) {
        const codeLines: string[] = [];
        i += 1;
        while (i < lines.length && !lines[i].startsWith("```")) {
          codeLines.push(lines[i]);
          i += 1;
        }
        i += 1;
        const codeText = codeLines.join("\n");
        blocks.push(
          <div
            key={`code-${i}`}
            className="my-4 overflow-hidden rounded-xl border border-emerald-200 bg-slate-900 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-700 bg-slate-800/90 px-3.5 py-2">
              <span className="text-[11px] font-semibold text-emerald-300">
                Bamboo Script (.bs)
              </span>
              <button
                type="button"
                onClick={() => onOpenInPlayground(codeText)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer transition"
              >
                <Play className="h-3 w-3 fill-current" />
                Mở trong Playground
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-emerald-100">
              {codeText}
            </pre>
          </div>,
        );
        continue;
      }

      if (line.startsWith("# ")) {
        blocks.push(
          <h1 key={`h1-${i}`} className="mb-4 text-2xl font-bold text-emerald-900">
            {renderInline(line.slice(2))}
          </h1>,
        );
      } else if (line.startsWith("## ")) {
        blocks.push(
          <h2
            key={`h2-${i}`}
            className="mt-6 mb-2.5 text-lg font-bold text-slate-800 border-b border-emerald-100 pb-1"
          >
            {renderInline(line.slice(3))}
          </h2>,
        );
      } else if (line.startsWith("> ")) {
        blocks.push(
          <blockquote
            key={`bq-${i}`}
            className="my-3 rounded-r-xl border-l-4 border-emerald-500 bg-emerald-50/70 px-4 py-2.5 text-sm text-emerald-950"
          >
            {renderInline(line.slice(2))}
          </blockquote>,
        );
      } else if (line.startsWith("- ")) {
        const items: string[] = [];
        while (i < lines.length && lines[i].startsWith("- ")) {
          items.push(lines[i].slice(2));
          i += 1;
        }
        blocks.push(
          <ul key={`ul-${i}`} className="my-2.5 list-disc space-y-1 pl-6 text-sm text-slate-700">
            {items.map((it, idx) => (
              <li key={idx}>{renderInline(it)}</li>
            ))}
          </ul>,
        );
        continue;
      } else if (line.trim().length > 0) {
        blocks.push(
          <p key={`p-${i}`} className="my-2.5 text-sm leading-relaxed text-slate-700">
            {renderInline(line)}
          </p>,
        );
      }
      i += 1;
    }

    return blocks;
  };

  return (
    <div className="grid flex-1 min-w-0 max-w-full grid-cols-1 md:grid-cols-12 md:overflow-hidden">
      {/* Thanh đóng mở mục lục trên mobile (< md) */}
      <div className="border-b border-emerald-200 bg-white p-3 md:hidden">
        <button
          type="button"
          onClick={() => setTocOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <BookOpen className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="truncate">Mục lục chương: {active?.title}</span>
          </span>
          {tocOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </button>
      </div>

      {/* Mục lục bên trái (luôn hiện trên md+, đóng mở trên mobile) */}
      <aside
        className={`${
          tocOpen ? "block" : "hidden"
        } border-b md:border-b-0 md:border-r border-emerald-200 bg-white md:block md:col-span-4 lg:col-span-3 overflow-y-auto p-4 min-w-0`}
      >
        <div className="mb-3 hidden md:flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
          <BookOpen className="h-4 w-4" />
          Giáo trình Bamboo Script
        </div>
        <nav className="space-y-1">
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setActiveId(ch.id);
                setTocOpen(false);
              }}
              className={`w-full rounded-xl px-3 py-2 text-left text-xs font-medium transition cursor-pointer ${
                ch.id === active?.id
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-700 hover:bg-emerald-50"
              }`}
            >
              {ch.title}
            </button>
          ))}
        </nav>
      </aside>

      {/* Nội dung bài học */}
      <main className="min-w-0 max-w-full md:col-span-8 lg:col-span-9 overflow-y-auto bg-emerald-50/20 p-3 sm:p-6 lg:p-10">
        <div className="mx-auto max-w-3xl min-w-0 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6 lg:p-8 shadow-xs">
          {active ? renderMarkdown(active.content) : null}
        </div>
      </main>
    </div>
  );
}
