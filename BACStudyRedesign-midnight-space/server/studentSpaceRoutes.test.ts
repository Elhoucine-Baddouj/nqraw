import { describe, expect, it } from "vitest";
import { detectAllowedMime } from "./studentSpaceRoutes";

function isoBmff(brand: string): Buffer {
  const data = Buffer.alloc(12);
  data.writeUInt32BE(20, 0);
  data.write("ftyp", 4, "ascii");
  data.write(brand, 8, "ascii");
  return data;
}

describe("student My Space upload signature validation", () => {
  it.each([
    ["PDF", Buffer.from("%PDF-1.7\n") , "application/pdf"],
    ["PNG", Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), "image/png"],
    ["JPEG", Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"],
    ["WebP", Buffer.from("RIFF0000WEBP"), "image/webp"],
    ["GIF", Buffer.from("GIF89a"), "image/gif"],
    ["HEIC", isoBmff("heic"), "image/heic"],
    ["AVIF", isoBmff("avif"), "image/avif"],
    ["BMP", Buffer.from("BM00"), "image/bmp"],
  ])("recognizes %s by its file signature", (_name, data, mimeType) => {
    expect(detectAllowedMime(data as Buffer)).toBe(mimeType);
  });

  it.each([
    Buffer.from("<svg><script>alert(1)</script></svg>"),
    Buffer.from("MZ executable content"),
    Buffer.from("not a PDF"),
  ])("rejects unsupported or MIME-spoofed content", data => {
    expect(detectAllowedMime(data)).toBeNull();
  });
});
