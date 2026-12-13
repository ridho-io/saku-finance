interface PixelDragonMascotProps {
  level?: number;
  size?: number;
  className?: string;
}

export function PixelDragonMascot({
  level = 2,
  size = 148,
  className = '',
}: PixelDragonMascotProps) {
  const accentHorn = level >= 4 ? '#FACC15' : 'var(--color-saku-lime)';
  const accentShade = level >= 4 ? '#CA8A04' : 'var(--saku-accent-light-ink)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 34"
      fill="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Left & Right Horns */}
      <rect x="7" y="2" width="2" height="2" fill={accentHorn} />
      <rect x="8" y="4" width="3" height="3" fill={accentHorn} />
      <rect x="9" y="6" width="2" height="2" fill={accentShade} />

      <rect x="23" y="2" width="2" height="2" fill={accentHorn} />
      <rect x="21" y="4" width="3" height="3" fill={accentHorn} />
      <rect x="21" y="6" width="2" height="2" fill={accentShade} />

      {/* Crown sparkle for Level 4 */}
      {level >= 4 && (
        <>
          <rect x="14" y="1" width="4" height="2" fill="#FACC15" />
          <rect x="15" y="3" width="2" height="2" fill="#FEF08A" />
        </>
      )}

      {/* Dragon Head Silhouette */}
      <rect x="10" y="6" width="12" height="2" fill="#1F241D" />
      <rect x="8" y="8" width="16" height="3" fill="#1F241D" />
      <rect x="7" y="11" width="18" height="6" fill="#262C23" />
      <rect x="11" y="8" width="10" height="8" fill="#2E362A" />

      {/* Forehead subtle crack / mark */}
      <rect x="15" y="7" width="1" height="2" fill={accentShade} />

      {/* Ears / Side fins */}
      <rect x="6" y="10" width="2" height="2" fill="#3B4237" />
      <rect x="24" y="10" width="2" height="2" fill="#3B4237" />

      {/* Eyes */}
      <rect x="10" y="11" width="3" height="3" fill="#0B0D0A" />
      <rect x="10" y="11" width="1" height="1" fill="#FFFFFF" />
      <rect x="12" y="13" width="1" height="1" fill={accentHorn} />

      <rect x="19" y="11" width="3" height="3" fill="#0B0D0A" />
      <rect x="19" y="11" width="1" height="1" fill="#FFFFFF" />
      <rect x="21" y="13" width="1" height="1" fill={accentHorn} />

      {/* Cute Cheeks & Snout */}
      <rect x="9" y="14" width="2" height="1" fill="#F27D7D" />
      <rect x="21" y="14" width="2" height="1" fill="#F27D7D" />
      <rect x="14" y="14" width="4" height="2" fill="#3A4336" />
      <rect x="14" y="14" width="1" height="1" fill="#0B0D0A" />
      <rect x="17" y="14" width="1" height="1" fill="#0B0D0A" />

      {/* Tiny claws gripping the egg */}
      <rect x="10" y="16" width="2" height="2" fill="#3F483B" />
      <rect x="20" y="16" width="2" height="2" fill="#3F483B" />

      {/* Cracked Zig-Zag Lime Rim */}
      <rect x="6" y="17" width="2" height="1" fill={accentHorn} />
      <rect x="8" y="18" width="2" height="1" fill={accentHorn} />
      <rect x="10" y="17" width="2" height="1" fill={accentHorn} />
      <rect x="12" y="18" width="2" height="1" fill={accentHorn} />
      <rect x="14" y="17" width="2" height="1" fill={accentHorn} />
      <rect x="16" y="18" width="2" height="1" fill={accentHorn} />
      <rect x="18" y="17" width="2" height="1" fill={accentHorn} />
      <rect x="20" y="18" width="2" height="1" fill={accentHorn} />
      <rect x="22" y="17" width="2" height="1" fill={accentHorn} />
      <rect x="24" y="18" width="2" height="1" fill={accentHorn} />

      {/* Egg Shell Body */}
      <rect x="6" y="18" width="2" height="8" fill="#2A2E28" />
      <rect x="8" y="19" width="16" height="9" fill="#343831" />
      <rect x="24" y="19" width="2" height="7" fill="#2A2E28" />
      <rect x="8" y="28" width="16" height="2" fill="#2A2E28" />
      <rect x="10" y="30" width="12" height="2" fill="#232621" />
      <rect x="12" y="32" width="8" height="1" fill="#1B1E1A" />

      {/* Egg Lime Dots */}
      <rect x="10" y="21" width="2" height="1" fill={accentHorn} />
      <rect x="19" y="20" width="2" height="1" fill={accentHorn} />
      <rect x="14" y="24" width="2" height="1" fill={accentHorn} />
      <rect x="21" y="25" width="2" height="1" fill={accentHorn} />
      <rect x="10" y="26" width="2" height="1" fill={accentHorn} />
      <rect x="17" y="28" width="2" height="1" fill={accentHorn} />
    </svg>
  );
}
