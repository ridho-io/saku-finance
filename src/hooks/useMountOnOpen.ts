import { useEffect, useState } from 'react';

/**
 * Delays mounting heavy lazy modals until their first open, then keeps them
 * mounted so AnimatePresence exit animations complete smoothly without re-suspending.
 */
export function useMountOnOpen(isOpen: boolean): boolean {
  const [hasMounted, setHasMounted] = useState(isOpen);

  useEffect(() => {
    if (isOpen && !hasMounted) {
      setHasMounted(true);
    }
  }, [isOpen, hasMounted]);

  return isOpen || hasMounted;
}
