import { useEffect } from 'react';
import { Platform } from 'react-native';

type Direction = 'up' | 'down' | 'left' | 'right';

function getFocusableElements(): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-tv-focusable="true"]')
  );
  return nodes.filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && !el.hasAttribute('disabled');
  });
}

function findNextFocusable(
  current: HTMLElement,
  candidates: HTMLElement[],
  direction: Direction
): HTMLElement | null {
  const origin = current.getBoundingClientRect();
  const ox = origin.left + origin.width / 2;
  const oy = origin.top + origin.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === current) continue;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = cx - ox;
    const dy = cy - oy;

    let primary = 0;
    let secondary = 0;

    if (direction === 'right') {
      if (dx <= 6) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -6) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === 'down') {
      if (dy <= 6) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (direction === 'up') {
      if (dy >= -6) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    // Weight off-axis distance heavily so D-pad stays in the same row/column when possible.
    const score = primary + secondary * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

export function useWebSpatialNav(
  enabled: boolean,
  onQuickAction?: (packageName: string) => void
) {
  useEffect(() => {
    if (Platform.OS !== 'web' || !enabled || typeof window === 'undefined') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (
        (event.key === 'f' || event.key === 'F' || event.key === 'ContextMenu') &&
        onQuickAction
      ) {
        const active = document.activeElement as HTMLElement | null;
        const pkg = active?.getAttribute('data-tv-package');
        if (pkg) {
          event.preventDefault();
          onQuickAction(pkg);
          return;
        }
      }

      let direction: Direction | null = null;
      if (event.key === 'ArrowUp') direction = 'up';
      else if (event.key === 'ArrowDown') direction = 'down';
      else if (event.key === 'ArrowLeft') direction = 'left';
      else if (event.key === 'ArrowRight') direction = 'right';

      if (!direction) return;

      const candidates = getFocusableElements();
      if (candidates.length === 0) return;

      const active = document.activeElement as HTMLElement | null;
      const isActiveFocusable = active && candidates.includes(active);

      event.preventDefault();

      if (!isActiveFocusable) {
        candidates[0].focus();
        candidates[0].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        return;
      }

      const next = findNextFocusable(active, candidates, direction);
      if (next) {
        next.focus();
        next.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onQuickAction]);
}
