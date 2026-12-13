export type ChatInlineSegment =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'code'; text: string };

export type ChatBlock =
  | { type: 'heading'; level: 1 | 2 | 3; segments: ChatInlineSegment[] }
  | { type: 'paragraph'; segments: ChatInlineSegment[] }
  | { type: 'bullet'; items: ChatInlineSegment[][] }
  | { type: 'ordered'; start: number; items: ChatInlineSegment[][] }
  | { type: 'divider' };

const INLINE_TOKEN_RE =
  /(`[^`\n]+`|\*\*[^*\n]+?\*\*|__[^_\n]+?__|\*[^*\n]+?\*|(?<![A-Za-z0-9_])_[^_\n]+?_(?![A-Za-z0-9_]))/g;

function cleanResidualMarkers(raw: string): string {
  // Collapse orphan bold/italic wrappers if an unclosed marker remains, while keeping math/symbols safe
  return raw
    .replace(/\*\*\s*\*\*/g, '')
    .replace(/(^|\s)\*\*(?=\s|$)/g, '$1')
    .replace(/(^|\s)\*(?=\s|$)/g, '$1');
}

export function parseChatInlineSegments(input: string): ChatInlineSegment[] {
  const cleaned = cleanResidualMarkers(input);
  const out: ChatInlineSegment[] = [];
  let lastIndex = 0;

  INLINE_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = INLINE_TOKEN_RE.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      out.push({ type: 'text', text: cleaned.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      out.push({ type: 'code', text: token.slice(1, -1) });
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      const inner = token.slice(2, -2).trim();
      if (inner) out.push({ type: 'bold', text: inner });
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      const inner = token.slice(1, -1).trim();
      if (inner) out.push({ type: 'italic', text: inner });
    } else {
      out.push({ type: 'text', text: token });
    }
    lastIndex = INLINE_TOKEN_RE.lastIndex;
  }

  if (lastIndex < cleaned.length) {
    out.push({ type: 'text', text: cleaned.slice(lastIndex) });
  }

  if (out.length === 0) {
    return [{ type: 'text', text: cleaned }];
  }

  return out;
}

export function parseChatMarkdownBlocks(rawText: string): ChatBlock[] {
  const normalized = (rawText ?? '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: ChatBlock[] = [];

  let paragraphBuf: string[] = [];
  let bulletBuf: string[] = [];
  let orderedBuf: { start: number; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraphBuf.length === 0) return;
    const joined = paragraphBuf.join('\n').trim();
    if (joined) {
      blocks.push({
        type: 'paragraph',
        segments: parseChatInlineSegments(joined),
      });
    }
    paragraphBuf = [];
  };

  const flushBullet = () => {
    if (bulletBuf.length === 0) return;
    blocks.push({
      type: 'bullet',
      items: bulletBuf.map((item) => parseChatInlineSegments(item)),
    });
    bulletBuf = [];
  };

  const flushOrdered = () => {
    if (!orderedBuf || orderedBuf.items.length === 0) return;
    blocks.push({
      type: 'ordered',
      start: orderedBuf.start,
      items: orderedBuf.items.map((item) => parseChatInlineSegments(item)),
    });
    orderedBuf = null;
  };

  const flushAll = () => {
    flushParagraph();
    flushBullet();
    flushOrdered();
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushAll();
      continue;
    }

    // Horizontal divider
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushAll();
      blocks.push({ type: 'divider' });
      continue;
    }

    // Headings (# / ## / ###)
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushAll();
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        segments: parseChatInlineSegments(headingMatch[2].trim()),
      });
      continue;
    }

    // Bullet item: "* ...", "- ...", "• ..."
    const bulletMatch = /^(?:[-*•])\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      flushParagraph();
      flushOrdered();
      bulletBuf.push(bulletMatch[1].trim());
      continue;
    }

    // Numbered item: "1. ..." or "1) ..."
    const orderedMatch = /^(\d{1,2})[.)]\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      flushParagraph();
      flushBullet();
      const num = Number(orderedMatch[1]);
      if (!orderedBuf) {
        orderedBuf = { start: Number.isFinite(num) && num > 0 ? num : 1, items: [] };
      }
      orderedBuf.items.push(orderedMatch[2].trim());
      continue;
    }

    // Plain line: if currently inside a bullet/ordered item and indented, append softly
    if (bulletBuf.length > 0 && /^\s{2,}\S/.test(rawLine)) {
      bulletBuf[bulletBuf.length - 1] = `${bulletBuf[bulletBuf.length - 1]} ${trimmed}`;
      continue;
    }
    if (orderedBuf && orderedBuf.items.length > 0 && /^\s{2,}\S/.test(rawLine)) {
      const idx = orderedBuf.items.length - 1;
      orderedBuf.items[idx] = `${orderedBuf.items[idx]} ${trimmed}`;
      continue;
    }

    flushBullet();
    flushOrdered();
    paragraphBuf.push(trimmed);
  }

  flushAll();
  return blocks;
}
