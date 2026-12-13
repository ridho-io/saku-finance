import { memo } from 'react';
import {
  parseChatMarkdownBlocks,
  type ChatInlineSegment,
} from '../../utils/chatFormatting';

interface KiraMessageContentProps {
  text: string;
}

function renderInlineSegments(segments: ChatInlineSegment[], keyPrefix: string) {
  return segments.map((seg, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (seg.type === 'bold') {
      return (
        <strong key={key} className="font-bold text-white">
          {seg.text}
        </strong>
      );
    }
    if (seg.type === 'italic') {
      return (
        <em key={key} className="italic text-[#D8DEC8]">
          {seg.text}
        </em>
      );
    }
    if (seg.type === 'code') {
      return (
        <code
          key={key}
          className="rounded-md bg-white/[0.1] px-1.5 py-0.5 font-mono text-[12px] text-saku-lime"
        >
          {seg.text}
        </code>
      );
    }
    return <span key={key}>{seg.text}</span>;
  });
}

export const KiraMessageContent = memo(function KiraMessageContent({
  text,
}: KiraMessageContentProps) {
  const blocks = parseChatMarkdownBlocks(text);

  if (blocks.length === 0) {
    return <p className="text-[14px] leading-relaxed text-white/95">{text}</p>;
  }

  return (
    <div className="space-y-2.5 text-[14px] leading-[1.6] text-[#EEF1E8]">
      {blocks.map((block, bIdx) => {
        if (block.type === 'divider') {
          return <hr key={`div-${bIdx}`} className="my-2 border-white/[0.08]" />;
        }

        if (block.type === 'heading') {
          return (
            <p
              key={`h-${bIdx}`}
              className="pt-0.5 text-[14px] font-extrabold tracking-tight text-white"
            >
              {renderInlineSegments(block.segments, `h-${bIdx}`)}
            </p>
          );
        }

        if (block.type === 'bullet') {
          return (
            <ul key={`ul-${bIdx}`} className="space-y-1.5 pl-0.5">
              {block.items.map((itemSegments, iIdx) => (
                <li key={`li-${bIdx}-${iIdx}`} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-saku-lime"
                  />
                  <span className="min-w-0 flex-1 leading-[1.55]">
                    {renderInlineSegments(itemSegments, `ul-${bIdx}-${iIdx}`)}
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ordered') {
          return (
            <ol key={`ol-${bIdx}`} className="space-y-1.5 pl-0.5">
              {block.items.map((itemSegments, iIdx) => (
                <li key={`oli-${bIdx}-${iIdx}`} className="flex items-start gap-2.5">
                  <span className="mt-[1px] min-w-[18px] shrink-0 text-[12px] font-extrabold tabular-nums text-saku-lime">
                    {block.start + iIdx}.
                  </span>
                  <span className="min-w-0 flex-1 leading-[1.55]">
                    {renderInlineSegments(itemSegments, `ol-${bIdx}-${iIdx}`)}
                  </span>
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={`p-${bIdx}`} className="whitespace-pre-line leading-[1.6]">
            {renderInlineSegments(block.segments, `p-${bIdx}`)}
          </p>
        );
      })}
    </div>
  );
});
