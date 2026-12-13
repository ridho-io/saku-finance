import { useCallback, useRef, useState } from 'react';

interface PatternPadProps {
  onComplete: (pattern: number[]) => void;
  error?: boolean;
  success?: boolean;
  isLightSurface?: boolean;
  disabled?: boolean;
  testIdPrefix?: string;
}

const NODE_COORDS: Array<{ x: number; y: number }> = [
  { x: 42, y: 42 },
  { x: 120, y: 42 },
  { x: 198, y: 42 },
  { x: 42, y: 120 },
  { x: 120, y: 120 },
  { x: 198, y: 120 },
  { x: 42, y: 198 },
  { x: 120, y: 198 },
  { x: 198, y: 198 },
];

export function PatternPad({
  onComplete,
  error = false,
  success = false,
  isLightSurface = false,
  disabled = false,
  testIdPrefix = 'pattern-pad',
}: PatternPadProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sequence, setSequence] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);

  const sequenceRef = useRef<number[]>([]);
  sequenceRef.current = sequence;

  const toSvgCoord = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * 240,
      y: ((clientY - rect.top) / rect.height) * 240,
    };
  }, []);

  const findHitNode = (pt: { x: number; y: number }): number | null => {
    for (let i = 0; i < NODE_COORDS.length; i++) {
      const dx = pt.x - NODE_COORDS[i].x;
      const dy = pt.y - NODE_COORDS[i].y;
      if (dx * dx + dy * dy <= 28 * 28) {
        return i;
      }
    }
    return null;
  };

  const commitSequence = (seq: number[]) => {
    setIsDrawing(false);
    setPointerPos(null);
    if (seq.length > 0) {
      onComplete(seq);
      window.setTimeout(() => {
        setSequence([]);
      }, 220);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const pt = toSvgCoord(e.clientX, e.clientY);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const hit = findHitNode(pt);
    const initial = hit !== null ? [hit] : [];
    setSequence(initial);
    setPointerPos(pt);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawing || disabled) return;
    const pt = toSvgCoord(e.clientX, e.clientY);
    if (!pt) return;
    setPointerPos(pt);
    const hit = findHitNode(pt);
    if (hit !== null && !sequenceRef.current.includes(hit)) {
      setSequence((prev) => (prev.includes(hit) ? prev : [...prev, hit]));
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    commitSequence(sequenceRef.current);
  };

  const strokeColor = error
    ? '#F26D6D'
    : success
      ? '#22C55E'
      : isLightSurface
        ? '#0E1109'
        : '#D2FC2B';

  const polylinePoints = sequence.map((idx) => `${NODE_COORDS[idx].x},${NODE_COORDS[idx].y}`).join(' ');
  const lastNode = sequence.length > 0 ? NODE_COORDS[sequence[sequence.length - 1]] : null;

  return (
    <div className="flex flex-col items-center">
      <div
        ref={containerRef}
        data-testid={testIdPrefix}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative h-60 w-60 touch-none select-none rounded-[28px] border ${
          isLightSurface
            ? 'border-black/[0.08] bg-[#F4F5F2]'
            : 'border-white/12 bg-white/[0.04]'
        }`}
      >
        <svg viewBox="0 0 240 240" className="h-full w-full">
          {sequence.length >= 2 && (
            <polyline
              points={polylinePoints}
              fill="none"
              stroke={strokeColor}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.88"
            />
          )}
          {isDrawing && lastNode && pointerPos && (
            <line
              x1={lastNode.x}
              y1={lastNode.y}
              x2={pointerPos.x}
              y2={pointerPos.y}
              stroke={strokeColor}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeOpacity="0.45"
            />
          )}

          {NODE_COORDS.map((node, idx) => {
            const active = sequence.includes(idx);
            const ringStroke = active
              ? strokeColor
              : isLightSurface
                ? 'rgba(14,17,9,0.16)'
                : 'rgba(255,255,255,0.22)';
            const dotFill = active
              ? strokeColor
              : isLightSurface
                ? 'rgba(14,17,9,0.28)'
                : 'rgba(255,255,255,0.35)';

            return (
              <g key={idx}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={active ? 18 : 13}
                  fill={active ? `${strokeColor}22` : 'transparent'}
                  stroke={ringStroke}
                  strokeWidth={active ? 2 : 1.5}
                />
                <circle cx={node.x} cy={node.y} r={active ? 6.5 : 5} fill={dotFill} />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
