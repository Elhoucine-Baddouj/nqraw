import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Download, Eraser, ImagePlus, Pencil, Palette, Trash2, X } from "lucide-react";
import { useCanvasStore } from "./canvasStore";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";

const CANVAS_BACKGROUND = "#ffffff";

type Tool = "pen" | "eraser";

type FloatingImage = {
  id: string;
  image: HTMLImageElement;
  x: number;
  y: number;
  width: number;
  height: number;
};

type DragState = {
  id: string;
  mode: "move" | "resize";
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
};

export function CanvasPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const drawing = useRef(false);
  const sizeRef = useRef({ width: 0, height: 0 });
  const [color, setColor] = useState("#111111");
  const [lineWidth, setLineWidth] = useState(4);
  const [tool, setTool] = useState<Tool>("pen");
  const { snapshots, addSnapshot, removeSnapshot } = useCanvasStore();

  const [floatingImages, setFloatingImages] = useState<FloatingImage[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const floatingImagesRef = useRef<FloatingImage[]>([]);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    floatingImagesRef.current = floatingImages;
  }, [floatingImages]);

  // Taille interne du canvas = taille CSS réelle × devicePixelRatio, avec le contexte mis à l'échelle
  // en conséquence : les coordonnées pointeur (en pixels CSS) correspondent alors directement aux
  // coordonnées de dessin, sans quoi un tracé apparaissait décalé/déformé dès que la taille affichée
  // différait de la résolution fixe du canvas (bug signalé : le trait n'apparaît pas là où on dessine).
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const applySize = (cssWidth: number, cssHeight: number) => {
      const ctx = canvas.getContext("2d");
      if (!ctx || cssWidth <= 0 || cssHeight <= 0) return;
      const dpr = window.devicePixelRatio || 1;
      const previous = sizeRef.current.width > 0 ? canvas.toDataURL("image/png") : null;

      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = CANVAS_BACKGROUND;
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      if (previous) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, cssWidth, cssHeight);
        img.src = previous;
      }

      sizeRef.current = { width: cssWidth, height: cssHeight };
    };

    applySize(container.clientWidth, container.clientHeight);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (Math.abs(width - sizeRef.current.width) < 1 && Math.abs(height - sizeRef.current.height) < 1) return;
      applySize(width, height);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Le zoom de page non standard (`zoom: 102%` sur <html>) fausse légèrement le rapport entre la taille
  // réellement rendue du canvas (getBoundingClientRect) et sa taille CSS "logique" (sizeRef, utilisée
  // pour le dessin) — l'écart grandit avec la distance au bord du canvas, d'où le décalage proportionnel
  // signalé. On normalise donc par un ratio mesuré (taille logique / taille rendue) plutôt que de supposer
  // qu'elles sont égales : ni offsetX/offsetY ni une simple soustraction de rect ne corrigent cet écart.
  const getPos = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const scaleX = rect.width > 0 ? sizeRef.current.width / rect.width : 1;
    const scaleY = rect.height > 0 ? sizeRef.current.height / rect.height : 1;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  const flattenAllImages = () => {
    if (floatingImagesRef.current.length === 0) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    for (const entry of floatingImagesRef.current) {
      ctx.drawImage(entry.image, entry.x, entry.y, entry.width, entry.height);
    }
    setFloatingImages([]);
    setSelectedImageId(null);
  };

  const removeFloatingImage = (id: string) => {
    setFloatingImages((prev) => prev.filter((entry) => entry.id !== id));
    setSelectedImageId((current) => (current === id ? null : current));
  };

  const startDraw = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    flattenAllImages();
    drawing.current = true;
    const ctx = canvasRef.current?.getContext("2d");
    const { x, y } = getPos(event);
    ctx?.beginPath();
    ctx?.moveTo(x, y);
  };

  const draw = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(event);
    ctx.strokeStyle = tool === "eraser" ? CANVAS_BACKGROUND : color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => {
    drawing.current = false;
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = CANVAS_BACKGROUND;
    ctx.fillRect(0, 0, sizeRef.current.width, sizeRef.current.height);
    setFloatingImages([]);
    setSelectedImageId(null);
  };

  const save = () => {
    flattenAllImages();
    const canvas = canvasRef.current;
    if (!canvas) return;
    addSnapshot(canvas.toDataURL("image/png"));
  };

  const download = (dataUrl: string) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `canvas-${Date.now()}.png`;
    link.click();
  };

  const insertImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const { width: cssWidth, height: cssHeight } = sizeRef.current;
        const maxWidth = cssWidth * 0.8;
        const maxHeight = cssHeight * 0.8;
        const scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
        const drawWidth = img.width * scale;
        const drawHeight = img.height * scale;
        const id = crypto.randomUUID();
        const entry: FloatingImage = {
          id,
          image: img,
          x: (cssWidth - drawWidth) / 2,
          y: (cssHeight - drawHeight) / 2,
          width: drawWidth,
          height: drawHeight,
        };
        setFloatingImages((prev) => [...prev, entry]);
        setSelectedImageId(id);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  // L'image insérée reste "flottante" (déplaçable/redimensionnable par-dessus le canvas) tant qu'elle
  // est sélectionnée ; elle n'est réellement dessinée dans le bitmap du canvas (flattenAllImages) qu'au
  // moment de dessiner ailleurs, de sauvegarder, de télécharger ou d'effacer — toDataURL() ne capture
  // que les pixels réels du canvas, jamais ces calques superposés en DOM.
  const handleImagePointerDown = (event: ReactPointerEvent<HTMLDivElement>, id: string, mode: "move" | "resize") => {
    event.stopPropagation();
    event.preventDefault();
    const entry = floatingImagesRef.current.find((item) => item.id === id);
    if (!entry) return;
    setSelectedImageId(id);
    dragRef.current = {
      id,
      mode,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: entry.x,
      startY: entry.y,
      startWidth: entry.width,
      startHeight: entry.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleImagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startClientX;
    const dy = event.clientY - drag.startClientY;
    setFloatingImages((prev) =>
      prev.map((entry) => {
        if (entry.id !== drag.id) return entry;
        if (drag.mode === "move") {
          return { ...entry, x: drag.startX + dx, y: drag.startY + dy };
        }
        const aspect = drag.startWidth / drag.startHeight;
        const width = Math.max(24, drag.startWidth + dx);
        const height = Math.max(24, width / aspect);
        return { ...entry, width, height };
      }),
    );
  };

  const handleImagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
  };

  return (
    <div className="space-y-3.5">
      <StudentPageHeader eyebrow="Think visually" title="Canvas" action={<button onClick={clear} className="text-[10px] font-semibold text-white/80 hover:text-violet-300">Clear</button>} />
      <section className="rounded-[18px] border border-white/[0.16] bg-[#090909] p-3.5 sm:p-4" aria-label="Drawing canvas and tools">
        <div className="mb-3 flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-1 rounded-xl bg-[#101010] p-1">
            <button
              onClick={() => setTool("pen")}
              aria-pressed={tool === "pen"}
              aria-label="Pen tool"
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[9px] font-semibold transition ${tool === "pen" ? "bg-[#252525] text-white" : "text-white/45 hover:text-white/80"}`}
            >
              <Pencil className="h-3.5 w-3.5" />Pen
            </button>
            <button
              onClick={() => setTool("eraser")}
              aria-pressed={tool === "eraser"}
              aria-label="Eraser tool"
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[9px] font-semibold transition ${tool === "eraser" ? "bg-[#252525] text-white" : "text-white/45 hover:text-white/80"}`}
            >
              <Eraser className="h-3.5 w-3.5" />Eraser
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[9px] font-semibold text-white/60">Ink</span>
            <button
              onClick={() => colorInputRef.current?.click()}
              disabled={tool === "eraser"}
              className="h-8 w-8 rounded-lg border border-white/[0.14] shadow-inner disabled:opacity-30"
              style={{ backgroundColor: color }}
              aria-label="Choose ink color"
            />
            <input
              ref={colorInputRef}
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="sr-only"
            />
          </div>

          <label className="flex items-center gap-2 text-[9px] font-semibold text-white/60">
            {tool === "eraser" ? "Eraser size" : "Brush"}
            <input
              type="range"
              min={1}
              max={40}
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
            />
          </label>

          <div className="ml-auto flex flex-wrap gap-2">
            <button
              onClick={() => imageInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-[#202020] px-3.5 py-2.5 text-[10px] font-semibold text-white hover:bg-[#292929]"
            >
              <ImagePlus className="h-4 w-4" />
              Insert image
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) insertImageFile(file);
                e.target.value = "";
              }}
            />
            <button onClick={clear} className="rounded-xl border border-white/[0.14] bg-[#202020] px-3.5 py-2.5 text-[10px] font-semibold text-white hover:bg-[#292929]">
              Clear canvas
            </button>
            <button onClick={save} className="rounded-xl border border-white/[0.14] bg-[#202020] px-3.5 py-2.5 text-[10px] font-semibold text-white hover:bg-[#292929]">
              Save canvas
            </button>
            <button
              onClick={() => {
                flattenAllImages();
                if (canvasRef.current) download(canvasRef.current.toDataURL("image/png"));
              }}
              className="flex items-center gap-1 rounded-xl bg-accent-lavender-strong px-3.5 py-2.5 text-[10px] font-semibold text-black shadow-[0_8px_23px_-12px_rgba(143,123,255,.8)]"
            >
              <Download className="h-4 w-4" />
              Download PNG
            </button>
          </div>
        </div>

        {floatingImages.length > 0 && (
          <p className="mb-2 text-[9px] font-semibold text-white/45">
            Drag the image to move it, use the corner handle to resize it. It locks into the canvas as soon as you draw, save or download.
          </p>
        )}

        <div ref={containerRef} className="relative h-[72vh] min-h-[480px] max-h-[860px] w-full overflow-hidden rounded-xl">
          <canvas
            ref={canvasRef}
            className="block h-full w-full cursor-crosshair touch-none"
            style={{ backgroundColor: CANVAS_BACKGROUND }}
            onPointerDown={startDraw}
            onPointerMove={draw}
            onPointerUp={stopDraw}
            onPointerLeave={stopDraw}
          />

          {floatingImages.map((entry) => (
            <div
              key={entry.id}
              onPointerDown={(e) => handleImagePointerDown(e, entry.id, "move")}
              onPointerMove={handleImagePointerMove}
              onPointerUp={handleImagePointerUp}
              onPointerCancel={handleImagePointerUp}
              className={`absolute cursor-move touch-none ${selectedImageId === entry.id ? "outline outline-2 outline-accent-lavender-strong" : ""}`}
              style={{ left: entry.x, top: entry.y, width: entry.width, height: entry.height }}
            >
              <img src={entry.image.src} alt="" className="h-full w-full select-none" draggable={false} />

              {selectedImageId === entry.id && (
                <>
                  <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => removeFloatingImage(entry.id)}
                    aria-label="Remove image"
                    className="absolute -top-2.5 -right-2.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/40 bg-[#1a1a1a] text-white hover:bg-red-500/80"
                  >
                    <X className="h-3 w-3" />
                  </button>
                  <div
                    onPointerDown={(e) => handleImagePointerDown(e, entry.id, "resize")}
                    onPointerMove={handleImagePointerMove}
                    onPointerUp={handleImagePointerUp}
                    onPointerCancel={handleImagePointerUp}
                    aria-label="Resize image"
                    className="absolute -bottom-1.5 -right-1.5 h-4 w-4 touch-none cursor-nwse-resize rounded-full border border-white bg-accent-lavender-strong"
                  />
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="saved-canvases-heading">
        <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/75">Saved canvases</p>
        <h2 id="saved-canvases-heading" className="mt-1 text-lg font-semibold text-white">Canvas list</h2>
        <div className="mt-2.5 rounded-[18px] border border-white/[0.16] bg-[#090909] p-3.5 sm:p-4">
        {snapshots.length === 0 ? (
          <div className="flex min-h-[90px] flex-col items-center justify-center text-center">
            <Palette className="h-5 w-5 text-white/80" />
            <p className="mt-2 text-xs font-semibold text-white">No saved canvases yet</p>
            <p className="mt-1 text-[10px] text-white/50">Save your drawing and it will appear here with the date and time.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {snapshots.map((snap) => (
              <div key={snap.id} className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#101010]">
                <img src={snap.dataUrl} alt="" className="aspect-video w-full object-cover" />
                <div className="flex items-center justify-between px-2 py-1.5">
                  <span className="text-[11px] text-white/40">{new Date(snap.savedAt).toLocaleString()}</span>
                  <div className="flex gap-1">
                    <button onClick={() => download(snap.dataUrl)} className="text-white/40 hover:text-white">
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => removeSnapshot(snap.id)} className="text-white/40 hover:text-red-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </section>
    </div>
  );
}
