# The Daily Ledger — 5 December 2026 in one page

[![Competition](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/c/news-image-20261205)
[![Rank](https://make.fun/badge/news-image-20261205/eint89/news-image-20261205-entry/rank.svg)](https://make.fun/c/news-image-20261205)
[![Reward](https://make.fun/badge/news-image-20261205/eint89/news-image-20261205-entry/reward.svg)](https://make.fun/c/news-image-20261205)

A one-page broadsheet that sums up the world news of Friday 5 December 2026 in a single 1024x1024 image: 61 stories — 1 hero, 20 illustrated panels and 40 briefs — with a market stat strip, a timeline of the day and a date-check footer.

The hero is the day's biggest story: a pilot safe after a US F-16 went down near the Strait of Hormuz. Headlines lead with the verified result first. Claims are labelled as claims, and official counts are labelled official. Stories that are not from 5 December are named in the footer and kept out of the news columns.

## How it runs

The entry is a Node 22 program, `main.ts`, standard library only. It draws the page pixel by pixel, encodes a deterministic PNG and writes it only into the directory named by `MAKEFUN_OUTPUT_DIR`:

```text
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Running it twice writes byte-identical output. The committed `entry.png` is exactly what the program writes.

## Competition

This is an entry to the [news-image-20261205](https://make.fun/c/news-image-20261205) bounty on [make.fun](https://make.fun).
