import React from "react";
import CodeBlock from "./CodeBlock";

function isSafeUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function renderInline(text: string, keyPrefix = ""): React.ReactNode[] {
  // Supports inline images ![alt](url), links [text](url), **bold**, ~~strike~~, *italic*, `code`
  const pattern =
    /(!\[[^\]]*\]\(https?:\/\/[^\s)]+\)|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*\n]+\*)/g;
  const parts = text.split(pattern);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;

    // Inline image
    const imgMatch = part.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/);
    if (imgMatch && isSafeUrl(imgMatch[2])) {
      return (
        <img
          key={key}
          src={imgMatch[2]}
          alt={imgMatch[1] || "Image"}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="block my-2.5 max-w-full sm:max-w-md max-h-80 rounded-2xl border border-[#31353D]/80 object-cover"
        />
      );
    }

    // Clickable link
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch && isSafeUrl(linkMatch[2])) {
      return (
        <a
          key={key}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#60B5FF] hover:text-[#89C8FF] underline decoration-[#0A84FF]/50 underline-offset-2 transition-colors"
        >
          {linkMatch[1]}
        </a>
      );
    }

    // Bold
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Strikethrough
    if (part.startsWith("~~") && part.endsWith("~~") && part.length > 4) {
      return (
        <del key={key} className="line-through text-[#8B91A0]">
          {part.slice(2, -2)}
        </del>
      );
    }

    // Inline code
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="bg-[#1C2027] text-[#AAC7FF] border border-[#31353D]/70 px-1.5 py-0.5 rounded-md font-mono text-[13.5px] sm:text-[14px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Italic
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={key} className="italic text-[#D8DCE8]">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function MarkdownRenderer({
  content,
  onCopyCode,
}: {
  content: string;
  onCopyCode: (text: string) => void;
}) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Fenced code blocks
    if (trimmed.startsWith("```")) {
      const startIdx = i;
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <React.Fragment key={`code-${startIdx}`}>
          <CodeBlock
            code={codeLines.join("\n")}
            language={lang || undefined}
            onCopy={onCopyCode}
          />
        </React.Fragment>
      );
      i++;
      continue;
    }

    // Markdown tables
    if (
      trimmed.startsWith("|") &&
      trimmed.endsWith("|") &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
    ) {
      const startIdx = i;
      const headerCells = trimmed
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      i += 2;
      const rows: string[][] = [];
      while (
        i < lines.length &&
        lines[i].trim().startsWith("|") &&
        lines[i].trim().endsWith("|")
      ) {
        rows.push(
          lines[i]
            .trim()
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim())
        );
        i++;
      }
      elements.push(
        <div
          key={`table-${startIdx}`}
          className="-mx-4 sm:-mx-6 px-4 sm:px-6 my-3.5 overflow-x-auto border-y border-[#31353D]/45 bg-[#0D1119]/60"
        >
          <table className="w-full text-left text-[14px] sm:text-[14.5px] border-collapse">
            <thead className="text-white border-b border-[#31353D]/80">
              <tr>
                {headerCells.map((cell, ci) => (
                  <th key={ci} className="pr-5 py-3 font-semibold whitespace-nowrap">
                    {renderInline(cell, `th-${startIdx}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#31353D]/50">
              {rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      className="pr-5 py-3 text-[#D2D6E2] align-top leading-relaxed"
                    >
                      {renderInline(cell, `td-${startIdx}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      elements.push(<hr key={`hr-${i}`} className="my-4 border-[#31353D]/70" />);
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      elements.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2 pl-3.5 border-l-2 border-[#0A84FF]/70 text-[#C8CEDE] italic text-[15px] leading-[1.65]"
        >
          {renderInline(trimmed.slice(2), `bq-${i}`)}
        </blockquote>
      );
      i++;
      continue;
    }

    // Headings
    if (line.startsWith("### ")) {
      elements.push(
        <h3
          key={`h3-${i}`}
          className="text-white text-[16.5px] sm:text-[17.5px] font-semibold mt-5 first:mt-0 mb-1.5 font-display tracking-tight"
        >
          {renderInline(line.substring(4), `h3-${i}`)}
        </h3>
      );
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2
          key={`h2-${i}`}
          className="text-white text-[18.5px] sm:text-[19.5px] font-semibold mt-6 first:mt-0 mb-2 border-b border-[#31353D]/80 pb-1.5 font-display tracking-tight"
        >
          {renderInline(line.substring(3), `h2-${i}`)}
        </h2>
      );
    } else if (line.startsWith("# ")) {
      elements.push(
        <h1
          key={`h1-${i}`}
          className="text-white text-[20px] sm:text-[22px] font-semibold mt-6 first:mt-0 mb-2 font-display tracking-tight"
        >
          {renderInline(line.substring(2), `h1-${i}`)}
        </h1>
      );
    } else if (/^(\s*)[*-]\s+/.test(line)) {
      const indentMatch = line.match(/^(\s*)[*-]\s+(.*)$/);
      const indentSpaces = indentMatch ? indentMatch[1].length : 0;
      const body = indentMatch ? indentMatch[2] : trimmed.slice(2);
      const plClass = indentSpaces >= 2 ? "pl-5" : "pl-1";
      elements.push(
        <div
          key={`ul-${i}`}
          className={`flex items-start gap-2.5 my-1.5 first:mt-0 ${plClass} text-[#E8EAF2] text-[15.5px] sm:text-[16px] leading-[1.7]`}
        >
          <span className="text-[#0A84FF] mt-1 shrink-0 font-bold text-[15px]">
            {indentSpaces >= 2 ? "◦" : "•"}
          </span>
          <span className="flex-1 min-w-0">{renderInline(body, `ul-${i}`)}</span>
        </div>
      );
    } else if (/^\d+\.\s/.test(trimmed)) {
      const num = trimmed.match(/^\d+/)?.[0];
      const rest = trimmed.replace(/^\d+\.\s/, "");
      elements.push(
        <div
          key={`ol-${i}`}
          className="flex items-start gap-2.5 my-1.5 first:mt-0 pl-1 text-[#E8EAF2] text-[15.5px] sm:text-[16px] leading-[1.7]"
        >
          <span className="text-[#0A84FF] font-semibold text-[14.5px] mt-0.5 tabular-nums shrink-0">
            {num}.
          </span>
          <span className="flex-1 min-w-0">{renderInline(rest, `ol-${i}`)}</span>
        </div>
      );
    } else if (trimmed === "") {
      elements.push(<div key={`sp-${i}`} className="h-2 first:hidden" />);
    } else {
      elements.push(
        <p
          key={`p-${i}`}
          className="text-[#E8EAF2] text-[15.5px] sm:text-[16px] leading-[1.7] my-1 first:mt-0 font-sans select-text whitespace-pre-wrap"
        >
          {renderInline(line, `p-${i}`)}
        </p>
      );
    }
    i++;
  }

  return <>{elements}</>;
}

export default React.memo(MarkdownRenderer);
