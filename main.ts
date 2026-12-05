// The Daily Ledger — one-page broadsheet for Saturday 5 December 2026.
// Node 22, standard library only. Draws entry.png pixel by pixel into a
// frame buffer, encodes a deterministic PNG, and writes it only into the
// directory named by MAKEFUN_OUTPUT_DIR (falling back to /output).
// Run:  MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// Broadsheet palette: warm paper, near-black ink, classic red accent.
const PAPER: [number, number, number] = [243, 238, 226];
const PAPER_DARK: [number, number, number] = [232, 224, 205];
const INK: [number, number, number] = [22, 20, 18];
const INK_SOFT: [number, number, number] = [74, 70, 62];
const RED: [number, number, number] = [166, 30, 32];
const RED_DARK: [number, number, number] = [120, 22, 24];
const BLUE: [number, number, number] = [38, 74, 120];
const SEA: [number, number, number] = [96, 138, 168];
const GOLD: [number, number, number] = [176, 132, 44];
const GREEN: [number, number, number] = [52, 110, 66];
const GREY: [number, number, number] = [150, 144, 130];

type RGB = [number, number, number];
const fb = new Uint8Array(W * H * 3);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  fb[i] = c[0]; fb[i + 1] = c[1]; fb[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
}
function hLine(x: number, y: number, w: number, c: RGB, t = 1): void { fillRect(x, y, w, t, c); }
function vLine(x: number, y: number, h: number, c: RGB, t = 1): void { fillRect(x, y, t, h, c); }
function frame(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  hLine(x, y, w, c, t); hLine(x, y + h - t, w, c, t); vLine(x, y, h, c, t); vLine(x + w - t, y, h, c, t);
}
function fillAll(c: RGB): void { fillRect(0, 0, W, H, c); }

