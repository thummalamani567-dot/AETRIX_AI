import React, { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";

const KEYWORDS = new Set([
  "const", "let", "var", "function", "return", "if", "else", "for", "while", "do",
  "switch", "case", "break", "continue", "try", "catch", "finally", "throw", "new",
  "class", "extends", "import", "export", "from", "default", "async", "await", "type",
  "interface", "enum", "public", "private", "protected", "static", "readonly", "void",
  "true", "false", "null", "undefined", "def", "elif", "lambda", "with", "as", "pass",
  "None", "True", "False", "and", "or", "not", "in", "is", "SELECT", "FROM", "WHERE",
  "INSERT", "UPDATE", "DELETE", "CREATE", "TABLE", "JOIN", "ORDER", "BY", "GROUP",
  "LIMIT", "int", "float", "double", "char", "bool", "boolean", "string", "struct",
  "fn", "pub", "mut", "impl", "match", "package", "func", "go", "defer", "print",
]);

const TOKEN_REGEX =
  /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b(?=\s*\()|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

function highlightCodeLines(code: string, isDiagram: boolean): React.ReactNode {
  if (isDiagram) return code;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(code)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(code.slice(lastIndex, match.index));
    }
    const token = match[0];
    let cls = "";

    if (token.startsWith("//") || token.startsWith("/*") || token.startsWith("#")) {
      cls = "text-[#6E7A91] italic";
    } else if (
      (token.startsWith('"') && token.endsWith('"')) ||
      (token.startsWith("'") && token.endsWith("'")) ||
      (token.startsWith("`") && token.endsWith("`"))
    ) {
      cls = "text-[#98C379]";
    } else if (/^\d/.test(token)) {
      cls = "text-[#E5C07B]";
    } else if (KEYWORDS.has(token)) {
      cls = "text-[#7CC4FF] font-medium";
    } else if (code[match.index + token.length] === "(" || code.slice(match.index + token.length).match(/^\s*\(/)) {
      cls = "text-[#61AFEF]";
    }

    if (cls) {
      nodes.push(
        <span key={idx++} className={cls}>
          {token}
        </span>
      );
    } else {
      nodes.push(token);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < code.length) {
    nodes.push(code.slice(lastIndex));
  }
  return nodes;
}

export default function CodeBlock({
  code,
  language,
  onCopy,
}: {
  code: string;
  language?: string;
  onCopy: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const looksLikeDiagram =
    !language && /[│├└┌┐┘─▼▲►◄→←↓↑+\-|>]{3,}|-->|->|\[[^\]]+\]/.test(code);
  const label = language || (looksLikeDiagram ? "flowchart" : "code");

  const highlighted = useMemo(
    () => highlightCodeLines(code, looksLikeDiagram),
    [code, looksLikeDiagram]
  );

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopy(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="-mx-4 sm:-mx-6 my-3.5 bg-[#0B0E15] border-y border-[#31353D]/55 overflow-hidden">
      <div className="flex items-center justify-between px-4 sm:px-6 py-2 bg-[#141821]">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#9BA3B4] font-medium">
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#C0C6D6] hover:text-white transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="px-4 sm:px-6 py-3.5 overflow-x-auto text-[13.5px] sm:text-[14px] leading-[1.6] font-mono text-[#E8EAF2] select-text">
        <code>{highlighted}</code>
      </pre>
    </div>
  );
}
