import { memo, useId } from 'react';

interface SubtleTopBackdropProps {
  isLight?: boolean;
}

/**
 * Fine flowing contour lines + soft accent light reflection for top canvases.
 * Respects active accent color dynamically via `--color-saku-lime` & `--saku-accent-rgb`.
 */
export const SubtleTopBackdrop = memo(function SubtleTopBackdrop({
  isLight = false,
}: SubtleTopBackdropProps) {
  const uid = useId().replace(/:/g, '');
  const lineGradMain = `saku-top-line-main-${uid}`;
  const lineGradSoft = `saku-top-line-soft-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="saku-ambient-backdrop pointer-events-none fixed inset-x-0 top-0 h-[360px] overflow-hidden transform-gpu transition-opacity duration-200"
      style={{ contain: 'layout style paint' }}
    >
      {/* Soft ambient accent light reflection */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(64% 58% at 86% 6%, rgba(var(--saku-accent-rgb), 0.18) 0%, rgba(var(--saku-accent-rgb), 0.06) 48%, transparent 78%), radial-gradient(50% 45% at 14% 0%, rgba(var(--saku-accent-rgb), 0.08) 0%, transparent 70%)'
            : 'radial-gradient(64% 58% at 86% 6%, rgba(var(--saku-accent-rgb), 0.16) 0%, rgba(var(--saku-accent-rgb), 0.05) 48%, transparent 78%), radial-gradient(50% 45% at 14% 0%, rgba(var(--saku-accent-rgb), 0.06) 0%, transparent 70%)',
        }}
      />

      {/* Delicate hairline contour curves */}
      <svg
        viewBox="0 0 400 360"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id={lineGradMain} x1="15%" y1="95%" x2="95%" y2="5%">
            <stop
              offset="0%"
              stopColor={isLight ? 'var(--saku-accent-light-ink, #5F8200)' : 'var(--color-saku-lime)'}
              stopOpacity="0"
            />
            <stop
              offset="48%"
              stopColor={isLight ? 'var(--saku-accent-light-ink, #5F8200)' : 'var(--color-saku-lime)'}
              stopOpacity={isLight ? 0.2 : 0.17}
            />
            <stop
              offset="85%"
              stopColor={isLight ? 'var(--saku-accent-light-ink, #5F8200)' : 'var(--color-saku-lime)'}
              stopOpacity={isLight ? 0.28 : 0.22}
            />
            <stop
              offset="100%"
              stopColor={isLight ? 'var(--saku-accent-light-ink, #5F8200)' : 'var(--color-saku-lime)'}
              stopOpacity="0"
            />
          </linearGradient>

          <linearGradient id={lineGradSoft} x1="10%" y1="90%" x2="95%" y2="10%">
            <stop
              offset="0%"
              stopColor={isLight ? 'var(--saku-accent-light-ink, #5F8200)' : 'var(--color-saku-lime)'}
              stopOpacity="0"
            />
            <stop
              offset="52%"
              stopColor={isLight ? 'var(--saku-accent-light-ink, #5F8200)' : 'var(--color-saku-lime)'}
              stopOpacity={isLight ? 0.12 : 0.1}
            />
            <stop
              offset="90%"
              stopColor={isLight ? 'var(--saku-accent-light-ink, #5F8200)' : 'var(--color-saku-lime)'}
              stopOpacity={isLight ? 0.16 : 0.14}
            />
            <stop
              offset="100%"
              stopColor={isLight ? 'var(--saku-accent-light-ink, #5F8200)' : 'var(--color-saku-lime)'}
              stopOpacity="0"
            />
          </linearGradient>
        </defs>

        <path
          d="M170 330 C192 225, 250 105, 415 24"
          fill="none"
          stroke={`url(#${lineGradSoft})`}
          strokeWidth="0.8"
        />
        <path
          d="M196 335 C216 232, 270 116, 418 42"
          fill="none"
          stroke={`url(#${lineGradMain})`}
          strokeWidth="0.9"
        />
        <path
          d="M222 338 C242 242, 292 132, 420 62"
          fill="none"
          stroke={`url(#${lineGradMain})`}
          strokeWidth="0.95"
        />
        <path
          d="M248 342 C266 254, 314 148, 422 84"
          fill="none"
          stroke={`url(#${lineGradSoft})`}
          strokeWidth="0.85"
        />
        <path
          d="M276 344 C294 266, 336 168, 424 108"
          fill="none"
          stroke={`url(#${lineGradSoft})`}
          strokeWidth="0.8"
        />
        <path
          d="M306 346 C322 278, 360 192, 426 134"
          fill="none"
          stroke={`url(#${lineGradMain})`}
          strokeWidth="0.8"
        />
        <path
          d="M-20 265 C55 215, 118 232, 185 182 C245 138, 280 58, 342 -12"
          fill="none"
          stroke={`url(#${lineGradSoft})`}
          strokeWidth="0.75"
        />
      </svg>
    </div>
  );
});

