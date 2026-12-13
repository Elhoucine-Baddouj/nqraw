import type { Readable } from "node:stream";
import yauzl, { type Entry, type ZipFile } from "yauzl";

export function openZip(path: string): Promise<ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.open(path, { lazyEntries: true, autoClose: true }, (err, zipfile) => {
      if (err) reject(err);
      else resolve(zipfile);
    });
  });
}

export function openEntryStream(zipfile: ZipFile, entry: Entry): Promise<Readable> {
  return new Promise((resolve, reject) => {
    zipfile.openReadStream(entry, (err, stream) => {
      if (err) reject(err);
      else resolve(stream);
    });
  });
}

/**
 * Convertit l'API événementielle "pull via readEntry()" de yauzl en générateur asynchrone :
 * une seule entrée est en mémoire à la fois, et la suivante n'est demandée qu'une fois le
 * consommateur prêt — borne mémoire naturelle pour un ZIP jusqu'à 800 fichiers.
 */
export async function* iterateEntries(zipfile: ZipFile): AsyncGenerator<Entry> {
  const pending: Entry[] = [];
  let finished = false;
  let failure: Error | null = null;
  let wake: (() => void) | null = null;

  const notify = () => {
    if (wake) {
      const resolve = wake;
      wake = null;
      resolve();
    }
  };

  zipfile.on("entry", (entry: Entry) => {
    pending.push(entry);
    notify();
  });
  zipfile.on("end", () => {
    finished = true;
    notify();
  });
  zipfile.on("error", (err: Error) => {
    failure = err;
    notify();
  });

  zipfile.readEntry();

  for (;;) {
    if (failure) {
      throw failure;
    }
    const entry = pending.shift();
    if (entry) {
      yield entry;
      zipfile.readEntry();
      continue;
    }
    if (finished) {
      return;
    }
    await new Promise<void>((resolve) => {
      wake = resolve;
    });
  }
}
