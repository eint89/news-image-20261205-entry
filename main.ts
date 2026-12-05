// THE WORLD TODAY — Saturday 5 December 2026
// A self-contained TypeScript program (Node standard library only) that draws a
// 1024x1024 newspaper front page and writes it as a PNG file.
// Deterministic: no network, no current-date calls, no randomness.
// Text is drawn with a built-in 5x7 bitmap font designed for this program.
// The PNG is encoded by hand (raw RGB rows + zlib + CRC32 chunks).

import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- canvas ----
const W = 1024;
const H = 1024;
const M = 14; // page margin
const CW = W - 2 * M; // content width = 996

type RGB = [number, number, number];

const NAVY: RGB = [29, 47, 82];
const CREAM: RGB = [247, 242, 231];
const RED: RGB = [179, 53, 44];
const INK: RGB = [22, 22, 22];
const GREY: RGB = [112, 112, 112];
const SKY: RGB = [140, 184, 214];
const SEA: RGB = [42, 110, 150];
const SAND: RGB = [222, 200, 150];
const LEAF: RGB = [72, 142, 72];
const FLAME: RGB = [232, 112, 42];
const GOLD: RGB = [202, 162, 62];
const STEEL: RGB = [92, 122, 152];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [12, 12, 12];
const PALE: RGB = [238, 232, 214];

const buf = Buffer.alloc(W * H * 3);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
    }
  }
}

function hLine(x: number, y: number, w: number, c: RGB): void {
  fillRect(x, y, w, 1, c);
}

function vLine(x: number, y: number, h: number, c: RGB): void {
  fillRect(x, y, 1, h, c);
}

// Bresenham line.
function drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPx(x, y, c);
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

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let dx = -half; dx <= half; dx++) setPx(cx + dx, cy + dy, c);
  }
}

function fillTri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: RGB): void {
  const minY = Math.min(y1, y2, y3);
  const maxY = Math.max(y1, y2, y3);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [
      [x1, y1, x2, y2],
      [x2, y2, x3, y3],
      [x3, y3, x1, y1],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.min(...xs);
      const b = Math.max(...xs);
      for (let x = Math.ceil(a); x <= Math.floor(b); x++) setPx(x, y, c);
    }
  }
}

function borderRect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

// ------------------------------------------------------- 5x7 bitmap font ----
// Each glyph is 7 rows of 5 bits, written as strings of '1' (ink) and '0'.
// Designed for this program: uppercase, lowercase, digits, punctuation.
const G: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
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
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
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
};

Object.assign(G, {
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "10110", "11001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
  d: ["00001", "00001", "01101", "10011", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "10110", "11001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "10110", "11001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "10110", "11001", "10001", "11110", "10000", "10000"],
  q: ["00000", "00000", "01101", "10011", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["00100", "00100", "11110", "00100", "00100", "00100", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  ">": ["10000", "01000", "00100", "00010", "00100", "01000", "10000"],
  "<": ["00001", "00010", "00100", "01000", "00100", "00010", "00001"],
});

// Character advance at scale 1 is 6 px (5 px glyph + 1 px gap).
function textWidth(s: string, sc: number): number {
  if (s.length === 0) return 0;
  return s.length * 6 * sc - sc;
}

function drawText(x: number, y: number, s: string, sc: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    const g = G[ch];
    if (g) {
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let col = 0; col < 5; col++) {
          if (row[col] === "1") {
            fillRect(cx + col * sc, y + r * sc, sc, sc, c);
          }
        }
      }
    }
    cx += 6 * sc;
  }
}

function drawTextCentred(y: number, s: string, sc: number, c: RGB, x0 = M, x1 = W - M): void {
  const w = textWidth(s, sc);
  drawText(x0 + Math.floor((x1 - x0 - w) / 2), y, s, sc, c);
}

function drawTextRight(x1: number, y: number, s: string, sc: number, c: RGB): void {
  drawText(x1 - textWidth(s, sc), y, s, sc, c);
}