// ---- PNG encoding (deterministic: filter 0 rows, fixed deflate level) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcInput = new Uint8Array(4 + data.length);
  for (let i = 0; i < 4; i++) crcInput[i] = type.charCodeAt(i);
  crcInput.set(data, 4);
  dv.setUint32(8 + data.length, crc32(crcInput));
  return out;
}
function encodePng(): Uint8Array {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(fb.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", new Uint8Array(idat)), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

// ---- 5x7 bitmap letterforms, drawn by hand for this edition ----
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "01010", "00100", "00100", "00100", "01010", "10001"],
  Y: ["10001", "01010", "00100", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00010", "00100", "01000", "10000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// Text drawing: scale is the pixel size of one letter cell unit.
function textW(s: string, scale: number): number { return s.length * 6 * scale - scale; }
function drawText(x: number, y: number, s: string, scale: number, c: RGB): number {
  let cx = x;
  for (const chRaw of s) {
    const ch = chRaw.toUpperCase();
    const g = GLYPHS[ch] ?? GLYPHS[" "];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if (g[r][col] === "1") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
    }
    cx += 6 * scale;
  }
  return cx;
}
function drawTextC(x: number, y: number, w: number, s: string, scale: number, c: RGB): void {
  drawText(x + Math.max(0, Math.floor((w - textW(s, scale)) / 2)), y, s, scale, c);
}
// Greedy word wrap into lines of at most maxChars characters.
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    if (cur === "") cur = wd;
    else if ((cur + " " + wd).length <= maxChars) cur += " " + wd;
    else { lines.push(cur); cur = wd; }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function drawWrapped(x: number, y: number, s: string, maxChars: number, scale: number, c: RGB, lineGap: number, maxLines: number): number {
  const lines = wrap(s, maxChars).slice(0, maxLines);
  lines.forEach((ln, i) => drawText(x, y + i * (7 * scale + lineGap), ln, scale, c));
  return lines.length;
}

// ---- The day's news, Friday 5 December 2026, results first ----
// Verified in this session against wire and market reporting of the day.
// Claims are labelled as claims; official counts are labelled official.
interface Panel { kick: string; head: string; body: string; icon: string }
const PANELS: Panel[] = [
  { kick: "CHINA - DISASTER", head: "26 KILLED IN FUJIAN TUNNEL FIRE", body: "Truck fire in an expressway tunnel; state media put the toll at 26.", icon: "fire" },
  { kick: "INDONESIA - OFFICIAL", head: "PAPUA TOLL REACHES 64, OFFICIAL", body: "Police count 62 dead in Papua and 2 in Kendari; 11,111 displaced.", icon: "crowd" },
  { kick: "PAKISTAN - CONFLICT", head: "5 KILLED, HOSTAGES HELD AT MINE", body: "Militants seized the Reko Diq copper and gold site in Balochistan.", icon: "mine" },
  { kick: "UNITED STATES - JOBS", head: "PAYROLLS FALL 6,000, NOT +90,000", body: "November print missed consensus near +90,000; jobless rate 4.0%.", icon: "chart" },
  { kick: "TECH - MARKETS", head: "NVIDIA FALLS 7.81% TO 138.81", body: "Late quarterly filing and control flaws disclosed after the close.", icon: "chip" },
  { kick: "CRYPTO - MARKETS", head: "BITCOIN CLOSES AT 45,500", body: "Flash low near 42,000 in the evening rout; close held at 45,500.", icon: "coin" },
  { kick: "GAMBIA - ELECTION DAY", head: "POLLS OPEN, BARROW SEEKS TERM 3", body: "1,146,474 registered voters at 1,773 stations; results due Sunday.", icon: "vote" },
  { kick: "RUSSIA - DISASTER", head: "5 KILLED IN SAROV CENTRE BLAST", body: "Explosion at a nuclear research centre in Sarov killed five.", icon: "blast" },
  { kick: "GULF - SHIPPING", head: "TWO TANKERS BURN OFF UAE COAST", body: "Tankers caught fire off Fujairah after attacks near Hormuz.", icon: "ship" },
  { kick: "IRAN - CLAIM ONLY", head: "CLAIM: 3 TANKERS HIT MINES", body: "IRGC claim, no vessel named; not independently verified.", icon: "claim" },
  { kick: "AI - BUSINESS", head: "OPENAI RUNS 20% BELOW OUTLOOK", body: "Annualised revenue near 50 billion, per the Wall Street Journal.", icon: "ai" },
  { kick: "GAZA - HEALTH", head: "12 CAMPS FLOOD, MENINGITIS UP", body: "Storms flooded displacement camps overnight as cases rose.", icon: "rain" },
  { kick: "CLIMATE - UNITED NATIONS", head: "EL NINO STRONGEST ON RECORD", body: "UN weather agency: strongest since records began in 1950.", icon: "sun" },
  { kick: "SAUDI ARABIA - DEFENCE", head: "MISSILE AIMED AT RIYADH DOWNED", body: "Air defences intercepted a Houthi missile bound for Riyadh.", icon: "shield" },
  { kick: "ETHIOPIA - POLITICS", head: "LAWMAKERS BACK PRESIDENT PLAN", body: "Parliament approved a presidential system centred on Abiy.", icon: "hall" },
  { kick: "UNITED STATES - JUSTICE", head: "COURTS REFUSE TO HALT EXECUTION", body: "Hasan firing-squad execution cleared to proceed on Saturday.", icon: "gavel" },
  { kick: "TUNISIA - MIGRATION", head: "23 MIGRANTS DEAD OFF THE COAST", body: "At least 23 dead, including four children, off Tunisia.", icon: "boat" },
  { kick: "HORMUZ - UNITED STATES", head: "2ND MINE-LAYING DRONE DESTROYED", body: "US forces destroyed a second Iranian mine-laying drone craft.", icon: "drone" },
  { kick: "CHIPS - MARKETS", head: "AMD -8.01%, BROADCOM -7.82%", body: "Chip rout spread from Nvidia across the whole sector.", icon: "chip" },
  { kick: "FOOTBALL - UNDER-17", head: "QUARTER-FINAL LINE-UP IS SET", body: "Last eight confirmed; semi-finals scheduled for 10 December.", icon: "ball" },
];
const BRIEFS: string[] = [
  "DOW FALLS 0.77% TO 50,760.79 AT THE CLOSE",
  "NIKKEI FALLS 2.70% IN TOKYO SELL-OFF",
  "FTSE RISES 0.46% AND DAX RISES 0.40%",
  "GOLD RISES 0.33% TO 3,783.3 AN OUNCE",
  "BRENT CRUDE AT 91.63 A BARREL AT CLOSE",
  "VIX JUMPS 17.39% TO 21.67 ON RISK-OFF DAY",
  "REVISIONS CUT 78,000 FROM SEPT-OCT JOBS",
  "WAGES RISE 0.2% IN MONTH, 3.0% IN YEAR",
  "178,000 LEAVE LABOUR FORCE, RATE 61.8%",
  "HOSPITALITY SHEDS 31,000 JOBS IN NOVEMBER",
  "GOVERNMENT PAYROLLS FALL 12,000 IN MONTH",
  "FACTORIES ADD 13,000 JOBS IN NOVEMBER",
  "CRYPTO LIQUIDATIONS TOP 3.9 BILLION",
  "529,129 TRADERS LIQUIDATED IN 24 HOURS",
  "BITCOIN FUNDS POST RECORD NOV OUTFLOWS",
  "ETHER CLOSES FRIDAY AT 1,414.43, DOWN",
  "RUSSIA SUMMONS UK AND FRENCH ENVOYS",
  "PARIS AND LONDON CALL TRANSCRIPT FAKE",
  "LAVROV AT DOHA: MOSCOW JUDGES BY ACTIONS",
  "PUTIN IN ST PETERSBURG FOR SHIP LAUNCH",
  "EU: RECENT ATTACKS MAY BE WAR CRIMES",
  "STRIKES KILL 8, INJURE 59 ACROSS UKRAINE",
  "HEZBOLLAH PROTESTS TURN TENSE IN BEIRUT",
  "GAZA HOSPITALS WARN FUEL NEARLY GONE",
  "WARREN URGES CONGRESS TO CUT WAR FUNDS",
  "TRUMP: PUTIN NOT EXPECTED AT FLORIDA G20",
  "PRINCETON GRADUATE FREED BY COURT ORDER",
  "HUANG TESTIMONY TEXT PUBLISHED IN FULL",
  "EX-NASA WORKER ADMITS ROVER WHEEL THEFT",
  "RARE WHITE LION CUBS BORN, KEEPERS SAY",
  "UZBEK RULING PARTY TAKES A NEW NAME",
  "PLANE DROPS LEAFLETS OVER HAVANA",
  "OECD CUTS ARGENTINA 2026 VIEW TO 0.8%",
  "WALTZ NAMED WHITE HOUSE SPOKESMAN",
  "WAMENA TOLL 39, HIGHEST OF PAPUA TOWNS",
  "69 INJURED IN PAPUA UNREST, POLICE SAY",
  "GAMBIA VOTES WITH MARBLES, AS SINCE 1965",
  "FED MEETS 8-9 DEC, HIKE TO 4.1% EXPECTED",
  "PANDEMIC READINESS GAPS FOUND IN REPORT",
  "PAPUA: 8 OF FIRST DEAD WERE CHILDREN",
];

// ---- Small spot illustrations drawn from plain shapes ----
function drawIcon(kind: string, x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, PAPER_DARK);
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  if (kind === "fire" || kind === "blast") {
    fillRect(cx - 3, cy + 2, 6, 12, RED); fillRect(cx - 7, cy + 6, 14, 8, GOLD);
    fillRect(cx - 2, cy - 8, 4, 10, RED_DARK); fillRect(cx - 10, cy + 12, 20, 2, INK);
  } else if (kind === "ship" || kind === "boat") {
    fillRect(x + 6, cy + 4, w - 12, 5, INK); fillRect(cx - 2, cy - 10, 4, 14, INK);
    fillRect(cx + 2, cy - 10, 10, 8, RED); hLine(x + 4, cy + 12, w - 8, SEA, 2);
  } else if (kind === "chart") {
    vLine(x + 8, y + 6, h - 12, INK); hLine(x + 8, y + h - 7, w - 14, INK);
    for (let i = 0; i < 5; i++) fillRect(x + 13 + i * 9, y + h - 7 - (14 - i * 3), 5, 14 - i * 3, i > 2 ? RED : INK);
  } else if (kind === "chip" || kind === "ai") {
    frame(cx - 11, cy - 11, 22, 22, INK, 2); fillRect(cx - 5, cy - 5, 10, 10, RED);
    for (let i = -8; i <= 8; i += 8) { hLine(cx - 17, cy + i, 6, INK, 2); hLine(cx + 11, cy + i, 6, INK, 2); }
  } else if (kind === "coin") {
    for (let yy = -12; yy <= 12; yy++) for (let xx = -12; xx <= 12; xx++) if (xx * xx + yy * yy <= 144) setPx(cx + xx, cy + yy, GOLD);
    drawText(cx - 6, cy - 7, "B", 2, INK);
  } else if (kind === "vote" || kind === "hall") {
    fillRect(x + 8, cy - 4, w - 16, 14, PAPER); frame(x + 8, cy - 4, w - 16, 14, INK, 1);
    hLine(x + 8, cy - 12, w - 16, RED, 3); fillRect(cx - 6, cy - 1, 3, 3, RED); fillRect(cx + 3, cy - 1, 3, 3, BLUE);
  } else if (kind === "ball") {
    for (let yy = -12; yy <= 12; yy++) for (let xx = -12; xx <= 12; xx++) if (xx * xx + yy * yy <= 144) setPx(cx + xx, cy + yy, PAPER);
    fillRect(cx - 4, cy - 4, 8, 8, INK); hLine(cx - 12, cy, 8, INK); hLine(cx + 4, cy, 8, INK);
  } else if (kind === "sun") {
    for (let yy = -8; yy <= 8; yy++) for (let xx = -8; xx <= 8; xx++) if (xx * xx + yy * yy <= 64) setPx(cx + xx, cy + yy, GOLD);
    for (let a = 0; a < 8; a++) { const dx = [0, 10, 14, 10, 0, -10, -14, -10][a], dy = [-14, -10, 0, 10, 14, 10, 0, -10][a]; fillRect(cx + dx - 1, cy + dy - 1, 3, 3, RED); }
  } else if (kind === "rain" || kind === "crowd") {
    hLine(x + 8, cy - 10, w - 16, GREY, 4);
    for (let i = 0; i < 6; i++) vLine(x + 12 + i * 8, cy - 2, 10, SEA, 2);
    if (kind === "crowd") { fillRect(x + 10, cy + 10, 5, 5, INK); fillRect(x + 22, cy + 10, 5, 5, RED); fillRect(x + 34, cy + 10, 5, 5, BLUE); }
  } else {
    frame(x + 8, y + 8, w - 16, h - 16, INK, 1);
    drawText(cx - 6, cy - 7, "!", 2, RED);
  }
}

