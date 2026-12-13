import { Transform, type TransformCallback } from "node:stream";

export class SizeLimitExceededError extends Error {
  constructor(public readonly limitBytes: number) {
    super(`Stream exceeded the ${limitBytes} byte limit`);
  }
}

/** Coupe le flux dès que `limitBytes` est dépassé, sans attendre la fin de la lecture complète. */
export class SizeLimitEnforcer extends Transform {
  private bytesSeen = 0;

  constructor(private readonly limitBytes: number) {
    super();
  }

  override _transform(chunk: Buffer, _encoding: BufferEncoding, callback: TransformCallback): void {
    this.bytesSeen += chunk.length;
    if (this.bytesSeen > this.limitBytes) {
      callback(new SizeLimitExceededError(this.limitBytes));
      return;
    }
    callback(null, chunk);
  }
}
