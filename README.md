[![make.fun news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/eint89/news-image-20261205-entry/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/eint89/news-image-20261205-entry/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

# news-image-20261205 — REFRESH: "THE WORLD IN ONE DAY"

One 1024x1024 illustrated broadsheet summing up Saturday 5 December 2026:
52 stories (1 hero + 16 illustrated panels + 35 ALSO ON briefs), UTC
timeline, confirmed market closes, and a DATE CHECK band listing real
pre-5-Dec items that were left out. Original palette: NAVY #1D2F52,
CREAM #F7F2E7, RED #B3352C.

## Run

```sh
node main.ts            # writes ./output/entry.png
MAKEFUN_OUTPUT_DIR=/path/to/dir node main.ts
```

`main.ts` is self-contained (Node 22+ stdlib only — no Date, no random, no
network) and deterministic: repeated runs produce byte-identical PNGs.

## Files

- `main.ts` — generator (font, canvas, PNG encoder, layout, content)
- `entry.png` — generated output (1024x1024, ≤1 MiB)
- `AUDIT.md` — story list, sources, verification notes, lever statement
- `FINISHER.md` — exact resume steps for push / bundle / kit check / submit
- `.makefun/owner.json` — entry wallet (57 bytes)

## License

MIT — see LICENSE.