// ---- Page assembly ----
fillAll(PAPER);
const MX = 16, PW = W - 2 * MX;

// Masthead
hLine(MX, 8, PW, INK, 3); hLine(MX, 13, PW, INK, 1);
drawTextC(MX, 18, PW, "THE DAILY LEDGER", 5, INK);
drawTextC(MX, 56, PW, "SATURDAY 5 DECEMBER 2026 - WORLD NEWS IN ONE PAGE - 61 STORIES", 1, RED_DARK);
hLine(MX, 66, PW, INK, 1); hLine(MX, 69, PW, INK, 3);

// Market stat strip
fillRect(MX, 74, PW, 26, PAPER_DARK);
drawText(MX + 8, 78, "S&P 500 7,297.07 -1.47%", 1, INK);
drawText(MX + 190, 78, "NASDAQ 24,186.78 -2.37%", 1, INK);
drawText(MX + 386, 78, "DOW 50,760.79 -0.77%", 1, INK);
drawText(MX + 566, 78, "NIKKEI -2.70%", 1, RED);
drawText(MX + 676, 78, "FTSE +0.46%", 1, GREEN);
drawText(MX + 786, 78, "DAX +0.40%", 1, GREEN);
drawText(MX + 886, 78, "BRENT 91.63", 1, INK);
drawText(MX + 8, 89, "GOLD 3,783.3 +0.33%", 1, INK);
drawText(MX + 190, 89, "BTC CLOSE 45,500", 1, RED);
drawText(MX + 386, 89, "PAYROLLS -6,000 VS +90,000", 1, RED);
drawText(MX + 566, 89, "JOBLESS 4.0%", 1, INK);
drawText(MX + 676, 89, "VIX 21.67 +17.39%", 1, RED);
drawText(MX + 786, 89, "NVDA 138.81 -7.81%", 1, RED);
drawText(MX + 912, 89, "EUR 1.08", 1, INK);

