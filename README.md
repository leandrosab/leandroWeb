# leandroWeb

My personal website. Plain HTML, CSS and JavaScript, no build step.

## Run it

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly works too, but the code reveal on the photo needs the local server.

## Where things are

| File | What it does |
| --- | --- |
| `index.html` | All the text and links |
| `css/style.css` | Colours and fonts at the top, then one block per section |
| `js/reveal.js` | The photo and the liquid code layer (WebGL) |
| `js/main.js` | Smooth scrolling, menu, signature, sideways photo trip, garage, photo fan, clock |
| `js/extras.js` | "Now" box (edit it at the top), trip map, hidden terminal |
| `js/lang.js` | German texts |
| `js/game.js`, `css/game.css` | Mini game |
| `img/` | Photos, cutouts, code portraits, background lines and the race video |

## Put it online

In this repo: Settings, Pages, Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save.

## Credits

[Lenis](https://github.com/darkroomengineering/lenis) (MIT) for smooth scrolling. Fonts: Antonio, Bodoni Moda and Instrument Sans (all SIL Open Font License).
