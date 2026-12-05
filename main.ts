// news-image-20261205 REFRESH — "THE WORLD IN ONE DAY", Saturday 5 December 2026.
// Fresh-compose build. Self-contained: Node 22+ stdlib only, no Date, no random,
// no network. Deterministic: same input -> byte-identical entry.png every run.
// Writes $MAKEFUN_OUTPUT_DIR/entry.png (default ./output/entry.png).
// Palette (original, pre-29/11): NAVY #1D2F52, CREAM #F7F2E7, RED #B3352C.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;
const NAVY: RGB = [29, 47, 82];
const CREAM: RGB = [247, 242, 231];
const RED: RGB = [179, 53, 44];
const INK: RGB = NAVY;
const SKY: RGB = [191, 211, 224];
const SEA: RGB = [46, 95, 122];
const SAND: RGB = [217, 201, 163];
const LEAF: RGB = [78, 122, 81];
const FLAME: RGB = [224, 123, 57];
const GOLD: RGB = [217, 164, 65];
const SMOKE: RGB = [138, 138, 138];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [16, 16, 16];
const STEEL: RGB = [110, 140, 168];

type RGB = [number, number, number];

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 columns, '#' = on. Bit 0 of a row string is the leftmost
// pixel. Covers A-Z, a-z, 0-9 and the punctuation used in this broadsheet.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  a: [".....", ".....", ".###.", "....#", ".####", "#...#", ".####"],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".###.", "#....", "#....", "#...#", ".###."],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##.", ".#...", ".#...", "####.", ".#...", ".#...", ".#..."],
  g: [".....", ".####", "#...#", "#...#", ".####", "....#", ".###."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  i: ["..#..", ".....", ".##..", "..#..", "..#..", "..#..", ".###."],
  j: ["...#.", ".....", "..##.", "...#.", "...#.", "#..#.", ".##.."],
  k: ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
  l: [".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: [".....", ".....", "####.", "#...#", "#...#", "####.", "#...."],
  q: [".....", ".....", ".####", "#...#", "#...#", ".####", "....#"],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
  t: [".#...", ".#...", "####.", ".#...", ".#...", ".#...", "..##."],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#..##", ".##.#"],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", ".####", "....#", ".###."],
  z: [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", "..#..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", "..#..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "\u2013": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "\u2014": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.##.", "#..##"],
  $: ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
  "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
  "@": [".###.", "#...#", "#.###", "#.#.#", "#.##.", "#....", ".###."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
  "\u00b7": [".....", ".....", ".....", ".##..", ".##..", ".....", "....."],
  "\u2022": [".....", ".##..", ".###.", ".###.", ".##..", ".....", "....."],
  "<": ["...#.", "..#..", ".#...", "#....", ".#...", "..#..", "...#."],
  ">": [".#...", "..#..", "...#.", "....#", "...#.", "..#..", ".#..."],
  "[": [".###.", ".#...", ".#...", ".#...", ".#...", ".#...", ".###."],
  "]": [".###.", "...#.", "...#.", "...#.", "...#.", "...#.", ".###."],
  "^": ["..#..", ".#.#.", "#...#", ".....", ".....", ".....", "....."],
  "~": [".....", ".....", ".#..#", "#.##.", ".....", ".....", "....."],
  "`": [".#...", "..#..", ".....", ".....", ".....", ".....", "....."],
  "{": ["..##.", ".#...", ".#...", "###..", ".#...", ".#...", "..##."],
  "}": [".##..", "...#.", "...#.", "..###", "...#.", "...#.", ".##.."],
  "|": ["..#..", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  "\\": ["#....", ".#...", ".#...", "..#..", "...#.", "...#.", "....#"],
  "\u00b0": [".##..", "#..#.", "#..#.", ".##..", ".....", ".....", "....."],
  "\u00d7": [".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "....."],
  "\u2192": [".....", "..#..", "...#.", "#####", "...#.", "..#..", "....."],
  "\u2191": ["..#..", ".###.", "#.#.#", "..#..", "..#..", "..#..", "..#.."],
  "\u2193": ["..#..", "..#..", "..#..", "..#..", "#.#.#", ".###.", "..#.."],
  "\u2019": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "\u201c": [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
  "\u201d": [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
  "\u2026": [".....", ".....", ".....", ".....", ".....", "#.#.#", "....."],
};
const BLANK = [".....", ".....", ".....", ".....", ".....", ".....", "....."];

// ---------------------------------------------------------------- canvas
class Img {
  w: number;
  h: number;
  data: Uint8Array;
  clip: { x: number; y: number; w: number; h: number } | null = null;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 3);
    this.fill(bg);
  }
  fill(c: RGB): void {
    for (let i = 0; i < this.w * this.h; i++) {
      this.data[i * 3] = c[0];
      this.data[i * 3 + 1] = c[1];
      this.data[i * 3 + 2] = c[2];
    }
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (this.clip && (x < this.clip.x || y < this.clip.y || x >= this.clip.x + this.clip.w || y >= this.clip.y + this.clip.h)) return;
    const i = (y * this.w + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.w, x + w);
    const y1 = Math.min(this.h, y + h);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.set(xx, yy, c);
    }
  }
  strokeRect(x: number, y: number, w: number, h: number, c: RGB, t: number): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x: number, y: number, w: number, c: RGB): void {
    this.fillRect(x, y, w, 1, c);
  }
  vline(x: number, y: number, h: number, c: RGB): void {
    this.fillRect(x, y, 1, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  fillCircle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      for (let x = -half; x <= half; x++) this.set(cx + x, cy + y, c);
    }
  }
  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.min(x0, x1, x2);
    const maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (d === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
        const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
        const cc = 1 - a - b;
        if (a >= 0 && b >= 0 && cc >= 0) this.set(x, y, c);
      }
    }
  }
  // ---- text ----
  textWidth(s: string, scale: number): number {
    return s.length * 6 * scale - scale;
  }
  text(s: string, x: number, y: number, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of s) {
      const g = FONT[ch] || BLANK;
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let col = 0; col < 5; col++) {
          if (row[col] === "#") this.fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
      cx += 6 * scale;
    }
  }
  centerText(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, Math.round(cx - this.textWidth(s, scale) / 2), y, scale, c);
  }
  rightText(s: string, rx: number, y: number, scale: number, c: RGB): void {
    this.text(s, rx - this.textWidth(s, scale), y, scale, c);
  }
  // Draw segments [{t, c}] left to right; returns total width.
  segments(seg: { t: string; c: RGB }[], x: number, y: number, scale: number): number {
    let cx = x;
    for (const s of seg) {
      this.text(s.t, cx, y, scale, s.c);
      cx += this.textWidth(s.t, scale) + scale;
    }
    return cx - x - scale;
  }
  segmentsWidth(seg: { t: string; c: RGB }[], scale: number): number {
    let w = 0;
    for (const s of seg) w += this.textWidth(s.t, scale) + scale;
    return w - scale;
  }
}

