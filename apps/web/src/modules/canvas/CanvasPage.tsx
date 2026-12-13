import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Download, Palette, Trash2 } from "lucide-react";
import { useCanvasStore } from "./canvasStore";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

const CANVAS_BACKGROUND = "#ffffff";

export function CanvasPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);
  const drawing = useRef(false);
  const [color, setColor] = useState("#111111");
  const [lineWidth, setLineWidth] = useState(4);
  const { snapshots, addSnapshot, removeSnapshot } = useCanvasStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = CANVAS_BACKGROUND;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getPos = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const startDraw = (event: ReactPointerEvent<HTMLCanvasElement>) => {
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
    ctx.strokeStyle = color;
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
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const save = () => {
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

  return (
    <div className="space-y-8">
      <StudentPageHeader eyebrow="Think visually" title="Canvas" description="Sketch an idea, map a concept, or work through a problem by drawing it out." />
      <StudentPanel eyebrow="Your idea board" title="Drawing workspace" icon={Palette} description="Use a clear canvas to sketch concepts, formulas, and connections.">
        <div className="mb-4 flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/50">Ink</span>
            <button
              onClick={() => colorInputRef.current?.click()}
              className="h-8 w-8 rounded-md border border-white/10 shadow-inner"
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

          <label className="flex items-center gap-2 text-xs text-white/50">
            Brush
            <input
              type="range"
              min={1}
              max={20}
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
            />
          </label>

          <div className="ml-auto flex flex-wrap gap-2">
            <button onClick={clear} className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white hover:bg-surface-raised/80">
              Clear canvas
            </button>
            <button onClick={save} className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white hover:bg-surface-raised/80">
              Save canvas
            </button>
            <button
              onClick={() => canvasRef.current && download(canvasRef.current.toDataURL("image/png"))}
              className="flex items-center gap-1 rounded-lg bg-accent-lavender-strong px-3 py-2 text-sm font-medium text-background"
            >
              <Download className="h-4 w-4" />
              Download PNG
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={1200}
          height={520}
          className="w-full cursor-crosshair rounded-xl touch-none"
          style={{ backgroundColor: CANVAS_BACKGROUND }}
          onPointerDown={startDraw}
          onPointerMove={draw}
          onPointerUp={stopDraw}
          onPointerLeave={stopDraw}
        />
      </StudentPanel>

      <StudentPanel eyebrow="Your gallery" title="Saved canvases" icon={Palette}>
        {snapshots.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/5 bg-surface px-6 py-10 text-center">
            <Palette className="h-6 w-6 text-white/30" />
            <p className="text-sm font-medium text-white">No saved canvases yet</p>
            <p className="text-xs text-white/40">Save your drawing and it will appear here with the date and time.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {snapshots.map((snap) => (
              <div key={snap.id} className="overflow-hidden rounded-xl border border-white/5 bg-surface">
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
      </StudentPanel>
    </div>
  );
}
