import type * as PdfJsLib from "pdfjs-dist";

let modulePromise: Promise<typeof PdfJsLib> | null = null;

/** Charge pdf.js à la demande (jamais dans le bundle initial) et configure son worker une seule fois. */
export function getPdfJs(): Promise<typeof PdfJsLib> {
  if (!modulePromise) {
    modulePromise = (async () => {
      const pdfjsLib = await import("pdfjs-dist");
      const workerUrl = await import("pdfjs-dist/build/pdf.worker.mjs?url");
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.default;
      return pdfjsLib;
    })();
  }
  return modulePromise;
}