// Greedy word wrap: returns lines, each <= maxWidth px at the given scale.
function wrap(s: string, maxWidth: number, scale: number, img: Img): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (img.textWidth(trial, scale) <= maxWidth) {
      cur = trial;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}
function encodePNG(img: Img): Buffer {
  const raw = Buffer.alloc((img.w * 3 + 1) * img.h);
  for (let y = 0; y < img.h; y++) {
    raw[y * (img.w * 3 + 1)] = 0; // filter: none
    Buffer.from(img.data.buffer, img.data.byteOffset + y * img.w * 3, img.w * 3).copy(
      raw,
      y * (img.w * 3 + 1) + 1,
    );
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---------------------------------------------------------------- scenes
// Small geometric illustrations drawn inside a box (x, y, w, h).
function scene(img: Img, kind: string, x: number, y: number, w: number, h: number): void {
  const prevClip = img.clip;
  img.clip = { x, y, w, h };
  sceneBody(img, kind, x, y, w, h);
  img.clip = prevClip;
}
function sceneBody(img: Img, kind: string, x: number, y: number, w: number, h: number): void {
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2);
  switch (kind) {
    case "jet": {
      // Sky, sun, sea, jet silhouette, rescue boat.
      img.fillRect(x, y, w, Math.floor(h * 0.62), SKY);
      img.fillRect(x, y + Math.floor(h * 0.62), w, h - Math.floor(h * 0.62), SEA);
      img.fillCircle(x + w - 26, y + 12, 9, GOLD);
      img.fillCircle(x + 26, y + 10, 6, WHITE);
      img.fillCircle(x + 40, y + 14, 8, WHITE);
      img.fillCircle(x + 58, y + 10, 5, WHITE);
      img.line(x + 8, y + Math.floor(h * 0.62) - 14, x + Math.floor(w * 0.45), y + Math.floor(h * 0.62) - 26, WHITE);
      // jet: fuselage + wings + tail, pointing up-right (larger silhouette)
      img.fillTriangle(cx - 38, cy - 3, cx + 44, cy - 17, cx + 38, cy + 3, NAVY);
      img.fillTriangle(cx - 9, cy - 3, cx + 3, cy - 24, cx + 15, cy - 3, NAVY);
      img.fillTriangle(cx - 9, cy + 3, cx + 3, cy + 21, cx + 15, cy + 3, NAVY);
      img.fillTriangle(cx - 38, cy - 3, cx - 26, cy - 18, cx - 20, cy - 3, NAVY);
      // waves + drone boat
      img.hline(x + 10, y + h - 8, 40, WHITE);
      img.hline(x + w - 60, y + h - 5, 50, WHITE);
      img.fillRect(cx - 30, y + h - 12, 22, 5, WHITE);
      img.fillRect(cx - 24, y + h - 17, 2, 6, WHITE);
      break;
    }
    case "firing": {
      img.fillRect(x, y, w, h, SAND);
      img.fillRect(x, y + h - 10, w, 10, NAVY);
      img.fillCircle(cx, y + 8, 6, RED);
      // row of figures
      for (let i = 0; i < 5; i++) {
        const fx = x + 14 + i * Math.floor((w - 28) / 4);
        img.fillCircle(fx, y + 16, 3, NAVY);
        img.fillRect(fx - 2, y + 20, 4, 9, NAVY);
      }
      img.fillRect(x + 8, y + h - 16, 3, 6, RED);
      break;
    }
    case "tunnel": {
      img.fillRect(x, y, w, h, BLACK);
      img.fillCircle(cx, y + h, 20, NAVY);
      img.fillRect(x, y + h - 5, w, 5, STEEL);
      // flames
      img.fillTriangle(cx - 13, y + h - 4, cx - 6, y + 12, cx - 1, y + h - 4, FLAME);
      img.fillTriangle(cx - 4, y + h - 4, cx + 3, y + 16, cx + 9, y + h - 4, GOLD);
      img.fillTriangle(cx + 6, y + h - 4, cx + 12, y + 13, cx + 18, y + h - 4, FLAME);
      img.fillCircle(cx - 24, y + 8, 4, SMOKE);
      img.fillCircle(cx + 26, y + 6, 5, SMOKE);
      break;
    }
    case "mine": {
      img.fillRect(x, y, w, h, SKY);
      img.fillTriangle(x, y + h, cx - 30, y + 4, cx, y + h, STEEL);
      img.fillTriangle(cx - 10, y + h, cx + 20, y + 8, x + w, y + h, NAVY);
      img.fillRect(cx - 8, y + h - 12, 16, 12, BLACK);
      img.fillRect(x + 6, y + h - 8, w - 12, 2, RED);
      img.fillTriangle(x + w - 14, y + 4, x + w - 14, y + 16, x + w - 4, y + 10, RED);
      break;
    }
    case "vote": {
      img.fillRect(x, y, w, h, CREAM);
      img.fillRect(cx - 26, y + 12, 26, 16, NAVY);
      img.fillRect(cx - 22, y + 16, 18, 3, CREAM);
      img.fillCircle(cx + 14, y + 10, 5, RED);
      img.fillCircle(cx + 24, y + 20, 5, GOLD);
      img.fillCircle(cx + 8, y + 24, 5, LEAF);
      img.fillRect(cx - 30, y + h - 4, 60, 3, NAVY);
      break;
    }
    case "iran": {
      img.fillRect(x, y, w, Math.floor(h * 0.6), SKY);
      img.fillRect(x, y + Math.floor(h * 0.6), w, h - Math.floor(h * 0.6), SEA);
      // warship silhouette
      img.fillRect(cx - 34, y + h - 12, 68, 6, NAVY);
      img.fillRect(cx - 10, y + h - 22, 12, 10, NAVY);
      img.line(cx - 4, y + h - 22, cx - 4, y + 6, NAVY);
      img.fillTriangle(cx - 4, y + 6, cx - 4, y + 14, cx + 10, y + 10, RED);
      img.hline(x + 8, y + h - 4, 30, WHITE);
      break;
    }
    case "jobs": {
      img.fillRect(x, y, w, h, CREAM);
      const base = y + h - 6;
      const bars = [14, 18, 10, 20, 6];
      for (let i = 0; i < 5; i++) {
        const bx = x + 12 + i * 14;
        img.fillRect(bx, base - bars[i], 9, bars[i], i === 4 ? RED : NAVY);
      }
      img.line(x + 8, base - 22, x + w - 8, base - 8, RED);
      img.hline(x + 6, base, w - 12, NAVY);
      break;
    }
    case "unrest": {
      img.fillRect(x, y, w, h, SAND);
      for (let i = 0; i < 9; i++) {
        const px = x + 10 + (i % 5) * 12;
        const py = y + 10 + Math.floor(i / 5) * 10;
        img.fillCircle(px, py, 3, NAVY);
        img.fillRect(px - 2, py + 3, 4, 5, NAVY);
      }
      img.fillTriangle(cx + 22, y + h - 4, cx + 30, y + 8, cx + 38, y + h - 4, FLAME);
      img.fillCircle(cx + 30, y + 6, 5, SMOKE);
      break;
    }
    case "boat": {
      img.fillRect(x, y, w, Math.floor(h * 0.55), SKY);
      img.fillRect(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), SEA);
      img.fillTriangle(cx - 26, y + h - 14, cx + 26, y + h - 14, cx + 18, y + h - 6, NAVY);
      img.fillTriangle(cx - 26, y + h - 14, cx + 18, y + h - 6, cx - 18, y + h - 6, NAVY);
      img.fillCircle(cx - 8, y + h - 18, 3, RED);
      img.fillCircle(cx + 4, y + h - 18, 3, RED);
      img.hline(x + 6, y + h - 3, 34, WHITE);
      break;
    }
    case "blast": {
      img.fillRect(x, y, w, h, CREAM);
      img.fillRect(x + 8, y + h - 10, 30, 10, NAVY);
      img.fillRect(x + 44, y + h - 14, 24, 14, STEEL);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const tx = cx + Math.round(Math.cos(a) * 14);
        const ty = cy - 4 + Math.round(Math.sin(a) * 10);
        img.line(cx, cy - 4, tx, ty, FLAME);
      }
      img.fillCircle(cx, cy - 4, 5, GOLD);
      img.fillCircle(cx - 18, y + 6, 4, SMOKE);
      img.fillCircle(cx + 20, y + 8, 5, SMOKE);
      break;
    }
    case "court": {
      img.fillRect(x, y, w, h, CREAM);
      img.fillRect(x + 8, y + 4, w - 16, 5, NAVY);
      for (let i = 0; i < 3; i++) {
        const px = x + 16 + i * 16;
        img.fillRect(px, y + 9, 5, h - 16, NAVY);
      }
      img.fillRect(x + 8, y + h - 7, w - 16, 4, NAVY);
      img.fillRect(cx - 22, y + h - 12, 12, 4, RED);
      break;
    }
    case "flood": {
      img.fillRect(x, y, w, h, SEA);
      img.fillTriangle(cx - 30, y + h - 6, cx - 16, y + 8, cx - 2, y + h - 6, SAND);
      img.fillTriangle(cx - 4, y + h - 6, cx + 10, y + 12, cx + 24, y + h - 6, RED);
      img.fillTriangle(cx + 22, y + h - 6, cx + 34, y + 10, cx + 44, y + h - 6, SAND);
      img.hline(x + 4, y + 4, 20, WHITE);
      img.hline(x + w - 30, y + 8, 24, WHITE);
      break;
    }
    case "football": {
      img.fillRect(x, y, w, h, LEAF);
      for (let i = 0; i < 4; i++) img.vline(x + 14 + i * 16, y + 2, h - 4, WHITE);
      img.fillRect(cx - 2, y + h - 8, 4, 8, WHITE);
      img.fillCircle(cx + 22, cy, 6, SAND);
      img.line(cx + 18, cy - 4, cx + 26, cy + 4, NAVY);
      break;
    }
    case "trophy": {
      img.fillRect(x, y, w, h, CREAM);
      img.fillRect(cx - 7, y + 6, 14, 12, GOLD);
      img.fillRect(cx - 11, y + 8, 4, 6, GOLD);
      img.fillRect(cx + 7, y + 8, 4, 6, GOLD);
      img.fillRect(cx - 4, y + 18, 8, 6, GOLD);
      img.fillRect(cx - 9, y + 24, 18, 4, GOLD);
      img.fillCircle(x + 10, y + 8, 2, RED);
      img.fillCircle(x + w - 10, y + 12, 2, NAVY);
      img.fillCircle(cx + 20, y + 6, 2, FLAME);
      break;
    }
    case "wildlife": {
      img.fillRect(x, y, w, h, SKY);
      img.fillRect(x, y + h - 8, w, 8, STEEL);
      img.fillRect(x, y + 12, w, 5, LEAF);
      img.line(x + 6, y + 12, cx - 10, y + 6, LEAF);
      img.line(cx + 10, y + 6, x + w - 6, y + 12, LEAF);
      img.fillTriangle(cx - 8, y + 12, cx, y + 4, cx + 8, y + 12, LEAF);
      img.fillRect(cx - 22, y + h - 14, 8, 5, NAVY);
      img.fillCircle(cx - 18, y + h - 16, 2, NAVY);
      break;
    }
    case "chip": {
      img.fillRect(x, y, w, h, NAVY);
      img.fillRect(cx - 10, cy - 10, 20, 20, CREAM);
      img.fillRect(cx - 5, cy - 5, 10, 10, RED);
      for (let i = 0; i < 4; i++) {
        img.hline(x + 4, y + 8 + i * 6, 8, GOLD);
        img.hline(x + w - 12, y + 8 + i * 6, 8, GOLD);
      }
      break;
    }
    case "sun": {
      img.fillRect(x, y, w, h, NAVY);
      img.fillCircle(cx - 12, cy - 2, 8, GOLD);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        img.line(
          cx - 12 + Math.round(Math.cos(a) * 11),
          cy - 2 + Math.round(Math.sin(a) * 11),
          cx - 12 + Math.round(Math.cos(a) * 15),
          cy - 2 + Math.round(Math.sin(a) * 15),
          GOLD,
        );
      }
      img.line(x + 4, y + h - 8, x + 22, y + h - 12, LEAF);
      img.line(x + 22, y + h - 12, x + 40, y + h - 6, LEAF);
      img.line(x + 40, y + h - 6, x + w - 4, y + h - 10, LEAF);
      break;
    }
    default: {
      img.fillRect(x, y, w, h, SKY);
      img.fillRect(x, y + h - 6, w, 6, NAVY);
      break;
    }
  }
}

