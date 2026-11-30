import React from 'react';

/**
 * Small, dependency-free Markdown renderer for AI replies.
 * Supports headings (#, ##, ###), bullet lists (-, *, •), numbered lists,
 * **bold**, *italic*, `code` and paragraphs. Renders React elements only,
 * never raw HTML, so model output cannot inject markup.
 */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // **bold**, *italic* / _italic_, `code`
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let i = 0;
  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0;
    if (idx > last) nodes.push(text.slice(last, idx));
    const tok = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (tok.startsWith('**')) {
      nodes.push(<strong key={key} className="font-bold text-white">{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith('`')) {
      nodes.push(<code key={key} className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[0.92em]">{tok.slice(1, -1)}</code>);
    } else {
      nodes.push(<em key={key} className="italic">{tok.slice(1, -1)}</em>);
    }
    last = idx + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

type Block =
  | { kind: 'h'; level: number; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'p'; lines: string[] };

function parseBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: 'p', lines: para });
    para = [];
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    const ul = /^\s*(?:[-*•])\s+(.*)$/.exec(line);
    const ol = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
    if (!line.trim()) {
      flush();
    } else if (h) {
      flush();
      blocks.push({ kind: 'h', level: h[1].length, text: h[2] });
    } else if (ul) {
      flush();
      const prev = blocks[blocks.length - 1];
      if (prev?.kind === 'ul') prev.items.push(ul[1]);
      else blocks.push({ kind: 'ul', items: [ul[1]] });
    } else if (ol) {
      flush();
      const prev = blocks[blocks.length - 1];
      if (prev?.kind === 'ol') prev.items.push(ol[2]);
      else blocks.push({ kind: 'ol', items: [ol[2]] });
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
}

export const MarkdownText: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  const blocks = parseBlocks(text || '');
  return (
    <div className={`space-y-2 ${className || ''}`}>
      {blocks.map((b, bi) => {
        const k = `b${bi}`;
        if (b.kind === 'h') {
          const cls = b.level === 1 ? 'text-base font-black text-white' : b.level === 2 ? 'text-sm font-bold text-cyan-300' : 'text-sm font-semibold text-slate-100';
          return <div key={k} className={`${cls} pt-1`}>{renderInline(b.text, k)}</div>;
        }
        if (b.kind === 'ul') {
          return (
            <ul key={k} className="list-disc pl-5 space-y-1 marker:text-cyan-500">
              {b.items.map((it, ii) => <li key={`${k}-${ii}`}>{renderInline(it, `${k}-${ii}`)}</li>)}
            </ul>
          );
        }
        if (b.kind === 'ol') {
          return (
            <ol key={k} className="list-decimal pl-5 space-y-1 marker:text-cyan-500">
              {b.items.map((it, ii) => <li key={`${k}-${ii}`}>{renderInline(it, `${k}-${ii}`)}</li>)}
            </ol>
          );
        }
        return (
          <p key={k}>
            {b.lines.map((ln, li) => (
              <React.Fragment key={`${k}-${li}`}>
                {li > 0 && <br />}
                {renderInline(ln, `${k}-${li}`)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
};
