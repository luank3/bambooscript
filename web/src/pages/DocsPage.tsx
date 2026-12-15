import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Link2,
  Play,
  Search,
} from "lucide-react";
import { stripDiacritics } from "../editor/bambooCompletion";
import { highlightBambooCode } from "../editor/bambooHighlight";

interface DocsPageProps {
  onOpenInPlayground: (code: string) => void;
  initialSlug?: string | null;
  onChapterChange?: (slug: string) => void;
}

interface DocChapter {
  id: string;
  order: number;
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
    const rawHeading = content.match(/^#\s+(.+)$/m)?.[1] ?? id;
    const title = rawHeading.replace(/`/g, "").trim();
    const order = Number.parseInt(id.slice(0, 2), 10) || 99;
    return { id, order, title, content };
  })
  .sort((a, b) => a.id.localeCompare(b.id));

function renderInline(text: string): ReactNode[] {
  const unescaped = text.replace(/\\\|/g, "|");
  const parts = unescaped.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[12.5px] text-emerald-800 border border-emerald-200/70"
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

function parseTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  // Tách cột nhưng giữ `\|` đã escape
  return trimmed
    .replace(/\\\|/g, "\u0000")
    .split("|")
    .map((cell) => cell.replace(/\u0000/g, "|").trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

export function DocsPage({
  onOpenInPlayground,
  initialSlug = null,
  onChapterChange,
}: DocsPageProps) {
  const [activeId, setActiveId] = useState<string>(
    () =>
      (initialSlug && CHAPTERS.find((c) => c.id === initialSlug)?.id) ??
      CHAPTERS[0]?.id ??
      "",
  );
  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedChapterLink, setCopiedChapterLink] = useState<boolean>(false);
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (initialSlug && CHAPTERS.some((c) => c.id === initialSlug)) {
      setActiveId(initialSlug);
    } else if (!initialSlug && CHAPTERS[0]) {
      setActiveId(CHAPTERS[0].id);
    }
  }, [initialSlug]);

  const filteredChapters = useMemo(() => {
    const q = stripDiacritics(searchQuery.trim());
    if (!q) return CHAPTERS;
    return CHAPTERS.filter(
      (ch) =>
        stripDiacritics(ch.title).includes(q) ||
        stripDiacritics(ch.content).includes(q),
    );
  }, [searchQuery]);

  const basicChapters = useMemo(
    () => filteredChapters.filter((ch) => ch.order <= 6),
    [filteredChapters],
  );
  const advancedChapters = useMemo(
    () => filteredChapters.filter((ch) => ch.order > 6),
    [filteredChapters],
  );

  const activeIndex = CHAPTERS.findIndex((c) => c.id === activeId);
  const active = CHAPTERS[activeIndex >= 0 ? activeIndex : 0];
  const prevChapter = activeIndex > 0 ? CHAPTERS[activeIndex - 1] : null;
  const nextChapter =
    activeIndex >= 0 && activeIndex < CHAPTERS.length - 1
      ? CHAPTERS[activeIndex + 1]
      : null;

  const selectChapter = (id: string) => {
    setActiveId(id);
    setTocOpen(false);
    setCopiedChapterLink(false);
    onChapterChange?.(id);
    mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (active) {
      document.title = `${active.title} — Tài liệu Bamboo Script`;
    }
  }, [active]);

  const handleCopyChapterLink = async () => {
    if (!active) return;
    const url = `${window.location.origin}/tai-lieu/${active.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedChapterLink(true);
      setTimeout(() => setCopiedChapterLink(false), 1800);
    } catch {
      // Bỏ qua
    }
  };

  const renderMarkdown = (md: string) => {
    const blocks: ReactNode[] = [];
    const lines = md.split(/\r?\n/);
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Khối mã ```bamboo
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
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
              {highlightBambooCode(codeText)}
            </pre>
          </div>,
        );
        continue;
      }

      // Bảng Markdown | col1 | col2 |
      if (
        line.trim().startsWith("|") &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      ) {
        const headers = parseTableRow(line);
        i += 2; // Bỏ dòng header và dòng separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          rows.push(parseTableRow(lines[i]));
          i += 1;
        }
        blocks.push(
          <div
            key={`tbl-${i}`}
            className="my-4 overflow-x-auto rounded-xl border border-emerald-200 shadow-xs"
          >
            <table className="w-full min-w-[460px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-emerald-50 text-emerald-950 border-b border-emerald-200">
                  {headers.map((h, idx) => (
                    <th key={idx} className="px-3.5 py-2.5 font-semibold">
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={rIdx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                  >
                    {headers.map((_, cIdx) => (
                      <td key={cIdx} className="px-3.5 py-2 text-slate-700 align-top">
                        {renderInline(row[cIdx] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }

      if (line.startsWith("# ")) {
        blocks.push(
          <h1 key={`h1-${i}`} className="mb-4 text-xl sm:text-2xl font-bold text-emerald-900">
            {renderInline(line.slice(2))}
          </h1>,
        );
      } else if (line.startsWith("## ")) {
        blocks.push(
          <h2
            key={`h2-${i}`}
            className="mt-6 mb-2.5 text-base sm:text-lg font-bold text-slate-800 border-b border-emerald-100 pb-1"
          >
            {renderInline(line.slice(3))}
          </h2>,
        );
      } else if (line.startsWith("### ")) {
        blocks.push(
          <h3 key={`h3-${i}`} className="mt-4 mb-2 text-sm sm:text-base font-bold text-emerald-800">
            {renderInline(line.slice(4))}
          </h3>,
        );
      } else if (line.startsWith("> ")) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].startsWith("> ")) {
          quoteLines.push(lines[i].slice(2));
          i += 1;
        }
        blocks.push(
          <blockquote
            key={`bq-${i}`}
            className="my-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 border-l-4 border-l-emerald-600 bg-emerald-50/80 px-4 py-3 text-xs sm:text-sm text-emerald-950"
          >
            <Lightbulb className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
            <div className="space-y-1">
              {quoteLines.map((ql, idx) => (
                <p key={idx}>{renderInline(ql)}</p>
              ))}
            </div>
          </blockquote>,
        );
        continue;
      } else if (line.startsWith("- ")) {
        const items: string[] = [];
        while (i < lines.length && lines[i].startsWith("- ")) {
          items.push(lines[i].slice(2));
          i += 1;
        }
        blocks.push(
          <ul key={`ul-${i}`} className="my-2.5 list-disc space-y-1.5 pl-6 text-sm text-slate-700">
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

  const renderGroup = (label: string, items: DocChapter[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1">
        <div className="px-2 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
          {label}
        </div>
        {items.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => selectChapter(ch.id)}
            className={`w-full rounded-xl px-3 py-2 text-left text-xs font-medium transition cursor-pointer ${
              ch.id === active?.id
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-700 hover:bg-emerald-50"
            }`}
          >
            {ch.title}
          </button>
        ))}
      </div>
    );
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

      {/* Mục lục bên trái */}
      <aside
        className={`${
          tocOpen ? "block" : "hidden"
        } border-b md:border-b-0 md:border-r border-emerald-200 bg-white md:block md:col-span-4 lg:col-span-3 overflow-y-auto p-3.5 min-w-0 space-y-3`}
      >
        <div className="hidden md:flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 px-1">
          <BookOpen className="h-4 w-4" />
          Giáo trình Bamboo Script
        </div>

        {/* Ô tìm nhanh trong mục lục */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm nhanh bài học, hàm..."
            className="w-full rounded-xl border border-emerald-200 bg-emerald-50/40 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>

        <nav className="space-y-3">
          {renderGroup("Học từ cơ bản", basicChapters)}
          {renderGroup("Thư viện & Nâng cao", advancedChapters)}
          {filteredChapters.length === 0 && (
            <p className="px-2 py-3 text-xs text-slate-400 italic">
              Không tìm thấy chương phù hợp với &ldquo;{searchQuery}&rdquo;.
            </p>
          )}
        </nav>
      </aside>

      {/* Nội dung bài học */}
      <main
        ref={mainRef}
        className="min-w-0 max-w-full md:col-span-8 lg:col-span-9 overflow-y-auto bg-emerald-50/20 p-3 sm:p-6 lg:p-10"
      >
        <div className="mx-auto max-w-3xl min-w-0 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6 lg:p-8 shadow-xs">
          {active && (
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={handleCopyChapterLink}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer transition"
              >
                {copiedChapterLink ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                {copiedChapterLink ? "Đã chép link chương!" : "Sao chép link chương này"}
              </button>
            </div>
          )}
          {active ? renderMarkdown(active.content) : null}

          {/* Điều hướng Chương trước / Chương tiếp theo */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-5">
            {prevChapter ? (
              <button
                type="button"
                onClick={() => selectChapter(prevChapter.id)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer transition max-w-full"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{prevChapter.title}</span>
              </button>
            ) : (
              <div />
            )}

            {nextChapter && (
              <button
                type="button"
                onClick={() => selectChapter(nextChapter.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer transition max-w-full ml-auto"
              >
                <span className="truncate">{nextChapter.title}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