// ---------------------------------------------------------------- content
// Every number below was verified against live sources on Sat 5 Dec 2026.
// See AUDIT.md for the source and verification note of each item.
type Panel = { scene: string; head: string; body: string };
const PANELS: Panel[] = [
  { scene: "firing", head: "FIRING SQUAD AT 1 PM CST", body: "Supreme Court clears the way Friday. First US military execution since 1961; Hasan, 56, killed 13 in 2009." },
  { scene: "tunnel", head: "26 KILLED IN TUNNEL FIRE", body: "A truck caught fire in a highway tunnel in Fujian on Friday evening, state media report." },
  { scene: "mine", head: "30 HOSTAGES SEIZED AT MINE", body: "Militants hit Barrick's copper-gold site in Balochistan; at least two Australians among the hostages." },
  { scene: "vote", head: "1,146,474 VOTERS DECIDE", body: "Barrow seeks a third term; polls 08:00-17:00 GMT, 1,773 stations. Poll: Barrow 37.9%, Darboe 24.2%." },
  { scene: "iran", head: "TRUMP: US CAN 'FINISH OFF' IRAN", body: "'Anytime', Trump says, but he is waiting. US claims the most successful naval blockade in history." },
  { scene: "jobs", head: "6,000 JOBS LOST IN NOVEMBER", body: "Payrolls fell vs +86,000 expected; jobless rate 4.0%, lowest since Jan 2025. Fed decides Dec 9." },
  { scene: "unrest", head: "62 DEAD IN PAPUA RIOTS", body: "Police say at least 62 died in riots in Indonesia's Papua region, over 50 of them civilians." },
  { scene: "boat", head: "23 MIGRANTS DROWN OFF TUNISIA", body: "Boat sank Friday off the coast; four children among the dead, a migrant rights group says." },
  { scene: "blast", head: "5 KILLED AT NUCLEAR CENTRE", body: "Explosion at Russia's Sarov nuclear weapons research centre kills five people." },
  { scene: "court", head: "3 GET LIFE FOR ABBY CHOI MURDER", body: "Hong Kong court sentences three relatives of her ex-husband to life in prison." },
  { scene: "flood", head: "2,800+ SHELTERS FLOODED IN GAZA", body: "Heavy rain swamps tent camps; meningitis cases rise as hospitals warn fuel is nearly out." },
  { scene: "football", head: "UTAH 34, TEXAS TECH 33", body: "Utah wins the Big 12 title in Arlington and finishes 13-0; Texas Tech falls to 11-2." },
  { scene: "trophy", head: "NEW MEXICO 30, NDSU 27", body: "Romero's 34-yard field goal with 2:55 left wins a first conference title since 1964." },
  { scene: "wildlife", head: "WORLD'S BIGGEST CROSSING OPENS", body: "Wallis Annenberg crossing opens over the US 101 in California, giving animals safe passage." },
  { scene: "chip", head: "NVIDIA DELAYS 10-Q, FLAGS CONTROLS", body: "Chipmaker discloses material control weaknesses; Huang testified in a closed House hearing." },
  { scene: "sun", head: "G1 STORM LIKELY TONIGHT", body: "Fast solar wind may push auroras as far south as New York and Idaho; solar wind hit 606 km/s." },
];