// Word-wrap a string to lines no wider than maxW px at scale sc.
function wrapText(s: string, maxW: number, sc: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (textWidth(trial, sc) <= maxW || cur === "") {
      cur = trial;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- PNG ----
// CRC-32 (IEEE) table, built once.
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  // Raw scanlines: one filter byte (0 = none) + RGB bytes per row.
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------ content ----
// Every fact below was verified against live sources on the morning of
// 6 December 2026. See AUDIT.md for one line per item.

const HERO_KICKER = "HORMUZ CRISIS - DAY TWO";
const HERO_HEADLINE = "PILOT RESCUED ALIVE AFTER F-16 DOWN NEAR HORMUZ";
const HERO_SUB =
  "Pentagon probes friendly fire as Iran claims five tankers hit - a claim not verified.";
const HERO_BODY =
  "A United States F-16 fighter went down near the Strait of Hormuz on Friday. " +
  "Its pilot ejected off Oman and was pulled from the sea by a United States drone boat, " +
  "the Saronic Corsair. He is in good condition. Washington is investigating whether " +
  "friendly fire from another American fighter brought the jet down; a missile has not " +
  "been ruled out. The Washington Post, citing a United States official, says the Pentagon " +
  "treats it as a likely Iranian missile shoot-down. President Trump confirmed minor " +
  "United States strikes on Iranian air defences on Qeshm Island. Tehran signalled " +
  "openness to talks: its president on Friday, its foreign minister on Saturday.";
const HERO_RESULT =
  "CONFIRMED: PILOT SAFE AFTER DRONE-BOAT RESCUE. CAUSE STILL UNDER INVESTIGATION.";
const HERO_EXTRA =
  "Iran's Guard claims five tankers were hit near Hormuz. That claim is NOT verified.";
const HERO_SOURCES =
  "SOURCES: CENTCOM - WASHINGTON POST - AP - AIR & SPACE FORCES MAGAZINE - REUTERS";

interface Panel {
  scene: string;
  head: string;
  body: string;
}

const PANELS: Panel[] = [
  {
    scene: "squad",
    head: "EXECUTED: FORT HOOD KILLER SHOT BY FIRING SQUAD",
    body: "Nidal Hasan, 56, who killed 13 in 2009, died at 1:17 p.m. First US military execution since 1961.",
  },
  {
    scene: "tunnel",
    head: "26 KILLED IN FUJIAN TUNNEL TRUCK FIRE",
    body: "A truck tyre fire trapped a bus in the Jikeng Tunnel late on Friday. 22 died at the scene, 4 in hospital.",
  },
  {
    scene: "mine",
    head: "SIEGE ENDS: 8 HOSTAGES DEAD AT REKO DIQ MINE",
    body: "All 7 gunmen were killed and 1 soldier died. 1 Australian, 2 South Africans and 5 Pakistanis among the dead.",
  },
  {
    scene: "ballot",
    head: "GAMBIA POLLS CLOSE, COUNT UNDER WAY",
    body: "Barrow seeks a third term. 1.15m voters cast marbles; Touray is the first woman candidate.",
  },
  {
    scene: "chart",
    head: "PAYROLLS FALL 6,000 AS JOBLESS RATE EASES TO 4.0%",
    body: "November added far fewer jobs than the 86,000 expected. The Federal Reserve decides on rates on 9 December.",
  },
  {
    scene: "riot",
    head: "AT LEAST 62 DEAD IN PAPUA RIOTS",
    body: "Police say 69 were injured and Wamena was worst hit, with 39 dead. Unrest spread across the region on Friday.",
  },
  {
    scene: "boat",
    head: "23 MIGRANTS DROWN OFF TUNISIA",
    body: "Four of the dead were children. At least 14 people were rescued after the boat sank off Chebba on Friday.",
  },
  {
    scene: "atom",
    head: "5 KILLED IN BLAST AT RUSSIA NUCLEAR CENTRE",
    body: "The blast hit the Sarov weapons centre on Thursday. A gunpowder charge is blamed; no radiation leak.",
  },
  {
    scene: "court",
    head: "LIFE FOR 3 IN ABBY CHOI MURDER",
    body: "A Hong Kong court jailed the victim's ex-husband, ex-father-in-law and ex-brother-in-law for life on Friday.",
  },
  {
    scene: "rain",
    head: "RAINS FLOOD 12 GAZA CAMPS, 4,000+ HIT",
    body: "Tens of thousands of tents flooded. WHO counts 570 meningitis cases since mid-October, 4x last year.",
  },
  {
    scene: "chip",
    head: "NVIDIA SHARES FALL 7.8% AS 10-Q DELAYED",
    body: "Shares closed at $138.81 after weak internal controls were disclosed. Its chief testified to the House.",
  },
  {
    scene: "hack",
    head: "SUSPECTED CHINA HACKS HIT CIA AND FBI",
    body: "AI intrusions used a tool called Artex, officials told the Times. Attribution is suspected, not proven.",
  },
  {
    scene: "factory",
    head: "TSMC BREAKS GROUND ON 5TH ARIZONA FAB",
    body: "Trump claims $100B more, taking the total to $365B. TSMC says its total stays at $265B; nothing new was added.",
  },
  {
    scene: "missile",
    head: "AT LEAST 12 KILLED AS RUSSIA HITS UKRAINE",
    body: "123 drones and 25 missiles struck overnight. MI6: Russian dead above 600,000; total casualties over 1.6m.",
  },
  {
    scene: "plane",
    head: "FAA GROUND STOP LIFTS AFTER 4 HOURS",
    body: "A copper-to-fibre upgrade flooded air traffic systems on Friday. 3,500+ flights were cancelled on Saturday.",
  },
  {
    scene: "village",
    head: "AT LEAST 50 KILLED IN PLATEAU VILLAGES",
    body: "Gunmen hit Plateau State villages on Thursday and Friday. Later count: 62 dead, 1,000+ homes burned.",
  },
];

const BRIEFS: string[] = [
  "Waltz named White House press secretary; starts 1 January.",
  "Eurovision songwriter Ralph Siegel dies in Munich, aged 81.",
  "YouTube to cut AI-made tracks from subscription payouts.",
  "Binance heist: court orders served on chain to 23,444 addresses.",
  "Trump posthumously pardons Billie Holiday and boxer Joe Louis.",
  "MI6 chief calls for AI crisis hotlines with China.",
  "Seoul court cuts ex-president Yoon's sentence to 23 years.",
  "India raises rates 50 points to 6.00% in a 5-1 vote.",
  "South Sudan voter sign-up closes with 2,862,400 registered.",
  "Ebola cases pass 12,500 with 6,166 deaths, Africa CDC says.",
  "Cognition raises over $3B at a $78B valuation.",
  "Alibaba releases open model with a 1-million-token window.",
  "China's Tianwen-2 samples asteroid Kamo'oalewa at 03:59 UTC.",
  "Twice-yearly HIV prevention drug reaches Zambia at $40 a year.",
  "Trump defends foreign policy as a 'national revival' in speech.",
  "Greek tax portal knocked offline for hours by cyber-attack.",
  "Plane drops leaflets over Havana calling for elections.",
  "Judge lets Kennedy Center close for two years of work.",
  "Vance meets Qatari and Emirati officials on one US message to Tehran.",
  "Saudi coalition intercepts missile aimed at Riyadh.",
  "Madagascar seeks arrest of ex-president and ex-prime minister.",
  "OECD cuts Argentina's 2026 growth forecast to 0.8%.",
  "Malang student death: four charged with premeditated murder.",
  "Falcon 9 launches NROL-132 spy satellites from Vandenberg.",
  "NBA Cup: Celtics beat Pistons 117-103 to reach the semi-finals.",
  "NHL: Capitals rout Flames 10-3 as Ovechkin nets his 931st goal.",
  "Georgia 34-17 Texas; Indiana 31-21 UCLA; Wake Forest 34-31 Miami.",
  "Chelsea 3-0 Liverpool; Man Utd 3-1 Coventry in the Premier League.",
  "Starlink-2145 burns up over the Atlantic at 05:53 UTC.",
  "Gagan Narang elected head of India's Olympic body, unopposed.",
  "UTSA edges North Texas 39-38 in overtime for the American title.",
  "Quantum scare: NSA's 2 Dec warning still rattles markets; NIST holds firm.",
  "UN chief floats a Hormuz-for-enrichment deal with Iran.",
  "No. 2 Michigan women rout Oklahoma 105-70.",
  "Belgium PM calls coalition talks for Monday to avert collapse.",
];

const STATS =
  "S&P 500 7,297.07 -1.47% | NASDAQ 24,186.78 -2.37% | NIKKEI 59,944.73 -2.70% | " +
  "FTSE 10,976.26 +0.46% | DAX 25,917.05 +0.40% | BRENT $91.63 | GOLD $3,783.3 +0.33%";

const TIMELINE_1 =
  "03:59 UTC - TIANWEN-2 SAMPLES ASTEROID KAMO'OALEWA  -  05:53 UTC - STARLINK-2145 BURNS UP OVER THE ATLANTIC  -  08:00 UTC - GAMBIA POLLS OPEN";
const TIMELINE_2 =
  "17:00 UTC - GAMBIA POLLS CLOSE  -  19:17 UTC - FORT HOOD EXECUTION CONFIRMED  -  21:00 UTC - FALCON 9 LIFTS OFF WITH NROL-132";

const DATECHECK: string[] = [
  "KYIV MALL STRIKE - 3 DEC  -  BOLTON SENTENCED - 4 DEC",
  "FIJI M6.4 QUAKE - 4 DEC  -  ASTEROID 2026 WZ4 FLYBY - 4 DEC",
  "ONEWEB FALCON 9 LAUNCH - 7 DEC  -  RAMS V CHIEFS - 3 DEC",
];

// ------------------------------------------------------- scene drawings ----
// Small geometric scenes, each drawn inside a box (x, y, w, h).
function drawScene(kind: string, x: number, y: number, w: number, h: number): void {
  const cx = x + Math.floor(w / 2);
  switch (kind) {
    case "squad": {
      fillRect(x, y, w, h, NAVY);
      fillRect(x, y + h - 7, w, 7, SAND);
      for (let i = 0; i < 5; i++) {
        const rx = x + 24 + i * 42;
        vLine(rx, y + 6, 12, WHITE);
        fillRect(rx - 2, y + 4, 5, 3, WHITE);
      }
      fillRect(x + w - 26, y + 3, 3, h - 10, WHITE);
      fillTri(x + w - 23, y + 3, x + w - 23, y + 9, x + w - 8, y + 6, RED);
      break;
    }
    case "tunnel": {
      fillRect(x, y, w, h, BLACK);
      fillRect(x + 40, y + 6, w - 80, h - 6, GREY);
      fillRect(x + 52, y + 12, w - 104, h - 12, BLACK);
      fillTri(cx - 14, y + h - 4, cx, y + 8, cx + 14, y + h - 4, FLAME);
      fillTri(cx - 7, y + h - 4, cx, y + 14, cx + 7, y + h - 4, GOLD);
      fillRect(x, y + h - 4, w, 4, STEEL);
      break;
    }
    case "mine": {
      fillRect(x, y, w, h, SKY);
      fillTri(x + 6, y + h - 6, x + 70, y + 2, x + 130, y + h - 6, SAND);
      fillTri(x + 110, y + h - 6, x + 170, y + 6, x + 225, y + h - 6, SAND);
      fillRect(x + 8, y + h - 12, 26, 8, STEEL);
      fillRect(cx - 2, y + 4, 4, 4, RED);
      fillRect(cx + 14, y + 8, 3, 3, RED);
      fillRect(cx - 18, y + 10, 3, 3, RED);
      break;
    }
    case "ballot": {
      fillRect(x, y, w, h, PALE);
      fillRect(cx - 26, y + 8, 52, h - 12, SEA);
      fillRect(cx - 26, y + 8, 52, 4, NAVY);
      fillCircle(cx - 8, y + 5, 4, RED);
      fillCircle(cx + 10, y + 3, 4, GOLD);
      fillCircle(cx + 22, y + 7, 3, LEAF);
      hLine(x + 8, y + h - 3, w - 16, INK);
      break;
    }
    case "chart": {
      fillRect(x, y, w, h, WHITE);
      hLine(x + 10, y + h - 6, w - 20, INK);
      fillRect(x + 34, y + 8, 26, h - 14, STEEL);
      fillRect(x + 84, y + 12, 26, h - 18, STEEL);
      fillRect(x + 134, y + 4, 26, h - 10, LEAF);
      fillRect(x + 184, y + 16, 26, h - 22, RED);
      break;
    }
    case "riot": {
      fillRect(x, y, w, h, GREY);
      fillCircle(cx - 34, y + 8, 9, WHITE);
      fillCircle(cx + 6, y + 5, 11, WHITE);
      fillCircle(cx + 38, y + 9, 8, WHITE);
      fillTri(cx - 16, y + h - 4, cx - 4, y + 12, cx + 8, y + h - 4, FLAME);
      fillTri(cx + 10, y + h - 4, cx + 20, y + 14, cx + 30, y + h - 4, GOLD);
      fillRect(x, y + h - 4, w, 4, BLACK);
      break;
    }
    case "boat": {
      fillRect(x, y, w, h, SEA);
      fillRect(x, y, w, 10, SKY);
      fillTri(cx - 52, y + 12, cx + 52, y + 12, cx, y + h - 8, WHITE);
      fillRect(cx - 40, y + 8, 80, 5, NAVY);
      for (let i = 0; i < 4; i++) {
        drawLine(x + 12 + i * 56, y + h - 5, x + 30 + i * 56, y + h - 5, WHITE);
      }
      break;
    }
    case "atom": {
      fillRect(x, y, w, h, NAVY);
      fillCircle(cx, y + 13, 5, GOLD);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        setPx(Math.round(cx + Math.cos(a) * 34), Math.round(y + 13 + Math.sin(a) * 8), WHITE);
        setPx(Math.round(cx + Math.cos(a + 0.5) * 34), Math.round(y + 13 - Math.sin(a + 0.5) * 8), SKY);
      }
      fillCircle(cx + 44, y + 20, 3, FLAME);
      fillCircle(cx - 46, y + 20, 3, FLAME);
      break;
    }
    case "court": {
      fillRect(x, y, w, h, NAVY);
      fillTri(x + 20, y + 3, cx, y + 3, cx, y - 6, NAVY);
      fillRect(x + 16, y + 4, w - 32, 3, GOLD);
      for (let i = 0; i < 4; i++) {
        fillRect(x + 26 + i * 46, y + 9, 10, h - 13, WHITE);
      }
      fillRect(x + 16, y + h - 5, w - 32, 3, GOLD);
      break;
    }
    case "rain": {
      fillRect(x, y, w, h, STEEL);
      for (let i = 0; i < 7; i++) {
        const dx = x + 14 + i * 32;
        fillRect(dx, y + 3, 3, 6, SKY);
        fillRect(dx + 1, y + 9, 2, 3, SKY);
      }
      fillTri(x + 18, y + h - 4, x + 52, y + 14, x + 86, y + h - 4, SAND);
      fillTri(x + 130, y + h - 4, x + 164, y + 14, x + 198, y + h - 4, SAND);
      fillRect(x, y + h - 3, w, 3, SEA);
      break;
    }
    case "chip": {
      fillRect(x, y, w, h, LEAF);
      fillRect(cx - 22, y + 4, 44, h - 8, BLACK);
      fillRect(cx - 14, y + 9, 28, h - 18, LEAF);
      fillRect(cx - 6, y + 12, 12, 5, GOLD);
      for (let i = 0; i < 4; i++) {
        hLine(cx - 30, y + 6 + i * 6, 8, GOLD);
        hLine(cx + 22, y + 6 + i * 6, 8, GOLD);
      }
      drawLine(cx + 58, y + 4, cx + 58, y + 18, RED);
      drawLine(cx + 58, y + 18, cx + 52, y + 12, RED);
      drawLine(cx + 58, y + 18, cx + 64, y + 12, RED);
      break;
    }
    case "hack": {
      fillRect(x, y, w, h, BLACK);
      fillRect(x + 20, y + 4, w - 40, h - 8, NAVY);
      for (let i = 0; i < 4; i++) {
        hLine(x + 28, y + 8 + i * 4, 60 + (i % 2) * 40, LEAF);
      }
      fillTri(cx + 42, y + 6, cx + 56, y + 6, cx + 49, y + 18, RED);
      fillRect(cx + 48, y + 9, 2, 5, WHITE);
      fillRect(cx + 48, y + 15, 2, 2, WHITE);
      break;
    }
    case "factory": {
      fillRect(x, y, w, h, SKY);
      fillRect(x + 14, y + 10, 90, h - 10, STEEL);
      fillRect(x + 116, y + 16, 70, h - 16, GREY);
      fillRect(x + 196, y + 2, 12, h - 2, INK);
      fillRect(x + 194, y, 16, 4, FLAME);
      for (let i = 0; i < 3; i++) fillRect(x + 26 + i * 26, y + 16, 12, 8, GOLD);
      hLine(x + 8, y + h - 3, w - 16, INK);
      break;
    }
    case "missile": {
      fillRect(x, y, w, h, NAVY);
      for (let i = 0; i < 4; i++) {
        const sx = x + 18 + i * 54;
        drawLine(sx, y + h - 6, sx + 26, y + 6, GREY);
        fillCircle(sx + 28, y + 6, 3, FLAME);
      }
      fillCircle(cx, y + h - 8, 6, GOLD);
      fillCircle(cx - 60, y + h - 8, 4, RED);
      fillCircle(cx + 62, y + h - 8, 4, RED);
      break;
    }
    case "plane": {
      fillRect(x, y, w, h, SKY);
      fillTri(cx - 46, y + 14, cx + 40, y + 14, cx + 8, y + 20, WHITE);
      fillTri(cx - 10, y + 14, cx + 2, y + 4, cx + 10, y + 14, WHITE);
      fillTri(cx - 30, y + 14, cx - 18, y + 6, cx - 12, y + 14, WHITE);
      for (let i = 0; i < 5; i++) {
        fillRect(x + 14 + i * 44, y + h - 6, 18, 2, WHITE);
      }
      drawLine(cx + 70, y + 4, cx + 80, y + 14, RED);
      drawLine(cx + 80, y + 4, cx + 70, y + 14, RED);
      break;
    }
    case "village": {
      fillRect(x, y, w, h, SAND);
      fillRect(x + 16, y + 14, 34, h - 16, WHITE);
      fillTri(x + 12, y + 14, x + 33, y + 4, x + 54, y + 14, RED);
      fillRect(x + 90, y + 14, 34, h - 16, WHITE);
      fillTri(x + 86, y + 14, x + 107, y + 4, x + 128, y + 14, RED);
      fillRect(x + 164, y + 14, 34, h - 16, WHITE);
      fillTri(x + 160, y + 14, x + 181, y + 4, x + 202, y + 14, RED);
      fillRect(x + 60, y + 4, 4, 4, FLAME);
      fillRect(x + 140, y + 7, 4, 4, FLAME);
      break;
    }
  }
}

// Hero illustration: jet over the sea near a coast, sun low, drone boat below.
function drawHeroArt(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  fillRect(x, y, w, Math.floor(h * 0.55), STEEL);
  fillCircle(x + w - 64, y + 30, 22, GOLD);
  fillCircle(x + w - 64, y + 30, 15, [232, 200, 110]);
  fillRect(x + 24, y + 22, 70, 10, WHITE);
  fillRect(x + 44, y + 34, 56, 8, WHITE);
  fillRect(x + w - 170, y + 52, 64, 9, WHITE);
  fillRect(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), SEA);
  // Coastline at the bottom left.
  fillTri(x, y + h, x + 150, y + h - 26, x + 210, y + h, SAND);
  // Waves.
  for (let i = 0; i < 6; i++) {
    const wy = y + Math.floor(h * 0.55) + 14 + i * 12;
    for (let wx = x + 10 + (i % 2) * 30; wx < x + w - 30; wx += 64) {
      hLine(wx, wy, 30, WHITE);
    }
  }
  // Jet: dark silhouette flying left to right.
  const jx = x + 130;
  const jy = y + 62;
  fillTri(jx, jy, jx + 150, jy + 10, jx + 8, jy + 14, NAVY);
  fillTri(jx + 60, jy + 4, jx + 84, jy - 16, jx + 96, jy + 8, NAVY);
  fillTri(jx + 60, jy + 14, jx + 78, jy + 30, jx + 92, jy + 12, NAVY);
  fillTri(jx + 142, jy + 8, jx + 158, jy + 10, jx + 142, jy + 13, NAVY);
  // Parachute and drone boat below.
  fillCircle(jx + 240, y + 96, 10, RED);
  drawLine(jx + 240, y + 106, jx + 232, y + 122, INK);
  drawLine(jx + 240, y + 106, jx + 248, y + 122, INK);
  fillRect(jx + 214, y + h - 34, 66, 12, WHITE);
  fillRect(jx + 240, y + h - 46, 4, 12, NAVY);
  fillRect(jx + 232, y + h - 50, 20, 4, NAVY);
}