interface SubtleCardMotifProps {
  variant?: number;
  isLight?: boolean;
}

const CARD_LINE_SETS: Record<0 | 1 | 2 | 3, string[]> = {
  0: [
    'M120 156 C162 104, 224 58, 326 22',
    'M148 156 C188 108, 246 66, 326 36',
    'M176 156 C214 114, 266 76, 326 50',
    'M206 156 C238 120, 284 88, 326 66',
    'M236 156 C262 128, 298 102, 326 84',
  ],
  1: [
    'M95 156 C152 118, 225 84, 326 42',
    'M126 156 C178 122, 242 92, 326 56',
    'M158 156 C204 126, 260 100, 326 70',
    'M192 156 C230 132, 276 110, 326 86',
    'M224 156 C256 138, 292 120, 326 102',
  ],
  2: [
    'M140 156 C174 96, 232 46, 326 14',
    'M166 156 C198 102, 250 56, 326 28',
    'M194 156 C222 110, 268 68, 326 44',
    'M222 156 C246 118, 286 82, 326 62',
    'M250 156 C270 126, 302 98, 326 82',
  ],
  3: [
    'M108 156 C164 110, 232 76, 326 30',
    'M138 156 C188 114, 250 84, 326 44',
    'M168 156 C214 120, 268 92, 326 60',
    'M198 156 C238 126, 284 102, 326 76',
    'M230 156 C262 134, 298 114, 326 94',
  ],
};

const GLOW_ORIGINS: Record<0 | 1 | 2 | 3, string> = {
  0: '92% 10%',
  1: '86% 18%',
  2: '94% 8%',
  3: '88% 85%',
};

/**
 * Fine curved contour hairlines paired with a soft accent-color light reflection
 * tucked quietly inside summary/hero cards while keeping foreground text crisp.
 */
export const SubtleCardMotif = memo(function SubtleCardMotif({
  variant = 0,
  isLight = false,
}: SubtleCardMotifProps) {
  const uid = useId().replace(/:/g, '');
  const safeVariant = (Math.abs(Math.floor(variant)) % 4) as 0 | 1 | 2 | 3;
  const lineGradId = `saku-card-lines-${safeVariant}-${uid}`;
  const lines = CARD_LINE_SETS[safeVariant];
  const origin = GLOW_ORIGINS[safeVariant];

  return (
    <>
      {/* Soft ambient accent light reflection */}
      <div
        aria-hidden="true"
        className="saku-card-motif pointer-events-none absolute inset-0 z-0 transition-opacity duration-200"
        style={{
          background: isLight
            ? `radial-gradient(72% 72% at ${origin}, rgba(var(--saku-accent-rgb), 0.11) 0%, rgba(var(--saku-accent-rgb), 0.03) 50%, transparent 78%)`
            : `radial-gradient(72% 72% at ${origin}, rgba(var(--saku-accent-rgb), 0.13) 0%, rgba(var(--saku-accent-rgb), 0.035) 52%, transparent 80%)`,
        }}
      />

      {/* Flowing fine contour lines */}
      <svg
        viewBox="0 0 320 150"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="saku-card-motif pointer-events-none absolute inset-0 z-0 h-full w-full transition-opacity duration-200"
      >
        <defs>
          <linearGradient id={lineGradId} x1="15%" y1="95%" x2="98%" y2="5%">
            <stop offset="0%" stopColor="var(--color-saku-lime)" stopOpacity="0" />
            <stop
              offset="52%"
              stopColor="var(--color-saku-lime)"
              stopOpacity={isLight ? 0.14 : 0.16}
            />
            <stop
              offset="88%"
              stopColor="var(--color-saku-lime)"
              stopOpacity={isLight ? 0.2 : 0.24}
            />
            <stop offset="100%" stopColor="var(--color-saku-lime)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {lines.map((d, i) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke={`url(#${lineGradId})`}
            strokeWidth={i === 1 || i === 2 ? '0.9' : '0.75'}
            strokeOpacity={1 - i * 0.12}
          />
        ))}
      </svg>
    </>
  );
});
