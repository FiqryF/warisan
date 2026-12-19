"use client";

import type { ReactNode } from "react";

interface MarkdownBlock {
  readonly type: "heading" | "ul" | "ol" | "table" | "paragraph";
  readonly lines: string[];
  readonly level?: number;
}

const INLINE_TOKEN_PATTERN = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(INLINE_TOKEN_PATTERN);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function isTableSeparator(line: string): boolean {
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(line.trim());
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function parseBlockKind(lines: string[]): MarkdownBlock {
  const first = lines[0] ?? "";
  if (
    lines.length >= 2 &&
    first.includes("|") &&
    isTableSeparator(lines[1] ?? "")
  ) {
    return { type: "table", lines };
  }
  if (lines.every((line) => /^[-*•]\s+/.test(line))) {
    return { type: "ul", lines };
  }
  if (lines.every((line) => /^\d+[.)]\s+/.test(line))) {
    return { type: "ol", lines };
  }
  return { type: "paragraph", lines };
}

function parseMarkdownBlocks(text: string): MarkdownBlock[] {
  const rawLines = text.replaceAll("\r\n", "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let buffer: string[] = [];

  const flushBuffer = () => {
    if (buffer.length === 0) return;
    blocks.push(parseBlockKind(buffer));
    buffer = [];
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushBuffer();
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushBuffer();
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        lines: [headingMatch[2].trim()],
      });
      continue;
    }

    const isListLine = /^([-*•]|\d+[.)])\s+/.test(trimmed);
    if (buffer.length > 0) {
      const prevLine = buffer[buffer.length - 1] ?? "";
      const prevIsList = /^([-*•]|\d+[.)])\s+/.test(prevLine);
      if (isListLine !== prevIsList && !prevLine.includes("|")) {
        flushBuffer();
      }
    }

    buffer.push(trimmed);
  }

  flushBuffer();
  return blocks;
}

function renderTableBlock(lines: string[], blockKey: string) {
  const headers = splitTableRow(lines[0] ?? "");
  const bodyRows = lines.slice(2).map(splitTableRow);

  return (
    <div
      key={blockKey}
      className="overflow-x-auto rounded-xl border border-border bg-background"
    >
      <table className="w-full border-collapse text-left text-xs">
        <thead className="bg-muted/60">
          <tr>
            {headers.map((head, hIdx) => (
              <th
                key={`${blockKey}-th-${hIdx}`}
                className="border-b border-border px-3 py-2 font-semibold text-foreground"
              >
                {renderInlineMarkdown(head, `${blockKey}-th-${hIdx}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((cells, rIdx) => (
            <tr
              key={`${blockKey}-tr-${rIdx}`}
              className="border-b border-border/60 last:border-b-0"
            >
              {cells.map((cell, cIdx) => (
                <td
                  key={`${blockKey}-td-${rIdx}-${cIdx}`}
                  className="px-3 py-2 align-top text-foreground"
                >
                  {renderInlineMarkdown(cell, `${blockKey}-td-${rIdx}-${cIdx}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface MarkdownAnswerProps {
  readonly content: string;
}

export function MarkdownAnswer({ content }: MarkdownAnswerProps) {
  const blocks = parseMarkdownBlocks(content);
  if (blocks.length === 0) return null;

  return (
    <div className="grid min-w-0 gap-2.5 text-sm leading-6 text-foreground">
      {blocks.map((block, bIdx) => {
        const key = `md-${bIdx}-${block.type}`;
        if (block.type === "heading") {
          return (
            <h3
              key={key}
              className="font-display pt-1 text-sm font-bold text-primary"
            >
              {renderInlineMarkdown(block.lines[0] ?? "", key)}
            </h3>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={key} className="grid list-disc gap-1 pl-5">
              {block.lines.map((line, lIdx) => (
                <li key={`${key}-li-${lIdx}`} className="break-words">
                  {renderInlineMarkdown(
                    line.replace(/^[-*•]\s+/, ""),
                    `${key}-li-${lIdx}`,
                  )}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "ol") {
          return (
            <ol key={key} className="grid list-decimal gap-1 pl-5">
              {block.lines.map((line, lIdx) => (
                <li key={`${key}-ol-${lIdx}`} className="break-words">
                  {renderInlineMarkdown(
                    line.replace(/^\d+[.)]\s+/, ""),
                    `${key}-ol-${lIdx}`,
                  )}
                </li>
              ))}
            </ol>
          );
        }
        if (block.type === "table") {
          return renderTableBlock(block.lines, key);
        }
        return (
          <p key={key} className="whitespace-pre-line break-words">
            {renderInlineMarkdown(block.lines.join("\n"), key)}
          </p>
        );
      })}
    </div>
  );
}
