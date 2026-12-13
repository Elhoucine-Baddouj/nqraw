export const PDF_ZOOM_MIN = 0.25;
export const PDF_ZOOM_MAX = 2.5;

export function initialPdfScroll(saved?: { scrollLeft: number; scrollTop: number }) {
  return saved
    ? { scrollLeft: Math.max(0, saved.scrollLeft), scrollTop: Math.max(0, saved.scrollTop) }
    : { scrollLeft: 0, scrollTop: 0 };
}

export function getPdfRenderWindow(pageCount: number, firstVisiblePage: number, lastVisiblePage: number, overscanPages = 2) {
  const count = Math.max(0, Math.floor(pageCount));
  if (!count) return [];
  const overscan = Math.max(0, Math.floor(overscanPages));
  const first = Math.max(1, Math.floor(firstVisiblePage) - overscan);
  const last = Math.min(count, Math.ceil(lastVisiblePage) + overscan);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);
}

export function clampPdfZoom(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(PDF_ZOOM_MAX, Math.max(PDF_ZOOM_MIN, Number(value.toFixed(4))));
}

export function zoomForPinch(startZoom: number, startDistance: number, currentDistance: number): number {
  if (!Number.isFinite(startZoom) || !Number.isFinite(startDistance) || !Number.isFinite(currentDistance) || startDistance <= 0) {
    return clampPdfZoom(startZoom);
  }
  return clampPdfZoom(startZoom * (currentDistance / startDistance));
}

export function zoomForWheel(startZoom: number, deltaY: number): number {
  if (!Number.isFinite(startZoom) || !Number.isFinite(deltaY)) return clampPdfZoom(startZoom);
  return clampPdfZoom(startZoom * Math.exp(-deltaY * 0.0015));
}

export function fitPdfZoom(pageWidth: number, availableWidth: number, horizontalPadding = 36): number {
  if (!Number.isFinite(pageWidth) || pageWidth <= 0 || !Number.isFinite(availableWidth)) return 1;
  return clampPdfZoom((availableWidth - horizontalPadding) / pageWidth);
}

export function stepPdfZoom(value: number, direction: -1 | 1): number {
  const current = clampPdfZoom(value);
  const step = direction < 0 ? Math.floor((current - 0.001) * 4) / 4 : Math.ceil((current + 0.001) * 4) / 4;
  return clampPdfZoom(step);
}

export function scrollForZoom({
  scrollLeft,
  scrollTop,
  viewportLeft,
  viewportTop,
  anchorX,
  anchorY,
  startZoom,
  nextZoom,
}: {
  scrollLeft: number;
  scrollTop: number;
  viewportLeft: number;
  viewportTop: number;
  anchorX: number;
  anchorY: number;
  startZoom: number;
  nextZoom: number;
}) {
  if (!Number.isFinite(startZoom) || startZoom <= 0 || !Number.isFinite(nextZoom)) {
    return { scrollLeft, scrollTop };
  }
  const ratio = nextZoom / startZoom;
  const contentX = scrollLeft + anchorX - viewportLeft;
  const contentY = scrollTop + anchorY - viewportTop;
  return {
    scrollLeft: contentX * ratio - (anchorX - viewportLeft),
    scrollTop: contentY * ratio - (anchorY - viewportTop),
  };
}

export function scrollForContentAnchor({
  anchorContentX,
  anchorContentY,
  viewportLeft,
  viewportTop,
  anchorX,
  anchorY,
  startZoom,
  nextZoom,
}: {
  anchorContentX: number;
  anchorContentY: number;
  viewportLeft: number;
  viewportTop: number;
  anchorX: number;
  anchorY: number;
  startZoom: number;
  nextZoom: number;
}) {
  if (!Number.isFinite(startZoom) || startZoom <= 0 || !Number.isFinite(nextZoom)) {
    return { scrollLeft: 0, scrollTop: 0 };
  }
  const ratio = nextZoom / startZoom;
  return {
    scrollLeft: anchorContentX * ratio - (anchorX - viewportLeft),
    scrollTop: anchorContentY * ratio - (anchorY - viewportTop),
  };
}
