# RUH-ILLION

**Ruh-illion** is an 8-bit Islamic trivia game. A lone rider crosses the desert: every valid answer counts, and rarer answers (or quicker ones in quick rounds) carry you further along the road, from the desert to Makkah.

Play: https://islamickrillion.pages.dev (mirror: https://ad3333m.github.io/Islamillion/)

Started as a fork of [YusufElloumi/Islamillion](https://github.com/YusufElloumi/Islamillion), since rebuilt with its own look, name and question types. It has 150 prompt sets (about 3,950 accepted answers) across Quran, Seerah, History, Worship and Culture.

- 7 questions a day, the same for every player (chosen by UTC date): 5 "name one" prompts (25 seconds each) and 2 quick rounds
- **Quick rounds** are built from the same data: *Which came first?* and *Put these in order* (from the `t` years), *Odd one out*, *True or false* ("X came before Y" or "X is one of: list") and *Which surah?* (102 well-known ayahs in English meaning, `AYAHS` in `index.html`). Each round mixes two different kinds. Tap the right one; the faster, the further you ride
- Six stops on the journey, scored by how rare your answer is
- Results screen with a copyable share grid, a test mode, streaks and stats (stored in `localStorage`)
- **New run**: play as many extra runs as you like, filtered by topic (Quran, Seerah, History, Worship, Culture), skipping the questions you just played, with a personal best per mode. Six modes: Rarest, Most common (popular answers win), Oldest and Newest (history prompts, the earliest or latest answer wins), Blitz (10 seconds a prompt) and Endless (no question limit, the run ends when you get lost 3 times)
- Five looks (Manuscript by default, Zellige, Sunset, Arcade, Night), switched with the ◐ button and remembered
- The reveal is a pixel ride: a rider gallops past each stop and pulls up at the one your answer reached
- **Hints**: New run gives one hint per 7 questions (first letters of three common answers) for half points.
- **Also right**: after a correct answer it shows a few other valid answers, so you learn more each round.
- **Scenes** gallery on the home page collects every story scene you have found; tap one to watch it again.
- **Story scenes** sometimes replace the ride (always for some answers): Ali lifting the gate of Khaybar, Khalid at Mu'tah, prayer rows, the adhan, tawaf, the ark, the sea parting, Yunus and the whale, the elephant and the birds, the Cave of Thawr, iftar, the Quran, Constantinople, Jerusalem, the astrolabe, Zamzam, plus about 48 more (Badr, Uhud, the Trench, Bilal on the Kaaba, Madinah welcoming the Hijrah, the Green Dome, Arafah, Mina, Sa'i, Laylat al-Qadr, Eid, the fire made cool, the well of Yusuf, the ants, the hoopoe, the cave sleepers, the Night Journey, Hira, the House of Wisdom, Al-Qarawiyyin, the Alhambra, the Taj Mahal, Ibn Battuta, Mansa Musa, Ain Jalut, Umar carrying flour, the well of Uthman and more). No faces are drawn (people have a soft light instead) and prophets are never shown, only signs from their stories. Edit `SCENES` in `index.html` to change what triggers them

## The journey (rarity tiers)

| Stop | Share of players | Points | Share |
|---|---|---|---|
| The Desert Road | 15%+ | 10 | 🏜️ |
| The Oasis | 7–15% | 15 | 🌴 |
| The Village Masjid | 3–7% | 30 | 🕌 |
| Al-Quds | 1–3% | 60 | 🟨 |
| Al-Madinah | 0.3–1% | 85 | 💚 |
| Makkah | under 0.3% | 100 | 🕋 |
| Lost in the sands | no answer | 0 | ⬛ |

The last three stops follow the well-known hadith on the three mosques: Al-Masjid al-Haram, the Prophet's Mosque, then Al-Masjid al-Aqsa. Points follow the classic 10 / 15 / 30 / 60 / 85 / 100 curve. You can edit names, thresholds and points in `CONFIG.TIERS` in `index.html`.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app: HTML, CSS, pixel sprites and JS. No build step. |
| `prompts.json` | Prompts, accepted answers, aliases and rarity estimates. |
| `embed.py` | Copies `prompts.json` into `index.html` so the page also works when opened from disk. |
| `test.mjs` | Checks the logic: alias collisions, that every alias matches, the tiers, the daily seed, topics and quick rounds. |

## Run locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

Useful URLs:
- `?test`: starts the **test journey**. Each prompt accepts only `1`–`5`: **1** lands on the Desert Road (10 pts, about "1 in 2") and **5** reaches **Makkah** (100 pts, "1 in 400" up to "1 in 10,000"). **2–4** hit the stops in between.
- `?date=2027-01-15`: previews that day's prompt set. Nothing is saved to stats in this mode.

## Deploying

GitHub Pages serves the `main` branch root. Commit, push, and the site updates within a minute or so.

## Adding prompts

Add an object to `prompts` in `prompts.json`:

```json
{
  "id": "rivers",
  "text": "Name a river in the Muslim world",
  "short": "Rivers",
  "defaultPct": 0.3,
  "ignore": ["river"],
  "answers": [
    { "a": "Nile", "alt": ["Nil", "An-Nil"], "pct": 30 },
    { "a": "Euphrates", "alt": ["Furat", "Al-Furat"], "pct": 15 },
    { "a": "Oxus", "alt": ["Amu Darya", "Jayhun"] }
  ]
}
```

What the fields mean:
- `id`: a unique key. Never change it once the prompt is live.
- `short`: the label shown on the results screen.
- `pct`: your estimate of the % of players who would give that answer. Answers without one use `defaultPct`.
- `ignore` (optional): words dropped when matching, so "Nile River" matches "Nile".
- `sacred` (optional): set to `true` to stop example answers showing when a player misses (used for the 99 Names).
- `numbered` (optional): set to `true` so "1", "2"… also match answers by position (used for surahs).
- `t` (optional, per answer): a year CE (negative for BCE) used by the Oldest and Newest modes. Give it to every answer in the prompt or to none; a prompt with 5+ timed answers joins those modes. Set `"tUnit": "order"` on the prompt when `t` is a sequence number instead of a year, and `tl` on an answer to override its label.

Add the new `id` to a topic in `CONFIG.TOPICS` in `index.html`, then run `node test.mjs` to catch clashing aliases, and `python3 embed.py` to refresh the copy embedded in `index.html`.

Matching is forgiving. It ignores case, accents, apostrophes, hyphens and leading articles (`Al-Fatihah` = `fatiha`), and it accepts common transliteration swaps (`ee/oo/ou/o/y/dh`), a trailing `-h`, plurals and small typos.

## Editing text
All visible copy is in the `COPY` object at the top of the script in `index.html`.

## Switching to real rarity data
Set `CONFIG.RARITY_ENDPOINT` and implement two routes:

```
GET  {endpoint}/counts?day=YYYY-MM-DD   -> { "prophets": { "Musa": 1520, "_total": 9800 }, ... }
POST {endpoint}/answer  { "day", "promptId", "answer" }      (daily mode only)
```

A prompt keeps its seeded estimates until it has `CONFIG.MIN_SAMPLE` answers (200 by default).

## Content rules
There are no depictions of prophets or companions. The only figure is an anonymous, faceless rider on a horse; every other sprite is a place: a dune, a palm, a masjid, domes and the Kaaba. No Quranic verses are used as decoration. The 99 Names prompt never shows names on a miss, and the results screen labels it "The Beautiful Names".
