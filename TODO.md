# TODO

Feedback is written down here first. It moves to Pending only once it has been
chunked, prioritised and confirmed by the owner.

## Feedback / Unprioritized

- Deeper detail on individual story steps ("drill in"): the "+" expanders were removed because they had no content. Needs text from the owner.
- Diagrams have no text alternative for screen readers.
- Project name and custom domain are undecided; the site runs at github.io for now.
- Landing-page description is a placeholder the owner will fill out.
- Stability explainer: work in symmetry. A non-symmetrical kayak can have a nonzero righting arm at zero tilt, so the definition should require a symmetrical kayak, and the axes should be defined.
- Lines parked out of the stability explainer by the rewrite of its opening (not deleted on purpose, reuse or drop):
  - "mostly static except optionally a moving rudder or skeg"
  - "Your life may depend on that shape"
  - "So what's the best shape?"
  - "And how could we make it not roll?" / "Flatter?" / "Deeper?"
  - "We can determine how strongly the kayak wants to tilt back upright (or towards capsize) by the length and direction of the "righting arm", the sideways distance between those two forces."
  - "If the righting arm is positive, the buoyancy vector is pushing the kayak back toward upright. If it is negative, it's pushing towards capsize."
  - "If it's pushing back towards upright, the kayak is stable."
- Open questions on the new stability script, waiting for the owner:
  - "and find two points: the center of buoyancy…" now comes after the slide that already draws and names both centers.
  - The speech bubble is on the first capsize only (the log); later capsizes have the sad face and splash without it.
  - Area under each curve is labelled in cm·° (my unit label).
  - Game script says "medium" and "large" where the owner wrote "large" and "extreme" (owner: "we will say small medium large"); "good lock" read as "Good luck".
  - "Now your turn: see up until what wave height you can avoid capsizing." is assembled from the owner's description, replacing the old "Now your turn…" line.
  - The rate-of-change slides still mention "the erratically shaped hull" and "Did you score best…", but the erratic hull and the score are gone.
  - No lines were given for the sea kayak stages or for the low-slope hull.
  - In medium waves the recreational kayak comes nearer its capsize angle (about 51° of 65°) than the K1 does (about 20° of 31°).
  - Game constants (`P`, `WAVES` in `kayak/assets/balance.js`) are tuned by simulation, not by a human player. The demo's game plays the 2D section even in 3D mode.
  - "Righting arm" is no longer defined in words before the plot step uses it (only the label on the diagram).
  - "Pushing up from the side tilted downwards / upwards": buoyancy is on the low side in both diagrams; what differs is which side of the centre of gravity it is on.

## Pending

### Speed chapter (not started)

- Working title "How to make it fast"; listed as "Speed" on the landing page.
- Opens with "which of these hulls is faster", showing 3D models of the Raven and the Swan.
- Script so far: "What shapes go faster or slower?" The rest of the script is to come from the owner.
- Blocked on: the Raven and Swan STL files (they exist elsewhere and need to be brought into this repo).
- Later, not yet: towing-tank test results.
- When published: turn the "Speed" entries on the landing page into links.

## Done

| Item | When |
|---|---|
| Home page ("How does a kayak work?") with chapter list | 2026-12-15 |
| Chapter 1, "A floating shape. That doesn't capsize.": story, playground, Navy write-up link | 2026-12-15 |
| Playground 3D mode: edit the midship station, hull lofted to a point at bow and stern | 2026-12-15 |
| One step per scroll gesture; sequenced transitions | 2026-12-15 |
| K1 section retuned; solver verified against exact cases | 2026-12-15 |
| Bare landing page outline; explainer and interactive demo split into separate pages under kayak/stability/ | 2026-12-15 |
| Stability explainer: new opening (definition, log, two forces, weight squares, buoyancy ducks) | 2026-12-15 |
| Stability explainer rewritten after the buoyancy step: righting / capsizing slides, labelled plot, "ideal curve" ending, perfectly stable paddler in waves, balancing game, slope chart, low-slope hull | 2026-12-16 |
| Interactive demo: beam waves and "play the game" on the shape being edited | 2026-12-16 |
| Stability explainer: boxes and ducks stay and tilt with the kayak (ducks slide over), centers drawn before tilting, new "floating / aligned" slide, growing force arrows | 2026-12-16 |
| Stability explainer: paddler faces, splash, speech bubble; first chart runs to 180° and can be dragged; splash icon at zero righting arm | 2026-12-16 |
| Stability explainer: recreational and K1 notes; peak, area and peak-angle comparison slides; title "A floating shape, that doesn't flip over"; "the simplest way to define a kayak" | 2026-12-16 |
| Game rebuilt as a guided walk: three hulls side by side on trochoidal waves (small, medium, large), capsize gauge, no score; erratic hull removed; challenge slides; flat water in the demo | 2026-12-17 |
