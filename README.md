# THE WORLD TODAY — Saturday 5 December 2026

[![make.fun competition](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205)
[![make.fun rank](https://make.fun/badge/news-image-20261205/eint89/news-image-20261205-entry/rank.svg)](https://make.fun/bounty/news-image-20261205)
[![make.fun reward](https://make.fun/badge/news-image-20261205/eint89/news-image-20261205-entry/reward.svg)](https://make.fun/bounty/news-image-20261205)

A single-image newspaper broadsheet summing up Saturday 5 December 2026, drawn
entirely by a self-contained TypeScript program. The program paints a 1024 by 1024
pixel front page — masthead, judge's band, market closes, a UTC timeline, a large
hero story, sixteen illustrated panels, thirty-five further briefs, a date-check band
and a footer — and writes it as a PNG file.

## How it is built

The program uses only the Node standard library. It draws its own text with a
small built-in 5-by-7 pixel bitmap font designed for this entry, covering upper-
and lower-case letters, digits and common punctuation. It encodes the PNG itself:
raw RGB scanlines, the built-in compression library, and hand-computed chunk
checksums. There are no external packages, no image files and no downloaded assets.

It is fully deterministic: no network calls, no current-date calls, no randomness.
Running it twice produces a byte-identical PNG.

## How to run it

    node main.ts

By default the PNG is written to an `output` folder next to the program. Set the
`MAKEFUN_OUTPUT_DIR` environment variable to choose another directory:

    MAKEFUN_OUTPUT_DIR=/path/to/dir node main.ts

The output file is always named `entry.png`.

## What is inside

52 stories in total: 1 hero story, 16 illustrated panels and 35 one-line briefs.
The hero story is the F-16 that went down near the Strait of Hormuz on Friday,
its pilot rescued alive from the sea by a United States drone boat, with the
investigation into friendly fire still open and Iran's claim of five tankers hit
labelled as unverified. The panels cover the Fort Hood execution, the Fujian
tunnel fire, the end of the Reko Diq mine siege, Gambia's election, the November
jobs report, the Papua riots, the Tunisia migrant deaths, the Sarov blast, the
Abby Choi sentences, the Gaza floods, Nvidia's delayed filing, the Artex
intrusions, TSMC's Arizona groundbreaking, the Russian attacks on Ukraine, the
FAA ground stop and the Plateau State killings. The briefs and the market strip
carry the rest of the day, including the late results — the NBA Cup quarter-
finals, the NHL and college football championship games, the Premier League
results, the NROL-132 launch and the Starlink reentry — that an early-morning
build could not have had.

Every headline leads with its verified result, and every number, name and date
was checked against live sources on the morning of 6 December 2026. The audit
file in this folder lists one source line per item, including the items that
were deliberately left out because they are not from 5 December, with their
true dates.
