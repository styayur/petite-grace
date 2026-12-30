import { deflateSync, crc32 } from "node:zlib";
function word(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(name, data) {
  const bytes = Buffer.concat([Buffer.from(name), data]);
  return Buffer.concat([word(data.length), bytes, word(crc32(bytes))]);
}
// Pixel grid for the PG monogram, shared at all four toolbar sizes.
export function icon(size) {
  const glyph = [
    "111100011110",
    "100010100000",
    "100010100000",
    "111100101110",
    "100000100010",
    "100000100010",
    "100000011100",
  ];
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = [0];
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) * 16) / size,
        v = ((y + 0.5) * 16) / size;
      const opaque =
        Math.hypot(Math.max(0, Math.abs(u - 8) - 5), Math.max(0, Math.abs(v - 8) - 5)) <= 3;
      const mark = glyph[Math.floor(v - 4)]?.[Math.floor(u - 2)] === "1";
      row.push(...(mark ? [255, 255, 255, 255] : [39, 105, 84, opaque ? 255 : 0]));
    }
    rows.push(Buffer.from(row));
  }
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", Buffer.concat([word(size), word(size), Buffer.from([8, 6, 0, 0, 0])])),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
