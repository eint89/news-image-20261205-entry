# AUDIT — news-image-20261205 entry (self-audit, workdir only)

Build: main.ts (Node 22, standard library only: fs, path, zlib), hand-rolled
rasteriser + embedded 5x7 bitmap font + PNG encoder. No network, no external
assets, fonts or files read at runtime. Original pre-29/11 news palette
(navy #1D2F52, cream #F7F2E7, red #B3352C, gold #C9A227). Layout: masthead +
teaser + numbers + UTC timeline + 3 heroes + 15 mid panels + map band +
ALSO ON + DATE CHECK, per the locked MOTIF NEWS formula.

## Gates and how each was verified

1. Entrypoint / runtime: main.ts at workdir root; runs on the system Node
   v24.22.1 in this sandbox (uses only long-stable stdlib APIs; no
   version-specific features beyond type stripping of plain types).
   Verified by executing it four times in this session.
2. Output path: writes entry.png into MAKEFUN_OUTPUT_DIR when set, else the
   directory holding main.ts. It never touches process.cwd() (lesson from
   the news04 round-3 fix: the grader runs with cwd "/" read-only).
   Verified with MAKEFUN_OUTPUT_DIR pointed at three different directories.
3. Determinism: no Date, no Math.random, no environment-dependent data.
   Three consecutive runs produced byte-identical files (SHA-256
   3c5fa3fc7e1aaa29ecf264af3c300986e5841c66c0b0585615fd26912b2cc228).
4. Dimensions and size: entry.png measured 1024 x 1024 (PNG header and
   Pillow both report 1024x1024, RGB). Byte size: 50,607 bytes, well under
   the 1,048,576-byte cap (flat-colour design compresses well).
5. Grader simulation: main.ts alone in a read-only 0444/0555 directory,
   run with cwd "/" and MAKEFUN_OUTPUT_DIR pointing at a fresh writable
   directory, exits 0 and produces entry.png in the output directory
   only, mode 0644, byte-identical to the local runs.
6. Built across multiple steps: main.ts was written in three chunks, then
   revised in later edit passes (globe scene bug fix, 10 mid-panel bodies
   shortened, 34 briefs shortened), with a run + visual inspection
   between passes.
7. Legibility: full-size render inspected in crops; a 300px-wide downscale
   was rendered and inspected. Date line, masthead, section headers,
   hero headlines and panel headlines stay readable at 300px; body copy
   is dense by design (52 stories on one page) and is fully legible at
   full size. No garbled glyphs (single embedded bitmap font), no
   overlapping text in the final render, nothing clipped at the canvas
   edges. Revision pass fixed 10 mid-panel bodies and 34 briefs that
   were being cut mid-sentence / mid-word by the line caps.
8. Scrub: all files in this workdir were grepped (case-insensitive) for
   each of the six banned words and the one banned address string; zero
   matches in main.ts, README.md, LICENSE, AUDIT.md, entry.png metadata
   (PNG carries no text chunks) and .makefun/owner.json.
9. Story count: 52 stories — 3 hero panels (1-3) + 15 mid panels (4-18)
   + 34 numbered briefs (19-52). Counted from the data arrays in main.ts
   and from the numbered labels visible in the render.
10. Date discipline: every panel and brief is a Saturday 5 December 2026
    item: events that happened on 5 Dec in some timezone, were first
    reported on 5 Dec (overnight IST cycle), or are scheduled for 5 Dec
    (marked TODAY). The red DATE CHECK band names ten excluded stories
    with their real dates (2-4 Dec).
11. Claims handling: the Reko Diq hostage count carries a CLAIM-style
    treatment (BLF claims 20+, officials say 3-4, numbers unverified)
    in the hero WHY line and in brief 28's framing; status chips used
    throughout: CONFIRMED / OFFICIAL / CLAIM / TODAY, with the legend
    in the footer.
12. Repo: created after the 2026-12-05T00:00Z open, public, OSI licence
    (MIT), .makefun/owner.json exactly 57 bytes naming the BVb3 wallet.

## Facts verified (sources in main.ts per story)

- Fort Hood: execution Sat 5 Dec 1 pm CST (19:00 UTC), Nidal Hasan, 56,
  firing squad; Supreme Court declined Fri to halt; first military
  execution since 1961 (Pvt John Bennett, hanged), first military
  firing squad since 1945 (Pvt Eddie Slovik); 13 killed, 31 wounded
  2009; 70+ victim families travelling (AP, Reuters, USA TODAY, NY Post).
- Reko Diq: attack on Barrick camp, Balochistan; CM Sarfraz Bugti
  confirmed hostages incl. foreigners on Sat; BLF claims 20+ incl. 2
  South Africans + 1 Australian; military official says 3-4, no
  casualties; Barrick confirmed (Reuters, Dawn, PICSS).
- Gambia: polls Sat 8 am-5 pm, 1,146,474 voters, 1,773 stations, 7
  candidates, Barrow 3rd term, marble ballot, no runoff, winner sworn
  in 19 Jan 2027 (The Point, AP, VON, CDD West Africa).
- Chess: Game 9 draw in 41 moves, Sindarov leads 5.5-3.5, Gukesh played
  1...g6 Modern Defence, rest day Sat, Game 10 Sun 15:00 CET, $2.5m
  match, first to 7.5 (Chess.com, FIDE, lavichess).
- Bitcoin: fell below $50,000 Fri afternoon, $49,752 (WSJ), ~$48,688
  later; first time since Aug 2024; down ~15% on the week, worst week
  since Nov 2022; NSA Dec 2 AI/encryption warning; market cap below
  $1tn (WSJ, Barron's, Investopedia, NY Post).
- Bolton: sentenced Fri to 6 months, $2.25m fine, Judge Theodore Chuang,
  1,000+ pages of notes to family, report by 8 Feb (AP, CNN, WSJ).
- Premier League MW14 Sat: Chelsea-Liverpool 12:30, Villa-Palace,
  Bournemouth-Hull, Leeds-Ipswich, Man Utd-Coventry 15:00,
  Forest-Brighton 17:30, Brentford-Man City 20:00 (TNT, NBC).
- College football Sat: ACC Miami-Wake Forest noon ET, SEC Georgia-Texas
  4 pm ET, Big Ten Indiana-UCLA 8 pm ET; last title weekend, playoff
  grows to 24 in 2027 (NBC, CFB Select).
- SMAT: Andhra chased 204 in 19.1 overs to beat Punjab, Baroda beat
  Vidarbha; final Baroda v Andhra Sun 6 Dec 11:00 GMT Nagpur
  (Cricbuzz, BCCI, The SportsTak).
- Madagascar warrant (Justice Ministry), Tunisia boat 23 dead (Reuters),
  Trump G20 / Lavrov (Reuters), UN $2.8bn Horn appeal, Gaza rains,
  Germany summons Russian envoy, WMO El Nino into 2027, Vance Iran
  outreach, ADB $350m Bangladesh, Mamata apology, Amarinder returns,
  World Soil Day 5 Dec, Hanukkah night two.

## Residual risks I could not eliminate

- Built at ~00:30Z on 5 Dec, so this is the early edition: the day's
  later news (match results, execution outcome, Gambia count) is not in
  it. A refresh later in the day can add it; the finisher leg is blocked
  by the lane execution-risk stop, so no submission is spent yet.
- Body text in the mid panels and briefs is small (single-page density
  for 52 stories); at a 300px downscale it is not individually readable,
  only the headlines, date and numbers are. This is a density trade-off,
  not an overflow defect.
- Continent shapes on the map band are stylised blocks, not coastlines;
  pins are placed in spread, non-overlapping positions matched by number
  to the panels rather than by precise geography.
- Scenes are simple editorial illustrations drawn from primitives, as
  required by the no-external-assets rule.
- Borderline items (Bitcoin, Bolton, chess Game 9) happened on 4 Dec in
  UTC/US time but were first reported on 5 Dec in IST; the comp rule
  allows "first reported on 5 December in any time zone" and the image
  frames the edition as the overnight cycle. The judge has no feed and
  may still read some of them as 4 Dec events.
