import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

export type AnnotationTool = "pen" | "highlighter" | "eraser";

export interface AnnotationStroke {
  id: string;
  page: number;
  tool: AnnotationTool;
  color: string;
  /** Fraction de la largeur naturelle de la page (échelle 1) — reste cohérente à tout niveau de zoom. */
  width: number;
  /** Points normalisés (0..1), relatifs à la largeur/hauteur naturelles de la page. */
  points: { x: number; y: number }[];
}

interface PdfAnnotationState {
  strokesByFile: Record<string, AnnotationStroke[]>;
  addStroke: (fileId: string, stroke: AnnotationStroke) => void;
  clearFile: (fileId: string) => void;
}

export const usePdfAnnotationStore = create<PdfAnnotationState>()(
  persist(
    (set) => ({
      strokesByFile: {},
      addStroke: (fileId, stroke) =>
        set((state) => ({
          strokesByFile: { ...state.strokesByFile, [fileId]: [...(state.strokesByFile[fileId] ?? []), stroke] },
        })),
      clearFile: (fileId) => set((state) => ({ strokesByFile: { ...state.strokesByFile, [fileId]: [] } })),
    }),
    {
      name: "pdf-annotations",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearPdfAnnotationLocalData(): void {
  usePdfAnnotationStore.setState({ strokesByFile: {} });
}

/** Rejoue une liste de traits (dans l'ordre, donc une gomme postérieure efface bien ce qui précède) sur un canvas transparent superposé à la page rendue. */
export function renderAnnotationStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: AnnotationStroke[],
  naturalWidth: number,
  naturalHeight: number,
  pixelScale: number,
): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  for (const stroke of strokes) {
    const points = stroke.points;
    if (points.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(points[0]!.x * naturalWidth * pixelScale, points[0]!.y * naturalHeight * pixelScale);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i]!.x * naturalWidth * pixelScale, points[i]!.y * naturalHeight * pixelScale);
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(1, stroke.width * naturalWidth * pixelScale);
    ctx.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
    ctx.strokeStyle = stroke.tool === "eraser" ? "rgba(0,0,0,1)" : stroke.color;
    ctx.stroke();
  }
  ctx.restore();
}