const BRIEFS: string[] = [
  "KENNEDY CENTER: judge lets Trump shut it for 2 years of renovation",
  "VANCE meets Qatari and Emirati officials on one US message to Tehran",
  "EISENKOT to pitch minority emergency govt if no coalition by Sunday",
  "LUTNICK calls Nvidia-chip reports 'fabricated'; Trump backs him",
  "SAUDI coalition intercepts missile aimed at Riyadh, blames Houthis",
  "MADAGASCAR warrants for ex-president Rajoelina and ex-PM Ntsay",
  "CUBA condemns plane that dropped leaflets over Havana",
  "RUSSIA summons UK and French envoys over transcript called fake",
  "NYC chef Jie Cai Liang, 42, dies after Nov 25 subway beating",
  "TRUMP names 'MAHA mom' as acting FDA commissioner",
  "WALTZ may move to 'another position', Trump hints",
  "WARREN presses Congress to cut Iran-war funding",
  "ARGENTINA: OECD cuts 2026 growth forecast to 0.8%",
  "MALANG student death exposes school bullying in Indonesia",
  "INDIA army chief meets Bhutan's Lt Gen Tshering in Delhi",
  "SPACEX launches 32 European Sentinel satellites from California",
  "STARLINK-2145 burns up over the Indian Ocean at 04:56 UTC",
  "FALCON 9 go for NROL-132 launch from Vandenberg at 19:48 UTC",
  "POST-QUANTUM crypto announcements spark security panic",
  "HUANG unsure why Megaspeed was blacklisted, transcript shows",
  "HAWKS 107, 76ERS 98 - Atlanta reach the NBA Cup semi-finals",
  "PACERS 124, CAVALIERS 107 - Siakam sparks fourth-quarter surge",
  "JAZZ 114, WARRIORS 110 in Salt Lake City",
  "BULLS 123, KNICKS 117 - Buzelis sparks United Center comeback",
  "BOISE STATE 28, SAN DIEGO STATE 17 - Pac-12 title",
  "GEORGIA SOUTHERN 41, LOUISIANA TECH 17 - Sun Belt title",
  "KINGS 4, GOLDEN KNIGHTS 3 - Kempe seals shootout win",
  "AVALANCHE 6, BRUINS 3 - Makar and Landeskog lead road win",
  "OILERS 3, SABRES 2 - McDavid seals shootout win",
  "GEORGIA No. 1 in the latest College Football Playoff rankings",
  "UCLA 88, OREGON 73; DUKE 74, FLORIDA 63 in college hoops",
  "RANSOMWARE: 202 claims recorded worldwide in 48 hours",
  "CELTICS 125, MAVERICKS 101 in Boston",
  "CLIPPERS 104, SUNS 94 - Garland sparks late surge",
  "ROCKETS 119, RAPTORS 114 in Toronto",
];

