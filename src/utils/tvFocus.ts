export type NavDirection = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

/**
 * Spatial geometric DPAD navigator built for physical Android TV remotes and keyboards.
 * Finds the nearest visible focusable element in the requested direction inside
 * the active scope (e.g., open dialog drawer or main launcher shell).
 */
export function moveSpatialFocus(
  direction: NavDirection,
  scope: HTMLElement | Document = document,
): HTMLElement | null {
  const selector =
    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const candidates = Array.from(scope.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => {
      if (el.getAttribute('aria-hidden') === 'true') return false;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      const style = window.getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') return false;
      return true;
    },
  );

  if (candidates.length === 0) return null;

  const active = document.activeElement as HTMLElement | null;
  if (!active || !candidates.includes(active)) {
    const preferred =
      candidates.find((el) => el.dataset.tvDefault === 'true') ?? candidates[0];
    preferred.focus({preventScroll: true});
    preferred.scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'nearest'});
    return preferred;
  }

  const from = active.getBoundingClientRect();
  const fromCx = from.left + from.width / 2;
  const fromCy = from.top + from.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === active) continue;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const dx = cx - fromCx;
    const dy = cy - fromCy;

    let primary = 0;
    let secondary = 0;

    if (direction === 'ArrowRight') {
      if (dx <= 6) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === 'ArrowLeft') {
      if (dx >= -6) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === 'ArrowDown') {
      if (dy <= 6) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (direction === 'ArrowUp') {
      if (dy >= -6) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    // Strongly prefer elements aligned along the travel axis for predictable TV DPAD feel
    const overlapBonus =
      direction === 'ArrowLeft' || direction === 'ArrowRight'
        ? rect.bottom > from.top && rect.top < from.bottom
          ? 0.55
          : 1.65
        : rect.right > from.left && rect.left < from.right
          ? 0.55
          : 1.65;

    const score = (primary + secondary * 2.15) * overlapBonus;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  if (best) {
    best.focus({preventScroll: true});
    best.scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'nearest'});
  }

  return best;
}