// Hero: the day's biggest story
const HY = 106, HH = 178;
frame(MX, HY, PW, HH, INK, 2);
// Hero picture: sea, jet, parachute, rescue boat
const PX0 = MX + 8, PY0 = HY + 8, PWID = 372, PH = HH - 16;
fillRect(PX0, PY0, PWID, PH, SEA);
fillRect(PX0, PY0 + PH - 34, PWID, 34, BLUE);
for (let i = 0; i < 9; i++) hLine(PX0 + 10 + i * 40, PY0 + PH - 26 + (i % 3) * 7, 22, PAPER, 2);
// jet silhouette, nose down
for (let i = 0; i < 44; i++) fillRect(PX0 + 60 + i, PY0 + 30 + Math.floor(i / 3), 3, 3, INK);
fillRect(PX0 + 52, PY0 + 52, 26, 6, INK); fillRect(PX0 + 96, PY0 + 40, 20, 5, INK);
fillRect(PX0 + 58, PY0 + 24, 8, 12, RED);
// parachute and pilot
hLine(PX0 + 218, PY0 + 34, 56, RED, 4); hLine(PX0 + 224, PY0 + 30, 44, RED, 3);
vLine(PX0 + 226, PY0 + 38, 22, INK); vLine(PX0 + 264, PY0 + 38, 22, INK);
fillRect(PX0 + 242, PY0 + 60, 7, 12, INK); fillRect(PX0 + 243, PY0 + 54, 5, 6, GOLD);
// rescue boat
fillRect(PX0 + 210, PY0 + PH - 40, 92, 10, PAPER); fillRect(PX0 + 236, PY0 + PH - 50, 34, 10, PAPER);
vLine(PX0 + 250, PY0 + PH - 64, 14, INK); drawText(PX0 + 222, PY0 + PH - 38, "RESCUE", 1, INK);
drawText(PX0 + 10, PY0 + 8, "STRAIT OF HORMUZ", 1, PAPER);
// Hero words
const TX = MX + 396;
drawText(TX, HY + 10, "TOP STORY - HORMUZ", 1, RED);
drawText(TX, HY + 24, "PILOT SAFE AFTER", 4, INK);
drawText(TX, HY + 56, "F-16 GOES DOWN", 4, INK);
drawText(TX, HY + 88, "NEAR HORMUZ", 4, RED_DARK);
drawWrapped(TX, HY + 124, "A US F-16 went down near the Strait of Hormuz on Friday and its pilot ejected, was picked up from the water by a drone boat and is in good condition, CENTCOM confirmed. Cause under investigation; Pentagon treats it as a likely shoot-down.", 92, 1, INK_SOFT, 2, 5);
drawText(TX, HY + 162, "WSJ FIRST REPORT - REUTERS AND CENTCOM CONFIRM RESCUE", 1, RED_DARK);

