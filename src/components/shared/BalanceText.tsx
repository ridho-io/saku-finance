import type { AppSettings } from '../../types/finance';
import { splitBalanceDisplayParts } from '../../utils/formatters';

interface BalanceTextProps {
  amount: number;
  currency?: AppSettings['currency'];
  leadClassName?: string;
  mutedThousandsClassName?: string;
  decimalsClassName?: string;
}

export function BalanceText({
  amount,
  currency,
  leadClassName = 'text-[1.09em] font-extrabold tracking-[-0.025em]',
  mutedThousandsClassName,
  decimalsClassName,
}: BalanceTextProps) {
  const parts = splitBalanceDisplayParts(amount, currency);

  return (
    <>
      {parts.prefix && <span>{parts.prefix}</span>}
      {parts.leadDigits && <span className={leadClassName}>{parts.leadDigits}</span>}
      {parts.restMain && <span>{parts.restMain}</span>}
      {parts.mutedThousands && (
        <span className={mutedThousandsClassName}>{parts.mutedThousands}</span>
      )}
      {parts.decimals && <span className={decimalsClassName}>{parts.decimals}</span>}
    </>
  );
}
