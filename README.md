## Layout

| Path | What |
|---|---|
| `index.html` | Landing page: a plain outline of everything on the site. Self-contained, no scripts. |
| `kayak/stability/index.html` | "How does a kayak work?", stability: the scroll explainer. Ends with a link to the demo. |
| `kayak/stability/script/README.md` | The explainer's script, one block per slide with a thumbnail of its diagram. This is the source of the slide text: edit it, then run `node tools/script.mjs apply`. |
| `tools/script.mjs` | `apply` rebuilds the explainer's slides from the script; `export` writes the script from the page. |
| `tools/thumbs.cjs` | Captures the diagram thumbnails (needs Playwright and a local server). |
| `kayak/stability/demo/index.html` | Stability: the interactive demo (2D/3D playground, and the balancing game in beam waves on the shape you drew). |
| `kayak/assets/site.css` | Styling for the kayak pages. |
| `kayak/assets/hydro.js` | Hydrostatics: float a cross-section (2D) or a hull lofted from it to a point at each end (3D); righting arm; capsize angle. |
| `kayak/assets/draw.js` | SVG builders: floating section (with weight squares and buoyancy ducks), righting-arm chart, 3D loft picture. |
| `kayak/assets/shapes.js` | The example hull sections. |
| `kayak/assets/story.js` | Scroll engine and the `SCENES` table (which diagram each step shows). |
| `kayak/assets/play.js` | The demo. |
| `kayak/assets/balance.js` | Physics of the balancing game: one roll equation for a section with a paddler leaning at the hips, on a trochoidal (Gerstner) beam wave, a fixed wave face, a side current (Newtonian impact pressure) or a standing wave with flow up its face; the perfectly stable paddler; capsize limits. All constants are in `P` and `WATER`. |
| `kayak/assets/game.js` | The balancing game's UI (A leans left, D leans right): guided walks through waters and hulls in the explainer, free play with a water picker in the demo. |
| `TODO.md` | Feedback, pending work and what is done. |

A new chapter is a new folder under `kayak/` with an explainer and a `demo/`, linked from the landing page.

## Preview

```sh
python3 -m http.server 8000   # http://localhost:8000
```

Plain static files, relative URLs only, no build step.
