# leandroWeb

Personal website of Leandro Šabotić. Static site: plain HTML, CSS and JS, no framework, no build step. Hosted on GitHub Pages, so keep all paths relative.

## Run and check

- `python -m http.server 8000`, then open http://localhost:8000
- After visual changes, look at it at 1440x900 and 390x844. Nothing may scroll sideways.

## Design

- Three colours only: coal `#1b1d21`, fog `#e6e8ec`, ink blue `#2438ff`. They are variables at the top of `css/style.css`.
- Antonio for names and headings, Instrument Sans for text. Fonts are self-hosted in `fonts/`.
- Sections are flat full-width colour fields. No cards, shadows or gradients.
- The signature moment is the hero: moving the pointer turns the photo into a portrait made of source code. Keep everything else quiet.

## Good to know

- `js/reveal.js`: `PHOTO` holds positions measured on the original 2576x1449 photo. If the photo changes, `img/leandro.webp` and `img/code.webp` must keep the same framing, and `PHOTO` must be measured again.
- Every effect needs a calm version for `prefers-reduced-motion`.
- Sections with class `light` switch the top bar to dark text.
- Only write facts about Leandro that he has confirmed. No birth date, phone number or address on the site.