// Panel grid: 20 illustrated panels, 4 across, 5 down
const GY = HY + HH + 8, COLS = 4, ROWS = 5, GAP = 6;
const CW = Math.floor((PW - (COLS - 1) * GAP) / COLS), CHH = 78;
PANELS.forEach((p, i) => {
  const gx = MX + (i % COLS) * (CW + GAP), gy = GY + Math.floor(i / COLS) * (CHH + GAP);
  frame(gx, gy, CW, CHH, GREY, 1);
  drawIcon(p.icon, gx + 4, gy + 4, 46, CHH - 8);
  const tx = gx + 56;
  drawText(tx, gy + 5, p.kick, 1, RED_DARK);
  drawWrapped(tx, gy + 15, p.head, 30, 1, INK, 1, 2);
  drawWrapped(tx, gy + 33, p.body, 30, 1, INK_SOFT, 1, 4);
});

// Briefs: 40 more stories in four ruled columns
const BY = GY + ROWS * (CHH + GAP) + 4;
hLine(MX, BY, PW, INK, 2);
drawText(MX, BY + 5, "IN BRIEF - 40 MORE STORIES FROM FRIDAY 5 DECEMBER", 1, RED_DARK);
drawText(MX + 700, BY + 5, "ALL DATED 5 DEC 2026", 1, INK_SOFT);
const BCOLS = 4, BCW = Math.floor((PW - (BCOLS - 1) * GAP) / BCOLS);
BRIEFS.forEach((b, i) => {
  const col = Math.floor(i / 10), row = i % 10;
  const bx = MX + col * (BCW + GAP), by = BY + 18 + row * 19;
  if (col > 0) vLine(bx - 4, BY + 18, 190, GREY, 1);
  drawText(bx, by, String(i + 22).padStart(2, "0"), 1, RED);
  drawWrapped(bx + 20, by, b, 36, 1, INK, 1, 2);
});

