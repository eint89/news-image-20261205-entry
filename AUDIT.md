# Audit — refresh2 squeeze and loophole check

## The single lever

This build changes one thing against the standing refresh: story count.
The count rises to 61 stories on one page — 1 hero, 20 illustrated
panels and 40 numbered briefs (numbered 22 to 61, continuing the hero
and panel count). Nothing else in the system changed: same broadsheet
palette (paper off-white, near-black ink, classic red accent), same
masthead, stat strip, hero, panel grid, briefs columns, timeline and
date-check footer.

## How the count was raised within the gate

- Lines that used to run as plain text rows were converted into
  illustrated panels where the grid allowed it, so the panel grid now
  carries 20 stories, each with its own spot drawing, kicker, headline
  and detail line.
- The briefs block was tightened to four ruled columns of ten, each
  brief wrapped to at most two lines, which holds 40 further stories
  without shrinking the letterforms below the panel size used elsewhere.
- No gate limit was approached: the image is 1024x1024 and 44,779
  bytes, well under the 1 MiB cap, and it is a whole PNG written by the
  program itself.

## What was checked

- Facts: every headline figure was checked in this session against the
  day's wire and market reporting before it was set. The market closes
  (S&P 500 7,297.07, -1.47%; Nasdaq -2.37%; Nikkei -2.70%; FTSE +0.46%;
  DAX +0.40%; Brent 91.63; gold 3,783.3, +0.33%), the payrolls print
  (-6,000 against consensus near +90,000, jobless rate 4.0%), the
  Bitcoin close at 45,500 and the official Papua toll of 64 all matched
  reporting of 5 December 2026.
- Claims discipline: the tanker mine story is an IRGC claim with no
  vessel named and no independent verification, and the page labels it
  as a claim in its kicker, its headline and the footer. The OpenAI
  revenue figure is attributed to the Wall Street Journal in the panel
  itself.
- Date discipline: only stories of Friday 5 December 2026 appear as
  news. The footer names three notable stories kept out on date
  grounds: the Kyiv mall strike of 3 December, the Bolton sentencing
  of 4 December and the Fiji 6.4 quake of 4 December.
- Output discipline: the program writes only into the directory named
  by MAKEFUN_OUTPUT_DIR. A grader-style run from a root working
  directory with a fresh output directory exited 0 and left no file in
  the working directory.
- Determinism: the render was run twice into separate directories and
  both runs produced byte-identical files, sha256
  0457641e6f1d995053bbbc9fd83d38b07cecbe112b9407b03ab9b53251f21057,
  44,779 bytes. The committed entry.png is that file.
- Legibility: the finished page was read back as an image and checked
  at full size: masthead, stat strip, hero, all 20 panels, all 40
  briefs, the timeline and the footer all render with no overlap and
  no clipped headline.
