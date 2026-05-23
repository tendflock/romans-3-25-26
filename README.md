# Romans 3:25-26 · "God's Righteousness, Proven"

Static visual sermon companion for Romans 3:25-26, following the same
Teach · Equip · Apply · Mission format as the prior Romans 3 pages.

Sermon focus: God displayed Jesus as the mercy seat to prove his own
righteousness — both in passing over past sins and in declaring sinners
righteous today. Just AND the justifier of the one whose faith is in Jesus.

Sunday chalk-and-talk companion to the morning sermon (2026-05-24).

## Viewing

Open `index.html` in a modern browser, or serve the directory:

    python3 -m http.server 5500

then open http://localhost:5500/.

No build step. Static HTML, CSS, and vanilla JavaScript.

## Driving the page

- ↓ / Space / PgDn — advance
- ↑ / PgUp — back
- 1 / 2 / 3 / 4 — jump to Teach / Equip / Apply / Mission
- Home / End — top / bottom
- r — reveal all Equip blanks
- f — fullscreen
- ? — keyboard help
- Esc — close overlay / exit fullscreen

## Architecture

| File | Role |
|------|------|
| `index.html` | Page markup with mount points per section. |
| `data.js` | The single content file — edit this for new passages. |
| `app.js` | Renderer + interactions. Passage-agnostic. |
| `styles.css` | Design system: type, palette, layout primitives. |
| `theme.css` | Per-section light/dark themes. |
| `tools/validate-team-data.js` | Schema validator (Node CLI). |

## For new passages

See `TEMPLATE.md`.

## Editorial rules

See `STYLE.md`.
