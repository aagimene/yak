## Layout

| Path | What |
|---|---|
| `index.html` | Home: what a kayak is, then the list of chapters. |
| `stability/index.html` | Chapter 1: the stability story, the 2D/3D playground, further reading. |
| `assets/site.css` | All styling. |
| `assets/hydro.js` | Hydrostatics: float a cross-section (2D) or a hull lofted from it to a point at each end (3D); righting arm; capsize angle. |
| `assets/draw.js` | SVG builders: floating section, righting-arm chart, 3D loft picture. |
| `assets/story.js` | Scroll engine, the `SCENES` table (which diagram each step shows) and the example `SHAPES`. |
| `assets/play.js` | The playground. |
| `TODO.md` | Feedback, pending work and what is done. |

A new chapter is a new folder with its own `index.html`, added to the `<nav class="chapters">` list on every page.

## Preview

```sh
python3 -m http.server 8000   # http://localhost:8000
```

Plain static files, relative URLs only, no build step.
