## Layout

| Path | What |
|---|---|
| `index.html` | The page: the story steps, the playground, the further-reading link. |
| `assets/site.css` | All styling. |
| `assets/hydro.js` | 2-D hydrostatics: float a cross-section, righting arm, capsize angle. |
| `assets/draw.js` | SVG builders for the floating section and the righting-arm chart. |
| `assets/story.js` | Scroll engine, the `SCENES` table (which diagram each step shows) and the example `SHAPES`. |
| `assets/play.js` | The playground. |

## Preview

```sh
python3 -m http.server 8000   # http://localhost:8000
```

Plain static files, relative URLs only, no build step.
