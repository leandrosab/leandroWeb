# leandroWeb

Personal website of Leandro Šabotić. Static site: plain HTML, CSS and JS, no framework, no build step. Hosted on GitHub Pages, so keep all paths relative.

## Run and check

- `python -m http.server 8000`, then open http://localhost:8000
- After visual changes, look at it at 1440x900 and 390x844. Nothing may scroll sideways.

## Design

- Three colours, everything else comes from the photos: coal `#1b1d21`, fog `#e6e8ec`, ink blue `#2438ff`. They are variables at the top of `css/style.css`.
- Headings mix two faces: Bodoni Moda (class `fine`) and Antonio. Instrument Sans for text. Fonts are self-hosted in `fonts/`.
- Sections are flat full-width colour fields. No shadows or gradients. The only rounded cards are the photo fan. Thin wandering lines come from the class `lined` (`dark-lines` on light sections).
- The running idea is Leandro and his code twin: under the pointer the hero turns into source code, and in "On the job / Off the clock" the two drink to each other.

## Good to know

- `js/reveal.js` draws the hero in WebGL: the photo with a slight 3D shift (`img/depth.webp`: red = depth), and where the pointer goes a blue layer with the code portrait (`img/code.webp`). `PHOTO` holds positions measured on the original 2576x1449 photo. If the photo changes, all three images need the same framing and `PHOTO` must be measured again.
- Leandro tried a 3D mask in the hero and did not like it. Do not bring it back.
- The photo trip (`.trip`) is pinned and slides sideways on every screen. `measure()` in `js/main.js` sets its height.
- Phones get their own show, because there is no hover: the two sides slide over each other, the garage is a pile of sticky cards, scribbles draw themselves (class `live`) and the photo fan turns by itself. Keep new effects working by scroll or tap.
- "Things I built": a list with hover previews on desktop, swipe cards with small drawings (`.work-art`, SVG and CSS) on phones. A new project needs both.
- Speed matters. Photos are WebP, 1000 px wide at most, with a 600 px `-s` version for the fan and the trip map. The hero stops drawing while the page scrolls and switches itself off on weak devices. Nothing may animate off screen, and no CSS filters on photos: bake them in (`night-bw.webp`, `profile-bw.webp`).
- Photos are cropped so strangers' faces and number plates stay out. Do the same with new ones, and strip location data before committing.
- Every effect needs a calm version for `prefers-reduced-motion`.
- Sections with class `light` switch the top bar to dark text.
- Only write facts about Leandro that he has confirmed. No birth date, phone number or address on the site.
- `impressum.html` and `datenschutz.html` are in German and English. The contact is his Hotmail address, marked with `<!-- KONTAKT -->` in four places. If the site ever gets analytics, a form, embeds or another host, update `datenschutz.html` in the same commit.
- Leandro works on ERP with Microsoft Dynamics 365 Business Central, in AL and C/AL. The `.job` section explains it with a made-up AL example. Never put real customer names, code or screenshots from Boss Info on the site.
- Languages: English lives in `index.html`, German in `js/lang.js` (key = the exact English text). Change both together. Swiss spelling: ss, never ß.
- The "Now" box is edited at the top of `js/extras.js`. Trip map places are there too; the outline comes from Natural Earth.
- The signature is a redrawn version, not the one Leandro signs documents with. Never put a scan of the real one online.