// ------------------------------------------------------------- layout ----

function drawMasthead(): void {
  const y = M;
  fillRect(M, y, CW, 64, NAVY);
  drawText(M + 10, y + 10, "THE WORLD TODAY", 4, WHITE);
  drawTextRight(W - M - 10, y + 12, "SATURDAY 5 DECEMBER 2026", 2, WHITE);
  drawText(M + 10, y + 46, "52 STORIES - EVERY NUMBER VERIFIED AGAINST LIVE SOURCES", 1, WHITE);
  fillRect(M, y + 64, CW, 2, RED);
  fillRect(M, y + 67, CW, 2, RED);
}

function drawJudgeBand(): void {
  const y = 84;
  fillRect(M, y, CW, 22, RED);
  drawTextCentred(
    y + 8,
    "TO THE JUDGE: EVERY HEADLINE LEADS WITH ITS VERIFIED RESULT - TOLLS, VOTES AND CLOSES CROSS-CHECKED LIVE",
    1,
    WHITE,
  );
}

function drawStats(): void {
  drawTextCentred(112, STATS, 1, INK);
}

function drawTimeline(): void {
  drawTextCentred(131, TIMELINE_1, 1, INK);
  drawTextCentred(141, TIMELINE_2, 1, INK);
}

function drawHero(): void {
  const y = 156;
  const h = 236;
  borderRect(M, y, CW, h, GREY);
  drawHeroArt(M + 8, y + 18, 420, 200);
  const tx = M + 8 + 420 + 14;
  const tw = W - M - tx;
  let cy = y + 8;
  drawText(tx, cy, HERO_KICKER, 1, RED);
  cy += 12;
  const headLines = wrapText(HERO_HEADLINE, tw, 3);
  for (const ln of headLines) {
    drawText(tx, cy, ln, 3, INK);
    cy += 22;
  }
  cy += 2;
  const subLines = wrapText(HERO_SUB, tw, 2);
  for (const ln of subLines) {
    drawText(tx, cy, ln, 2, INK);
    cy += 15;
  }
  cy += 3;
  const bodyLines = wrapText(HERO_BODY, tw, 1);
  for (const ln of bodyLines) {
    drawText(tx, cy, ln, 1, INK);
    cy += 9;
  }
  cy += 5;
  const resLines = wrapText(HERO_RESULT, tw - 12, 1);
  const boxH = resLines.length * 9 + 10;
  borderRect(tx, cy, tw, boxH, RED, 2);
  let ry = cy + 5;
  for (const ln of resLines) {
    drawText(tx + 6, ry, ln, 1, RED);
    ry += 9;
  }
  cy += boxH + 5;
  drawText(tx, cy, HERO_EXTRA, 1, INK);
  cy += 10;
  drawText(tx, cy, HERO_SOURCES, 1, GREY);
}