// Timeline of the day
const TY = BY + 18 + 10 * 19 + 8;
hLine(MX, TY, PW, INK, 1);
drawText(MX, TY + 5, "THE DAY IN HOURS (UTC)", 1, RED_DARK);
const STOPS: [string, string][] = [["00", "GAMBIA POLLS OPEN 08 LOCAL"], ["05", "BTC FLASH LOW 41,541"], ["08", "PAPUA TOLL UPDATE"], ["13", "US JOBS PRINT LANDS"], ["17", "GAMBIA POLLS CLOSE"], ["21", "WALL ST CLOSE SEALS SELLOFF"]];
STOPS.forEach(([t, label], i) => {
  const sx = MX + 170 + i * 138;
  fillRect(sx, TY + 4, 5, 5, RED);
  drawText(sx - 8, TY + 12, t + ":00", 1, INK);
  drawWrapped(sx - 8, TY + 22, label, 20, 1, INK_SOFT, 1, 2);
});

// Date-check footer: what was kept out, and why
const FY = TY + 44;
hLine(MX, FY, PW, INK, 2);
drawWrapped(MX, FY + 5, "DATE CHECK - KEPT OUT AS NOT 5 DECEMBER NEWS: THE KYIV MALL STRIKE (3 DEC), THE BOLTON SENTENCING (4 DEC) AND THE FIJI 6.4 QUAKE (4 DEC). ONLY STORIES OF FRIDAY 5 DECEMBER 2026 APPEAR ABOVE. FIGURES AS REPORTED ON THE DAY; THE TANKER MINE STORY IS AN IRGC CLAIM, UNVERIFIED, AND IS LABELLED AS ONE.", 165, 1, INK_SOFT, 2, 3);
drawText(MX, FY + 34, "THE DAILY LEDGER - ONE PAGE, ONE DAY - DRAWN BY PROGRAM, NO PHOTOGRAPHS", 1, INK);
drawText(MX + 700, FY + 34, "PAGE 1 OF 1 - END OF THE DAY", 1, RED_DARK);
hLine(MX, FY + 45, PW, INK, 3);

// Write out, only where the harness points
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePng());
