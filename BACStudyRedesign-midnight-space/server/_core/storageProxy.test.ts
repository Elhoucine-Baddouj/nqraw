import { describe, expect, it } from "vitest";
import { setInlineStorageHeaders } from "./storageProxy";

describe("setInlineStorageHeaders", () => {
  it("marks stored PDFs as inline same-origin content", () => {
    const values = new Map<string, string>();
    const response = { set: (name: string, value: string) => values.set(name, value) };

    setInlineStorageHeaders(
      response,
      new Headers({ "content-type": "application/pdf", "content-length": "1234" }),
    );

    expect(values).toEqual(new Map([
      ["Cache-Control", "private, max-age=300"],
      ["Content-Disposition", "inline"],
      ["Content-Type", "application/pdf"],
      ["Content-Length", "1234"],
    ]));
  });
});