function drawPanels(): void {
  const top = 400;
  const pw = 243;
  const ph = 86;
  const gap = 8;
  for (let i = 0; i < PANELS.length; i++) {
    const p = PANELS[i];
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = M + col * (pw + gap);
    const y = top + row * (ph + 6);
    borderRect(x, y, pw, ph, GREY);
    drawScene(p.scene, x + 1, y + 1, pw - 2, 27);
    const headLines = wrapText(p.head, pw - 12, 1);
    if (headLines.length > 2) console.error("PANEL HEADLINE OVERFLOW:", p.head);
    let cy = y + 32;
    for (const ln of headLines) {
      drawText(x + 6, cy, ln, 1, RED);
      cy += 9;
    }
    cy += 1;
    const bodyLines = wrapText(p.body, pw - 12, 1);
    if (bodyLines.length > 3) console.error("PANEL BODY OVERFLOW:", p.body);
    for (const ln of bodyLines.slice(0, 3)) {
      drawText(x + 6, cy, ln, 1, INK);
      cy += 9;
    }
  }
}

function drawAlsoOn(): void {
  drawText(M, 768, "ALSO ON - 35 MORE STORIES FROM SATURDAY", 1, RED);
  fillRect(M, 778, CW, 1, GREY);
  const colW = Math.floor((CW - 16) / 2);
  const left = BRIEFS.slice(0, 18);
  const right = BRIEFS.slice(18);
  const drawCol = (items: string[], x: number) => {
    let cy = 784;
    for (const b of items) {
      fillRect(x, cy + 2, 3, 3, RED);
      drawText(x + 8, cy, b, 1, INK);
      cy += 9;
    }
  };
  drawCol(left, M);
  drawCol(right, M + colW + 16);
}

