import { useEffect, useRef } from "react";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  type DecorationSet,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { HighlightStyle, syntaxHighlighting, bracketMatching } from "@codemirror/language";
import { linter, setDiagnostics, type Diagnostic } from "@codemirror/lint";
import { tags } from "@lezer/highlight";
import { bambooLanguage } from "./bambooLanguage";
import { bambooAutocomplete } from "./bambooCompletion";
import type { SyntaxDiagnostic } from "../types/bamboo";

interface BambooEditorProps {
  value: string;
  onChange: (next: string) => void;
  diagnostics: SyntaxDiagnostic[];
  activeLine?: number | null;
}

const setActiveStepLineEffect = StateEffect.define<number | null>();

const activeStepLineField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decos, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setActiveStepLineEffect)) {
        if (effect.value === null || effect.value < 1 || effect.value > tr.state.doc.lines) {
          return Decoration.none;
        }
        const line = tr.state.doc.line(effect.value);
        return Decoration.set([
          Decoration.line({ class: "cm-bamboo-active-step" }).range(line.from),
        ]);
      }
    }
    return decos.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

const bambooHighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: "#047857", fontWeight: "600" },
  { tag: tags.atom, color: "#b45309", fontWeight: "600" },
  { tag: tags.typeName, color: "#0f766e", fontWeight: "600" },
  { tag: tags.string, color: "#be123c" },
  { tag: tags.number, color: "#7c3aed" },
  { tag: tags.comment, color: "#64748b", fontStyle: "italic" },
  { tag: tags.operator, color: "#334155" },
  { tag: tags.variableName, color: "#1e293b" },
]);

const bambooTheme = EditorView.theme({
  "&": {
    height: "100%",
    width: "100%",
    maxWidth: "100%",
    fontSize: "14px",
    backgroundColor: "#ffffff",
  },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace",
    lineHeight: "1.6",
  },
  ".cm-gutters": {
    backgroundColor: "#f8fafc",
    color: "#94a3b8",
    borderRight: "1px solid #e2e8f0",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "#ecfdf5",
    color: "#047857",
    fontWeight: "600",
  },
  ".cm-activeLine": {
    backgroundColor: "#f0fdf480",
  },
  ".cm-bamboo-active-step": {
    backgroundColor: "#fef08a99",
    boxShadow: "inset 3px 0 0 #059669",
  },
  "&.cm-focused": {
    outline: "none",
  },
});

/** Tự động thụt đầu dòng 4 dấu cách khi nhấn Enter sau dấu `:`. */
function insertNewlineWithBambooIndent(view: EditorView): boolean {
  const { state } = view;
  const sel = state.selection.main;
  if (!sel.empty) return false;

  const line = state.doc.lineAt(sel.from);
  const beforeCursor = line.text.slice(0, sel.from - line.from);
  const leadingSpaces = line.text.match(/^ */)?.[0].length ?? 0;

  // Bỏ qua ghi chú `# ...` ở cuối dòng khi kiểm tra dấu `:`
  const withoutComment = beforeCursor.replace(/#.*$/, "").trimEnd();
  const extraIndent = withoutComment.endsWith(":") ? 4 : 0;
  const nextIndent = " ".repeat(leadingSpaces + extraIndent);

  view.dispatch({
    changes: { from: sel.from, to: sel.to, insert: `\n${nextIndent}` },
    selection: { anchor: sel.from + 1 + nextIndent.length },
    scrollIntoView: true,
  });
  return true;
}

function insertSpacesForTab(view: EditorView): boolean {
  const { state } = view;
  const sel = state.selection.main;
  view.dispatch({
    changes: { from: sel.from, to: sel.to, insert: "    " },
    selection: { anchor: sel.from + 4 },
  });
  return true;
}

export function BambooEditor({
  value,
  onChange,
  diagnostics,
  activeLine = null,
}: BambooEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        bracketMatching(),
        bambooLanguage,
        syntaxHighlighting(bambooHighlightStyle),
        bambooTheme,
        bambooAutocomplete,
        activeStepLineField,
        linter(null),
        keymap.of([
          { key: "Enter", run: insertNewlineWithBambooIndent },
          { key: "Tab", run: insertSpacesForTab },
          ...historyKeymap,
          ...defaultKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: hostRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Đồng bộ giá trị từ ngoài (khi chọn ví dụ mẫu hoặc khôi phục URL)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  // Cập nhật gạch chân lỗi đỏ từ `check_syntax`
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const doc = view.state.doc;
    const cmDiags: Diagnostic[] = diagnostics.map((d) => {
      const lineNum = Math.min(Math.max(1, d.line), doc.lines);
      const lineObj = doc.line(lineNum);
      const colOffset = Math.max(0, d.col - 1);
      const from = Math.min(lineObj.from + colOffset, lineObj.to);
      const to = Math.min(Math.max(from + 1, lineObj.to), doc.length);
      const hintText = d.hint ? `\nGợi ý: ${d.hint}` : "";
      return {
        from: from === to && lineObj.from < lineObj.to ? lineObj.from : from,
        to,
        severity: "error",
        message: `${d.loai_loi}: ${d.message}${hintText}`,
      };
    });

    view.dispatch(setDiagnostics(view.state, cmDiags));
  }, [diagnostics]);

  // Tô sáng & cuộn tới dòng đang chạy trong chế độ Từng bước
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (activeLine === null || activeLine === undefined) {
      view.dispatch({ effects: setActiveStepLineEffect.of(null) });
      return;
    }
    const clamped = Math.min(Math.max(1, activeLine), view.state.doc.lines);
    const lineObj = view.state.doc.line(clamped);
    view.dispatch({
      effects: [
        setActiveStepLineEffect.of(clamped),
        EditorView.scrollIntoView(lineObj.from, { y: "center" }),
      ],
    });
  }, [activeLine]);

  return <div ref={hostRef} className="h-full w-full min-w-0 max-w-full overflow-hidden" />;
}
