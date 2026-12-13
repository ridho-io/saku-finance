import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import type { AppSettings } from '../../types/finance';

interface OfflineIndicatorProps {
  language?: AppSettings['language'];
}

export function OfflineIndicator({ language = 'Indonesia' }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  const isEn = language === 'English';

  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className="pointer-events-none fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#1C2016]/95 px-3.5 py-1.5 text-[11px] font-semibold text-amber-300 shadow-lg ring-1 ring-amber-400/35 backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
      <span className="whitespace-nowrap">
        {isEn
          ? 'Offline Mode — Saved data & quick entry stay active'
          : 'Mode Offline — Data lokal & catat cepat tetap aktif'}
      </span>
    </div>
  );
}
