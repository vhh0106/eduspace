'use client';

import React from 'react';
import katex from 'katex';
import { renderMathForWordExport } from '@/modules/eduai/mathRenderer';

/**
 * Safe Markdown + KaTeX math renderer for AI-generated Vietnamese lesson plans,
 * CV 7991 exams, matrices, specifications, and teacher documents.
 */
function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Matches **bold**, `code`, or inline math $...$
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\$[^$\n]+?\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-bold text-ink">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-primary dark:bg-slate-800"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('$') && raw.endsWith('$')) {
      const formula = raw.slice(1, -1).trim();
      if (!formula || /^\d+(\s*USD|\s*VND|\s*đồng)?$/i.test(formula)) {
        tokens.push(raw);
      } else {
        try {
          const html = katex.renderToString(formula, {
            displayMode: false,
            throwOnError: false,
            strict: false,
          });
          tokens.push(
            <span
              key={key++}
              className="mx-0.5 inline-block align-middle"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          tokens.push(raw);
        }
      }
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function MarkdownView({
  content,
  className = '',
}: {
  content: string;
  className?: string;
}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Display math block $$ ... $$
    if (trimmed.startsWith('$$')) {
      let mathLines: string[] = [];
      if (trimmed.endsWith('$$') && trimmed.length > 4) {
        mathLines = [trimmed.slice(2, -2).trim()];
        i++;
      } else {
        mathLines.push(trimmed.slice(2));
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          mathLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) {
          mathLines.push(lines[i].trim().slice(0, -2));
          i++;
        }
      }
      const formula = mathLines.join('\n').trim();
      let html = '';
      try {
        html = katex.renderToString(formula, { displayMode: true, throwOnError: false, strict: false });
      } catch {
        html = formula;
      }
      blocks.push(
        <div
          key={`math-${i}`}
          className="my-2 overflow-x-auto py-1 text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3 key={i} className="mt-4 mb-1.5 font-display text-base font-bold text-ink">
          {renderInline(trimmed.slice(4))}
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2 key={i} className="mt-5 mb-2 border-b border-border pb-1 font-display text-lg font-extrabold text-primary">
          {renderInline(trimmed.slice(3))}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h1 key={i} className="mt-2 mb-3 font-display text-xl font-extrabold text-ink">
          {renderInline(trimmed.slice(2))}
        </h1>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={i}
          className="my-2 border-l-4 border-primary/50 bg-indigo-50/40 px-3.5 py-2 text-xs italic text-muted dark:bg-indigo-950/30"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>
      );
      i++;
      continue;
    }

    // Markdown Table
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const rows = tableLines
        .filter((l) => !/^\|[\s:|-]+\|$/.test(l))
        .map((l) =>
          l
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim())
        );

      if (rows.length > 0) {
        const [header, ...body] = rows;
        blocks.push(
          <div key={`tbl-${i}`} className="my-3 overflow-x-auto rounded-xl border border-border">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-slate-100/90 dark:bg-slate-800/80">
                <tr>
                  {header.map((cell, ci) => (
                    <th key={ci} className="border-b border-border px-3 py-2 font-bold text-ink">
                      {renderInline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {body.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 align-top text-ink/90">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-2 list-disc space-y-1 pl-5 text-sm text-ink/90">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-2 list-decimal space-y-1 pl-5 text-sm text-ink/90">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={i} className="my-4 border-border" />);
      i++;
      continue;
    }

    // Paragraph
    blocks.push(
      <p key={i} className="my-1.5 text-sm leading-relaxed text-ink/90">
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }

  return <div className={`space-y-1 ${className}`}>{blocks}</div>;
}

/**
 * Converts Markdown (including tables & LaTeX math) into clean Microsoft Word (.doc) HTML
 * with Times New Roman 13pt, real bordered tables, and Cambria Math formulas.
 */
export function markdownToWordHtml(markdown: string, title: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;

  const formatLine = (s: string) => {
    const escaped = s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const withMath = renderMathForWordExport(escaped);
    return withMath
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;padding:1px 4px;">$1</code>');
  };

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tblLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tblLines.push(lines[i].trim());
        i++;
      }
      const rows = tblLines
        .filter((l) => !/^\|[\s:|-]+\|$/.test(l))
        .map((l) =>
          l
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim())
        );
      if (rows.length > 0) {
        const [hdr, ...body] = rows;
        out.push(
          `<table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;margin:10pt 0;font-size:11.5pt;"><thead><tr style="background:#eef2ff;">${hdr
            .map((c) => `<th style="border:1px solid #475569;text-align:left;">${formatLine(c)}</th>`)
            .join('')}</tr></thead><tbody>${body
            .map(
              (r) =>
                `<tr>${r
                  .map((c) => `<td style="border:1px solid #94a3b8;vertical-align:top;">${formatLine(c)}</td>`)
                  .join('')}</tr>`
            )
            .join('')}</tbody></table>`
        );
      }
      continue;
    }

    if (trimmed.startsWith('### ')) {
      out.push(`<h3>${formatLine(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith('## ')) {
      out.push(`<h2>${formatLine(trimmed.slice(3))}</h2>`);
    } else if (trimmed.startsWith('# ')) {
      out.push(`<h1>${formatLine(trimmed.slice(2))}</h1>`);
    } else if (/^[-*•]\s+/.test(trimmed)) {
      out.push(`<p style="margin:3pt 0 3pt 18pt;">• ${formatLine(trimmed.replace(/^[-*•]\s+/, ''))}</p>`);
    } else {
      out.push(`<p style="margin:4pt 0;">${formatLine(trimmed)}</p>`);
    }
    i++;
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:"Times New Roman",serif;font-size:13pt;line-height:1.5;color:#111}h1{font-size:16pt;color:#1e1b4b;text-align:center;margin:8pt 0}h2{font-size:14pt;color:#312e81;margin:12pt 0 6pt}h3{font-size:13pt;color:#4338ca;margin:10pt 0 4pt}</style></head><body>${out.join('\n')}</body></html>`;
}
