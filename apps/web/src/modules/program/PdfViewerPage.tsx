import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { ChevronLeft, ChevronRight, Minus, Plus, Star, Timer, X } from "lucide-react";
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";
import { SUBJECTS, type Subject } from "@bac/shared";
import { getPdfJs } from "./pdfjsSetup";
import { programFileUrl } from "./api";
import { usePdfProgressStore } from "./pdfProgressStore";
import { useFocusStore } from "../focus/focusStore";
import { useSubjectTimeTracker } from "../stats/useStudyTimeTracking";

function isSubject(value: string | null): value is Subject {
  return Boolean(value && (SUBJECTS as readonly string[]).includes(value));
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3.5;
const RENDER_WINDOW = 2;
const DOUBLE_TAP_MS = 320;
const DOUBLE_TAP_DIST_PX = 28;
const FOCUS_MINUTE_OPTIONS = [15, 25, 45];

function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

interface Point {
  x: number;
  y: number;
}

/** Point visé par un geste de zoom, en espace "naturel" (échelle 1) — reste fixe visuellement pendant le zoom. */
function anchorToNaturalSpace(container: HTMLDivElement, anchor: Point, zoom: number): Point {
  const rect = container.getBoundingClientRect();
  return {
    x: (container.scrollLeft + anchor.x - rect.left) / zoom,
    y: (container.scrollTop + anchor.y - rect.top) / zoom,
  };
}

function scrollToKeepAnchor(container: HTMLDivElement, anchor: Point, natural: Point, nextZoom: number) {
  const rect = container.getBoundingClientRect();
  container.scrollLeft = Math.max(0, natural.x * nextZoom - (anchor.x - rect.left));
  container.scrollTop = Math.max(0, natural.y * nextZoom - (anchor.y - rect.top));
}

export function PdfViewerPage() {
  const { fileId } = useParams<{ fileId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const filiere = searchParams.get("filiere") ?? "";
  const name = searchParams.get("name") ?? "Document";
  const subject = isSubject(searchParams.get("subject")) ? (searchParams.get("subject") as Subject) : null;
  useSubjectTimeTracker(subject);

  const containerRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const pageMetaRef = useRef(new Map<number, { width: number; height: number }>());
  const pagePromisesRef = useRef(new Map<number, Promise<PDFPageProxy>>());
  const renderTasksRef = useRef(new Map<number, RenderTask>());
  const renderedZoomRef = useRef(new Map<number, number>());
  const requestRenderRef = useRef<() => void>(() => undefined);
  const zoomRef = useRef(1);
  const restoredScrollRef = useRef(false);
  const pointersRef = useRef(new Map<number, Point>());
  const pinchRef = useRef<{ distance: number; natural: Point; anchor: Point } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const persistFrameRef = useRef<number | null>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [layoutReady, setLayoutReady] = useState(false);
  const [pageInput, setPageInput] = useState("1");
  const [focusPickerOpen, setFocusPickerOpen] = useState(false);
  zoomRef.current = zoom;

  const savedViewState = usePdfProgressStore((s) => (fileId ? s.viewStateByFile[fileId] : undefined));
  const setViewState = usePdfProgressStore((s) => s.setViewState);
  const favoriteFileIds = usePdfProgressStore((s) => s.favoriteFileIds);
  const toggleFavorite = usePdfProgressStore((s) => s.toggleFavorite);
  const recordOpened = usePdfProgressStore((s) => s.recordOpened);
  const startFocus = useFocusStore((s) => s.start);
  const initialViewState = useMemo(() => savedViewState, []); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Chargement du document -------------------------------------------------

  useEffect(() => {
    if (!fileId || !filiere) {
      setStatus("error");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    setLayoutReady(false);
    restoredScrollRef.current = false;
    pageMetaRef.current.clear();
    pagePromisesRef.current.clear();
    renderedZoomRef.current.clear();
    recordOpened({ fileId, filiere, name, subject: subject ?? undefined });

    (async () => {
      try {
        const pdfjsLib = await getPdfJs();
        const res = await fetch(programFileUrl(filiere, fileId), { credentials: "include" });
        if (!res.ok) throw new Error("Failed to fetch PDF");
        const data = await res.arrayBuffer();
        if (cancelled) return;
        const pdfDoc = await pdfjsLib.getDocument({ data }).promise;
        if (cancelled) {
          void pdfDoc.destroy();
          return;
        }
        pdfDocRef.current = pdfDoc;
        setNumPages(pdfDoc.numPages);
        setCurrentPage(Math.min(Math.max(initialViewState?.page ?? 1, 1), pdfDoc.numPages));
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      void pdfDocRef.current?.destroy();
      pdfDocRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileId, filiere]);

  // --- Zoom initial (ajuste à la largeur, ou reprend le zoom sauvegardé) ------

  useEffect(() => {
    if (status !== "ready" || !pdfDocRef.current || !containerRef.current) return;
    let active = true;
    (async () => {
      const page = await pdfDocRef.current!.getPage(1);
      if (!active || !containerRef.current) return;
      const natural = page.getViewport({ scale: 1 });
      pageMetaRef.current.set(1, { width: natural.width, height: natural.height });
      if (initialViewState?.zoom) {
        setZoom(clampZoom(initialViewState.zoom));
      } else {
        const fit = (containerRef.current.clientWidth - 32) / natural.width;
        setZoom(clampZoom(fit));
      }
      setLayoutReady(true);
    })();
    return () => {
      active = false;
    };
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Construction des pages + rendu fenêtré ---------------------------------

  useEffect(() => {
    const container = containerRef.current;
    const pages = pagesRef.current;
    const pdfDoc = pdfDocRef.current;
    if (!container || !pages || !pdfDoc || !layoutReady) return;
    let active = true;

    pages.replaceChildren();
    for (let n = 1; n <= pdfDoc.numPages; n += 1) {
      const shell = document.createElement("div");
      shell.className = "pdf-page-shell";
      shell.dataset.page = String(n);
      shell.style.position = "relative";
      shell.style.margin = "0 auto 16px auto";
      shell.style.background = "white";
      shell.style.borderRadius = "8px";
      shell.style.boxShadow = "0 8px 24px rgba(0,0,0,0.35)";
      shell.style.overflow = "hidden";
      pages.appendChild(shell);
    }

    const fallbackMeta = () => pageMetaRef.current.get(1);

    const layoutShell = (n: number) => {
      const shell = pages.children[n - 1] as HTMLElement | undefined;
      if (!shell) return;
      const meta = pageMetaRef.current.get(n) ?? fallbackMeta();
      if (!meta) return;
      shell.style.width = `${Math.ceil(meta.width * zoomRef.current)}px`;
      shell.style.height = `${Math.ceil(meta.height * zoomRef.current)}px`;
      const canvas = shell.querySelector("canvas");
      if (canvas instanceof HTMLCanvasElement) {
        canvas.style.width = `${meta.width * zoomRef.current}px`;
        canvas.style.height = `${meta.height * zoomRef.current}px`;
      }
    };

    const getPage = (n: number): Promise<PDFPageProxy> => {
      const cached = pagePromisesRef.current.get(n);
      if (cached) return cached;
      const promise = pdfDoc.getPage(n).then((page) => {
        const vp = page.getViewport({ scale: 1 });
        pageMetaRef.current.set(n, { width: vp.width, height: vp.height });
        layoutShell(n);
        return page;
      });
      pagePromisesRef.current.set(n, promise);
      return promise;
    };

    const renderPage = async (n: number, targetZoom: number) => {
      const shell = pages.children[n - 1] as HTMLElement | undefined;
      if (!shell) return;
      const already = renderedZoomRef.current.get(n);
      if (already !== undefined && Math.abs(already - targetZoom) < 0.004) return;
      if (renderTasksRef.current.has(n)) renderTasksRef.current.get(n)!.cancel();

      const page = await getPage(n);
      if (!active) return;
      layoutShell(n);
      const pixelRatio = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2.5);
      const renderViewport = page.getViewport({ scale: targetZoom * pixelRatio });
      const cssViewport = page.getViewport({ scale: targetZoom });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(renderViewport.width);
      canvas.height = Math.ceil(renderViewport.height);
      canvas.style.width = `${cssViewport.width}px`;
      canvas.style.height = `${cssViewport.height}px`;
      canvas.style.display = "block";
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;

      const task = page.render({ canvasContext: ctx, viewport: renderViewport });
      renderTasksRef.current.set(n, task);
      try {
        await task.promise;
      } catch {
        return;
      } finally {
        renderTasksRef.current.delete(n);
      }
      if (!active || Math.abs(zoomRef.current - targetZoom) > 0.04) return;
      shell.replaceChildren(canvas);
      renderedZoomRef.current.set(n, targetZoom);
    };

    const renderVisible = () => {
      const rect = container.getBoundingClientRect();
      let first = Number.POSITIVE_INFINITY;
      let last = 0;
      Array.from(pages.children).forEach((child, index) => {
        const r = (child as HTMLElement).getBoundingClientRect();
        if (r.bottom >= rect.top && r.top <= rect.bottom) {
          first = Math.min(first, index + 1);
          last = Math.max(last, index + 1);
        }
      });
      if (!Number.isFinite(first)) first = currentPage;
      if (!last) last = first;
      const windowStart = Math.max(1, first - RENDER_WINDOW);
      const windowEnd = Math.min(pdfDoc.numPages, last + RENDER_WINDOW);
      const targets = new Set<number>();
      for (let n = windowStart; n <= windowEnd; n += 1) targets.add(n);

      Array.from(pages.children).forEach((child, index) => {
        const n = index + 1;
        if (!targets.has(n) && (child as HTMLElement).querySelector("canvas")) {
          (child as HTMLElement).replaceChildren();
          renderedZoomRef.current.delete(n);
        }
      });
      targets.forEach((n) => void renderPage(n, zoomRef.current));
    };
    requestRenderRef.current = renderVisible;

    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e) => void renderPage(Number((e.target as HTMLElement).dataset.page), zoomRef.current));
      },
      { root: container, rootMargin: "800px 0px" },
    );
    Array.from(pages.children).forEach((child) => observer.observe(child));

    (async () => {
      await getPage(1);
      Array.from(pages.children).forEach((_, index) => layoutShell(index + 1));
      const initial = new Set([1, Math.min(pdfDoc.numPages, 2), currentPage]);
      await Promise.all(Array.from(initial).map((n) => renderPage(n, zoomRef.current)));
      if (initialViewState && !restoredScrollRef.current) {
        const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
        container.scrollTop = Math.min(maxTop, Math.max(0, initialViewState.scrollTop));
        restoredScrollRef.current = true;
      }
      renderVisible();
    })();

    return () => {
      active = false;
      observer.disconnect();
      requestRenderRef.current = () => undefined;
      renderTasksRef.current.forEach((task) => {
        try {
          task.cancel();
        } catch {
          /* best effort */
        }
      });
      renderTasksRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutReady]);

  // --- Relayout + re-render au changement de zoom -----------------------------

  useEffect(() => {
    const pages = pagesRef.current;
    if (!pages || !layoutReady) return;
    Array.from(pages.children).forEach((child) => {
      const n = Number((child as HTMLElement).dataset.page);
      const meta = pageMetaRef.current.get(n) ?? pageMetaRef.current.get(1);
      if (!meta) return;
      (child as HTMLElement).style.width = `${Math.ceil(meta.width * zoom)}px`;
      (child as HTMLElement).style.height = `${Math.ceil(meta.height * zoom)}px`;
      const canvas = (child as HTMLElement).querySelector("canvas");
      if (canvas instanceof HTMLCanvasElement) {
        canvas.style.width = `${meta.width * zoom}px`;
        canvas.style.height = `${meta.height * zoom}px`;
      }
    });
    const frame = window.requestAnimationFrame(() => requestRenderRef.current());
    return () => window.cancelAnimationFrame(frame);
  }, [zoom, layoutReady]);

  // --- Scroll : page courante + sauvegarde de la position ---------------------

  useEffect(() => {
    const container = containerRef.current;
    const pages = pagesRef.current;
    if (!container || !pages || !fileId) return;

    const persist = () => {
      const shells = Array.from(pages.children) as HTMLElement[];
      const rect = container.getBoundingClientRect();
      const index = shells.findIndex((shell) => shell.getBoundingClientRect().bottom > rect.top + 8);
      const page = Math.max(1, index + 1);
      setCurrentPage((previous) => (previous === page ? previous : page));
      setPageInput(String(page));
      setViewState(fileId, { page, scrollTop: container.scrollTop, zoom: zoomRef.current });

      if (persistFrameRef.current === null) {
        persistFrameRef.current = window.requestAnimationFrame(() => {
          persistFrameRef.current = null;
          requestRenderRef.current();
        });
      }
    };

    container.addEventListener("scroll", persist, { passive: true });
    return () => {
      persist();
      container.removeEventListener("scroll", persist);
      if (persistFrameRef.current !== null) window.cancelAnimationFrame(persistFrameRef.current);
    };
  }, [fileId, setViewState, layoutReady]);

  // --- Gestes : pincer pour zoomer, double-tap, molette+Ctrl ------------------

  const applyZoomAtAnchor = (nextZoomRaw: number, anchor: Point, natural?: Point) => {
    const container = containerRef.current;
    if (!container) return;
    const nextZoom = clampZoom(nextZoomRaw);
    const naturalPoint = natural ?? anchorToNaturalSpace(container, anchor, zoomRef.current);
    zoomRef.current = nextZoom;
    setZoom(nextZoom);
    window.requestAnimationFrame(() => scrollToKeepAnchor(container, anchor, naturalPoint, nextZoom));
  };

  const pointerDistance = (): number => {
    const [a, b] = Array.from(pointersRef.current.values());
    if (!a || !b) return 0;
    return Math.hypot(b.x - a.x, b.y - a.y);
  };
  const pointerCenter = (): Point | null => {
    const [a, b] = Array.from(pointersRef.current.values());
    if (!a || !b) return null;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") {
      const now = performance.now();
      const prior = lastTapRef.current;
      if (prior && now - prior.time < DOUBLE_TAP_MS && Math.hypot(event.clientX - prior.x, event.clientY - prior.y) < DOUBLE_TAP_DIST_PX) {
        const anchor = { x: event.clientX, y: event.clientY };
        applyZoomAtAnchor(zoomRef.current < 1.4 ? zoomRef.current * 2 : 1, anchor);
        lastTapRef.current = null;
        return;
      }
      lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };
    }
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size >= 2 && containerRef.current) {
      const center = pointerCenter();
      const distance = pointerDistance();
      if (center && distance > 0) {
        pinchRef.current = {
          distance,
          anchor: center,
          natural: anchorToNaturalSpace(containerRef.current, center, zoomRef.current),
        };
      }
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size < 2 || !pinchRef.current) return;
    const center = pointerCenter();
    const distance = pointerDistance();
    if (!center || distance <= 0) return;
    const nextZoom = zoomRef.current * (distance / pinchRef.current.distance);
    applyZoomAtAnchor(nextZoom, pinchRef.current.anchor, pinchRef.current.natural);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
  };

  const onWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    applyZoomAtAnchor(zoomRef.current * (event.deltaY < 0 ? 1.08 : 0.93), { x: event.clientX, y: event.clientY });
  };

  // --- Actions UI --------------------------------------------------------------

  const goToPage = (page: number) => {
    const container = containerRef.current;
    const pages = pagesRef.current;
    if (!container || !pages || !numPages) return;
    const target = Math.min(numPages, Math.max(1, Math.round(page)));
    const shell = pages.children[target - 1] as HTMLElement | undefined;
    if (shell) {
      const containerRect = container.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      const top = container.scrollTop + (shellRect.top - containerRect.top) - 16;
      container.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
    setPageInput(String(target));
  };

  const zoomBy = (delta: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    applyZoomAtAnchor(zoomRef.current + delta, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  const isFavorite = fileId ? favoriteFileIds.includes(fileId) : false;

  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="flex flex-wrap items-center gap-2 border-b border-white/5 bg-surface px-3 py-2 sm:px-4">
        <button onClick={() => navigate("/program")} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" />
        </button>
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-white">{name}</p>

        <button onClick={() => fileId && toggleFavorite(fileId)} className="rounded-lg p-2 text-white/50 hover:bg-white/10 hover:text-accent-gold">
          <Star className={`h-4 w-4 ${isFavorite ? "fill-accent-gold text-accent-gold" : ""}`} />
        </button>

        <div className="relative">
          <button
            onClick={() => setFocusPickerOpen((o) => !o)}
            className="rounded-lg p-2 text-white/50 hover:bg-white/10 hover:text-white"
            title="Start a Focus session"
          >
            <Timer className="h-4 w-4" />
          </button>
          {focusPickerOpen && (
            <div className="absolute right-0 top-full z-10 mt-1 flex gap-1 rounded-lg border border-white/10 bg-surface-raised p-1.5 shadow-xl">
              {FOCUS_MINUTE_OPTIONS.map((minutes) => (
                <button
                  key={minutes}
                  onClick={() => {
                    startFocus(minutes);
                    setFocusPickerOpen(false);
                  }}
                  className="rounded-md px-2.5 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
                >
                  {minutes}m
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-surface-raised px-1 py-1">
          <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage <= 1} className="rounded p-1.5 text-white/70 hover:text-white disabled:opacity-30">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") goToPage(Number(pageInput) || currentPage);
            }}
            onBlur={() => goToPage(Number(pageInput) || currentPage)}
            className="w-8 bg-transparent text-center text-xs text-white/80 focus:outline-none"
          />
          <span className="px-1 text-xs text-white/40">/ {numPages || "–"}</span>
          <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage >= numPages} className="rounded p-1.5 text-white/70 hover:text-white disabled:opacity-30">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="hidden items-center gap-1 rounded-lg bg-surface-raised px-1 py-1 sm:flex">
          <button onClick={() => zoomBy(-0.2)} className="rounded p-1.5 text-white/70 hover:text-white">
            <Minus className="h-4 w-4" />
          </button>
          <button onClick={() => zoomBy(0.2)} className="rounded p-1.5 text-white/70 hover:text-white">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        className="flex-1 overflow-auto px-4 py-6 touch-pan-y"
      >
        {status === "loading" && <p className="text-center text-sm text-white/40">Loading document…</p>}
        {status === "error" && <p className="text-center text-sm text-red-400">Could not load this document.</p>}
        <div ref={pagesRef} style={{ display: status === "ready" ? undefined : "none" }} />
      </div>
    </div>
  );
}
