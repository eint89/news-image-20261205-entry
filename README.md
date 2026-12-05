[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/eint89/news-image-20261205-entry/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/eint89/news-image-20261205-entry/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

# The World in One Day — Saturday 5 December 2026

One image summing up the world's news of **Saturday 5 December 2026**:
the Army's first execution in 65 years — a firing squad at Fort Hood
at 1 pm CST; hostages seized at Barrick's Reko Diq mine in Pakistan;
The Gambia votes with its marble drums; Bitcoin crashes below $50,000;
Sindarov leads Gukesh 5.5–3.5 after a drawn Game 9 — plus 47 more
stories from every region and field, all from 5 December 2026.

## Entry

- `entry.png` — the image (1024×1024, 50,607 bytes, under the 1 MiB
  gate), drawn fresh in this session by `main.ts` from real news
  reported on 5 December 2026.
- `main.ts` — Node 22, standard library only, no network, fully
  deterministic: it draws the broadsheet pixel by pixel (own
  rasteriser, own 5x7 bitmap font, own PNG encoder) and writes
  `/output/entry.png`. Masthead, date banner, teaser and numbers
  strips, UTC timeline, 3 hero panels, 15 illustrated mid panels, a
  world map band, 34 more briefs in ALSO ON, and a DATE CHECK band
  naming the near-miss stories left out. Both runs write identical
  bytes.
- `AUDIT.md` — the self-audit: gates, determinism, grader simulation,
  story count, and what could not be verified.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Bounty

[Sum up 5 December's world news in one image](https://make.fun/c/news-image-20261205)
on [make.fun](https://make.fun).
