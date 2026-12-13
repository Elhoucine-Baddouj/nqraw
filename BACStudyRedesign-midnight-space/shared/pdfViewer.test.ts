import { describe, expect, it } from "vitest";
import { clampPdfZoom, fitPdfZoom, getPdfRenderWindow, initialPdfScroll, scrollForContentAnchor, scrollForZoom, stepPdfZoom, zoomForPinch, zoomForWheel } from "./pdfViewer";

describe("PDF pinch zoom", () => {
  it("opens a new PDF at the full first-page origin", () => {
    expect(initialPdfScroll()).toEqual({ scrollLeft: 0, scrollTop: 0 });
    expect(initialPdfScroll({ scrollLeft: -5, scrollTop: -8 })).toEqual({ scrollLeft: 0, scrollTop: 0 });
  });

  it("keeps only a small nearby-page rendering window", () => {
    expect(getPdfRenderWindow(20, 5, 6, 2)).toEqual([3, 4, 5, 6, 7, 8]);
    expect(getPdfRenderWindow(3, 1, 3, 3)).toEqual([1, 2, 3]);
  });

  it("scales zoom up and down with the finger distance", () => {
    expect(zoomForPinch(1, 100, 150)).toBe(1.5);
    expect(zoomForPinch(1.5, 150, 100)).toBe(1);
  });

  it("keeps zoom within the supported viewer range", () => {
    expect(clampPdfZoom(10)).toBe(2.5);
    expect(clampPdfZoom(0.1)).toBe(0.25);
  });

  it("ignores invalid pinch distances without producing NaN", () => {
    expect(zoomForPinch(1.2, 0, 100)).toBe(1.2);
    expect(zoomForPinch(1.2, Number.NaN, 100)).toBe(1.2);
  });

  it("fits the first page to the available device width", () => {
    expect(fitPdfZoom(1000, 500)).toBe(0.464);
    expect(fitPdfZoom(1000, 2000)).toBe(1.964);
    expect(stepPdfZoom(0.62, -1)).toBe(0.5);
    expect(stepPdfZoom(0.5, -1)).toBe(0.25);
  });

  it("keeps the content beneath the zoom anchor stationary", () => {
    expect(scrollForZoom({
      scrollLeft: 120,
      scrollTop: 240,
      viewportLeft: 10,
      viewportTop: 20,
      anchorX: 260,
      anchorY: 320,
      startZoom: 1,
      nextZoom: 1.5,
    })).toEqual({ scrollLeft: 305, scrollTop: 510 });
  });

  it("uses a continuous wheel zoom curve", () => {
    expect(zoomForWheel(1, 100)).toBeCloseTo(Math.exp(-0.15), 4);
    expect(zoomForWheel(1, -100)).toBeCloseTo(Math.exp(0.15), 4);
  });

  it("preserves the gesture content point without double-counting scroll", () => {
    expect(scrollForContentAnchor({
      anchorContentX: 340,
      anchorContentY: 620,
      viewportLeft: 10,
      viewportTop: 20,
      anchorX: 260,
      anchorY: 320,
      startZoom: 1,
      nextZoom: 1.5,
    })).toEqual({ scrollLeft: 260, scrollTop: 630 });
  });
});