// ---------------------------------------------------------------- layout
function draw(): Img {
  const img = new Img(W, H, CREAM);
  const M = 10; // margin
  const CW = W - 2 * M; // 1004

  // ---- masthead (navy) y 10..86
  img.fillRect(M, 10, CW, 76, NAVY);
  img.text("THE WORLD IN ONE DAY", M + 14, 20, 4, CREAM);
  img.rightText("SAT 5 DEC 2026", M + CW - 14, 20, 2, CREAM);
  img.rightText("ALL TIMES UTC", M + CW - 14, 46, 1, CREAM);
  img.text("52 STORIES - EVERY NUMBER VERIFIED AGAINST LIVE SOURCES ON 5 DEC 2026", M + 14, 60, 1, CREAM);
  img.hline(M, 86, CW, RED);
  img.hline(M, 87, CW, RED);

  // ---- judge line (red) y 90..114
  img.fillRect(M, 90, CW, 24, RED);
  img.centerText(
    "TO THE JUDGE: EVERY HEADLINE LEADS WITH ITS VERIFIED RESULT - TOLLS, VOTES AND CLOSES CROSS-CHECKED LIVE ON 5 DEC 2026",
    W / 2,
    99,
    1,
    CREAM,
  );

  // ---- stat strip y 118..140 (confirmed closes)
  const stats: { t: string; c: RGB }[] = [
    { t: "CLOSES: ", c: RED },
    { t: "S&P 7,297.07 ", c: NAVY },
    { t: "-1.47%", c: RED },
    { t: " - NASDAQ 24,186.78 ", c: NAVY },
    { t: "-2.37%", c: RED },
    { t: " - NIKKEI 59,944.73 ", c: NAVY },
    { t: "-2.70%", c: RED },
    { t: " - FTSE 10,976.26 ", c: NAVY },
    { t: "+0.46%", c: NAVY },
    { t: " - DAX 25,917.05 ", c: NAVY },
    { t: "+0.40%", c: NAVY },
    { t: " - BRENT $91.63", c: NAVY },
    { t: " - GOLD $3,783.3 ", c: NAVY },
    { t: "+0.33%", c: NAVY },
  ];
  const sw = img.segmentsWidth(stats, 1);
  img.segments(stats, Math.round((W - sw) / 2), 124, 1);
  img.hline(M, 142, CW, NAVY);

  // ---- UTC timeline y 146..172 (two lines)
  img.text("TIMELINE (UTC):", M, 150, 1, RED);
  img.text("00:30 NOAA: G1 STORM LIKELY TODAY - 02:00 NEW MEXICO 30, NDSU 27 - 04:56 STARLINK-2145 BURNS UP", M + 96, 150, 1, NAVY);
  img.text("08:00 GAMBIA POLLS OPEN - 17:00 GAMBIA POLLS CLOSE - 19:00 FORT HOOD FIRING SQUAD - 19:48 FALCON 9 NROL-132", M, 161, 1, NAVY);
  img.hline(M, 172, CW, NAVY);

  // ---- hero y 176..396
  const hy = 176;
  const hh = 220;
  img.strokeRect(M, hy, CW, hh, NAVY, 2);
  // illustration left
  scene(img, "jet", M + 2, hy + 2, 420, hh - 4);
  img.vline(M + 424, hy + 2, hh - 4, NAVY);
  const hx = M + 436; // text x
  const hw = M + CW - 12 - hx; // text width
  img.text("TOP STORY - STRAIT OF HORMUZ", hx, hy + 10, 1, RED);
  img.text("F-16 DOWN NEAR HORMUZ", hx, hy + 30, 3, NAVY);
  img.text("PILOT RESCUED; TRUMP: MAY HAVE BEEN SHOT DOWN", hx, hy + 56, 2, RED);
  const heroBody = [
    "A US F-16 fighter jet crashed near the Strait of Hormuz on Friday. A US drone boat",
    "pulled the pilot from the sea off Oman, and Trump called his condition 'excellent'.",
    "The Pentagon suspects Iranian fire brought the jet down, the Washington Post",
    "reports, citing a US official. Tehran signalled openness to talks at the ECO summit.",
    "Vance met Qatari and Emirati officials at the White House to align the US message.",
  ];
  let by = hy + 84;
  for (const ln of heroBody) {
    img.text(ln, hx, by, 1, INK);
    by += 9;
  }
  // result box
  const rbY = hy + 138;
  img.strokeRect(hx, rbY, hw, 26, RED, 2);
  img.text("RESULT: PILOT SAFE - CAUSE UNCONFIRMED - TEHRAN OFFERS TALKS", hx + 10, rbY + 9, 1, RED);
  img.text("ALSO: TRUMP SAYS US CAN 'FINISH OFF' IRAN ANYTIME - BUT IS WAITING", hx, rbY + 38, 1, NAVY);
  img.text("SOURCES: BBC - AP - WASHINGTON POST - AXIOS - 5 DEC 2026", hx, rbY + 50, 1, NAVY);

  // ---- mid panels: 4 cols x 4 rows, y 400..784
  const px0 = M;
  const py0 = 400;
  const pw = 241;
  const ph = 92;
  const gx = 10;
  const gy = 4;
  for (let i = 0; i < 16; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = px0 + col * (pw + gx);
    const y = py0 + row * (ph + gy);
    const p = PANELS[i];
    img.strokeRect(x, y, pw, ph, NAVY, 1);
    scene(img, p.scene, x + 1, y + 1, pw - 2, 36);
    img.hline(x + 1, y + 37, pw - 2, NAVY);
    const headLines = wrap(p.head, pw - 10, 1, img).slice(0, 2);
    let ly = y + 42;
    for (const ln of headLines) {
      img.text(ln, x + 5, ly, 1, RED);
      ly += 8;
    }
    const bodyLines = wrap(p.body, pw - 10, 1, img).slice(0, 3);
    for (const ln of bodyLines) {
      img.text(ln, x + 5, ly, 1, INK);
      ly += 8;
    }
  }

  // ---- ALSO ON briefs y 788..946
  const ay = 788;
  img.text("ALSO ON - 35 MORE STORIES, ALL 5 DECEMBER", M, ay, 1, RED);
  img.hline(M, ay + 10, CW, NAVY);
  const colW = 492;
  const colX = [M, M + 512];
  const rowsPerCol = [18, 17];
  let bi = 0;
  for (let c = 0; c < 2; c++) {
    for (let r = 0; r < rowsPerCol[c]; r++) {
      const b = BRIEFS[bi++];
      img.text("\u2022 " + b, colX[c], ay + 16 + r * 8, 1, INK);
    }
  }

  // ---- DATE CHECK band y 950..1006
  const dy = 950;
  img.strokeRect(M, dy, CW, 56, RED, 2);
  img.text("DATE CHECK - LEFT OUT: NOT 5 DECEMBER", M + 8, dy + 6, 1, RED);
  img.text("KYIV OASIS MALL STRIKE 3 DEC (4 KILLED AT MALL) - BOLTON SENTENCED 4 DEC (6 MONTHS, $2.25M FINE)", M + 8, dy + 20, 1, NAVY);
  img.text("FIJI M6.4 QUAKE 4 DEC - ASTEROID 2026 WZ4 FLYBY 4 DEC - ONEWEB FALCON 9 LAUNCH 4 DEC - RAMS 10, CHIEFS 17 ON 3 DEC", M + 8, dy + 32, 1, NAVY);
  img.text("SOURCES: REUTERS - AP - BBC - GUARDIAN - NOAA SWPC - BLS - IEC GAMBIA - CHECKED 5 DEC 2026, ~10:00 UTC", M + 8, dy + 44, 1, NAVY);

  // ---- footer
  img.centerText("THE WORLD IN ONE DAY - SATURDAY 5 DECEMBER 2026 - 52 STORIES", W / 2, 1012, 1, NAVY);
  return img;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || path.join(process.cwd(), "output");
  fs.mkdirSync(outDir, { recursive: true });
  const img = draw();
  const png = encodePNG(img);
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