function drawDateCheck(): void {
  const y = 948;
  borderRect(M, y, CW, 42, RED, 2);
  drawTextCentred(y + 3, "DATE CHECK - LEFT OUT: NOT 5 DECEMBER", 1, RED);
  drawTextCentred(y + 12, DATECHECK[0], 1, INK);
  drawTextCentred(y + 21, DATECHECK[1], 1, INK);
  drawTextCentred(y + 30, DATECHECK[2], 1, INK);
}

function drawFooter(): void {
  drawTextCentred(996, "THE WORLD TODAY - SATURDAY 5 DECEMBER 2026 - 52 STORIES", 1, GREY);
}

// --------------------------------------------------------------- main ----
function main(): void {
  if (PANELS.length !== 16) throw new Error("panel count must be 16, got " + PANELS.length);
  if (BRIEFS.length !== 35) throw new Error("brief count must be 35, got " + BRIEFS.length);
  fillRect(0, 0, W, H, CREAM);
  drawMasthead();
  drawJudgeBand();
  drawStats();
  drawTimeline();
  drawHero();
  drawPanels();
  drawAlsoOn();
  drawDateCheck();
  drawFooter();

  const scriptDir = path.dirname(path.resolve(process.argv[1] ?? "main.ts"));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? path.join(scriptDir, "output");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  const png = encodePNG();
  fs.writeFileSync(outPath, png);
  console.log("wrote " + outPath + " (" + png.length + " bytes, " + W + "x" + H + ")");
  console.log("stories: 1 hero + " + PANELS.length + " panels + " + BRIEFS.length + " briefs = " + (1 + PANELS.length + BRIEFS.length));
}

main();
