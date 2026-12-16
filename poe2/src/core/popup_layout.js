/**
 * Pure smart cursor-relative positioning for the floating Ctrl+C appraisal popup.
 * Keeps inventory (right), vendor/stash (left), boss bar (top), and globes/skills (bottom) clear.
 */

function clamp(val, min, max) {
  if (max < min) return min;
  return Math.max(min, Math.min(max, val));
}

function scaleAxis(pos, sourceSize, targetSize) {
  return sourceSize > 0 ? (pos * targetSize) / sourceSize : pos;
}

export function computeSmartPopupPos({
  cursorX = 960,
  cursorY = 400,
  screenW = 1920,
  screenH = 1080,
  viewportW = screenW,
  viewportH = screenH,
  popupW = 400,
  popupH = 180,
} = {}) {
  const margin = 16;
  const gap = 24;
  const topSafe = 72;
  const bottomOrbReserve = 220;

  const targetW = viewportW || screenW;
  const targetH = viewportH || screenH;
  const mappedX = scaleAxis(cursorX, screenW, targetW);
  const mappedY = scaleAxis(cursorY, screenH, targetH);

  const isRightHalf = mappedX > targetW * 0.52;
  const rawLeft = isRightHalf ? mappedX - popupW - gap : mappedX + gap;
  const left = clamp(Math.round(rawLeft), margin, targetW - popupW - margin);
  const top = clamp(Math.round(mappedY), topSafe, targetH - popupH - bottomOrbReserve);

  return { left, top };
}
