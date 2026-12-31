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

- 2026-12-16 primary/secondary update, open questions for the owner:
  - The new section sits after the "lowest rate of change" game and before the challenge slides (placement chosen by Claude).
  - The first paragraph was split into three slides; the trailing comma on the wind-chop line was dropped; "which bulk" read as "which hull".
  - Labels chosen by Claude: "flat bottom", "chines", "deep vee keel", "wind chop", "ocean swell", "wave face", "current", "standing wave", "primary" / "secondary" on the chart bands.
  - The flat-bottom, chine and deep-vee sections are Claude's designs. Chine and deep vee are unstable upright and settle at 6-8 degrees.
  - Model vs script: the swell does not need edging relative to the water (the kayak follows the slope); a flat side current capsizes no hull without input, it only narrows the upstream margin; on the standing wave the recreational kayak rides untouched.
  - The swell is exaggerated (about 3.6 m high at a 6 s period) so the hills show on screen.
  - No script lines exist for the two "surf" games beyond their intro slides.
  - The demo's game still uses the 2D section in 3D mode.

- 2026-12-17 owner asked for the full script in one review doc, with proposed reordering and rewording shown as differences, plus ideas to add (resonant rocking frequency, BEM / Capytaine). Doc written (private Claude doc "Stability explainer: script review"); nothing applied to the site until the owner signs off row by row.

- 2026-12-18 owner reviewed the script doc by comments and asked for it to be applied. Applied in full, including rows the owner did not comment on (symmetry wording, "Let's find out.", "A steep start feels solid...", swell / wave face / current rewording, the review and demo-intro lines drafted by Claude). Open: "Why though?" has no direct answer now that the log is not revisited; sea kayak game captions still blank; no lines during the surf games; resonant rocking, paddler height, "what the model leaves out" and BEM sections proposed but not written.

- **Editable script with thumbnails** (asked 2026-12-18): the stability script is now `kayak/stability/script/README.md`, one block per slide with a thumbnail. The owner edits it (reorder, add, remove); new slide names show as text only until their diagram is built. Thumbnails are a snapshot and need recapturing after diagram changes; the game thumbnails are cropped at the bottom.

- **Storyboard artifact** (asked 2026-12-18): the owner prefers a drag-and-drop storyboard to the markdown file. It is a private Claude artifact ("Stability script storyboard") with a card per slide, linked trays for slides that flow into each other, insert, delete and in-place text editing. Edits made there still have to be applied to `kayak/stability/script/README.md` and the page. The default linked groups are a guess to be corrected by the owner.

- **Storyboard Parts 1-3 incorporated** (2026-12-22): the owner edited Parts 1-3 in the storyboard; they are applied to the site and marked done there. Parts 4-9 are still to be edited by the owner. Open after this round:
  - The title slide was deleted in the storyboard and the Part 1 heading reads like a title, so the title slide now shows that heading ("A Floating Symmetrical Shape (That Stays Upright)"). To confirm.
  - "Righting arm" is no longer defined anywhere (the slides that defined it were removed from Part 3), but Part 4 onward still uses it and the charts are labelled with it.
  - The removed symmetry, righting-arm, "capsizing" and "stable" slides' diagrams are still in `story.js` (`sym1`, `sym2`, `armdef`, `armlen`, `capsizing`, `stable`) for reuse.
  - The log's centre of gravity was raised (0.32 m to 0.38 m above its keel) so the two centers separate visibly at a small tilt.
  - Gravity is now crimson and buoyancy blue in Parts 2-3; from Part 4 on, the buoyancy arrow is still blue or orange by the arm's sign.

- **Wording rule** (2026-12-26): always say "tilt", never "twist".
- **Part 4 wrench slides and in-line arrows are on the site** (2026-12-26). Open: "rotated" / "rotate" still appear in `measure` and in Part 3, to be decided by the owner; Part 4 is not marked done in the storyboard. The wrench's bolt is drawn halfway between the forces: the true turning point moves as the hull tilts, and the tilting effect is the same about any point. The log's center of gravity is now 0.50 m above its keel, to make room for arrows that meet tip to tip.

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
| Primary and secondary stability: band diagrams, four-hull gallery that merges into one chart, flat-bottom / chine / deep-vee hulls; new waters (wind chop, ocean swell, wave face, side current, standing wave with sunglasses) in the explainer and the demo | 2026-12-16 |
| Reviewed script applied (61 slides): forces split into three slides, symmetry, righting arm defined with length and + / − sign, unstable and stable examples, primary / secondary after the three kayaks, stale lines fixed, three-slide review and five challenges at the end | 2026-12-18 |
| Storyboard Parts 1-3 applied: symmetry slide with turning hull, four floating shapes (with paddlers, with question marks), the log carried through Parts 2-3, forces drawn from the two centers with weight and duck icons, coloured terms, rotation arrows, log-to-flat-hull morph, tilt-until-capsize | 2026-12-22 |
| Part 4 opening: wrench slides (`measure` to `rightingarm`), negative arm slide, new stability curve and comparison text; Parts 2-3 arrows in line, tips touching | 2026-12-26 |
| Part 4 wrench: the force arrows stay on through the zoom and slide to the wrench's ends, then the wrench is drawn; open-end jaws with a hex slot on its two ends | 2026-12-26 |
| Part 3 `righting`: the kayak swings back upright, overshoots and settles with a few shrinking wobbles | 2026-12-26 |
| Part 4 wrench: its heads keep one size as its length changes; closer camera on `longer` and `rightingarm` | 2026-12-26 |
| Stability curve: "+ righting" label moved beside the curve so nothing overlaps it | 2026-12-26 |
| Primary and secondary stability slides moved to follow the “practical difference” question, with new opening line | 2026-12-27 |
| Storyboard round: new Part 5 text, primary/secondary fill slides (0-15°, 30°+), round-bottom hull in the gallery, “Let's find out.” removed | 2026-12-27 |
| Part 7 opening rebuilt: still paddler on flat water and waves, hips, centre of gravity shift with righting-arm inset, three hulls' hip lean compared; guided game no longer locks any test | 2026-12-27 |
| No flash of stacked captions on load (layout class set before first paint; scroll snapping only once its stops exist) | 2026-12-31 |
| Part 2: the force arrows stay put from `cancel` to `centers` instead of being drawn again | 2026-12-31 |
| Capsize, righting and tip-over animations can't be scrolled past until they have played (wheel, keys, touch; back is free; off with reduced motion) | 2026-12-31 |
| Part 7: `quick` to `lowest` removed; `again` merged into `turn`, now a simulator (six hulls, seven kinds of water); new `adapt2` | 2026-12-31 |
| Part 8: current slides on the sea kayak; `side` shows a still paddler flipped upstream by a 2.5 m/s current (threshold 2.4 m/s); current model now bluff-body drag on a free kayak (Hoerner 1965), standing wave current 1.0 m/s; capsized demos replay | 2026-12-31 |
| Simulator (`turn`): game-style “Select your kayak” / “Select the scenario” carousels with a live preview before play, and a tally of cleared combinations | 2026-12-31 |
| Capsized kayaks in the games roll smoothly the rest of the way over instead of jumping upside down | 2026-12-31 |
| New `review` slide (“Let's review”) after `surf` | 2026-12-31 |
| Simulator moved after the current slides; third carousel “Select the current” (none, 1, 2, 2.5 m/s; drag model under waves and the wave face); “Let's review” button jumps to `review`; combinations with no caption show the opening line | 2026-12-31 |
| Interactive demo: the game is now the select-screen simulator (kayak, scenario incl. standing wave, current) tied to the hull editor: a carousel kayak loads into the editor, editing selects “your design” | 2026-12-31 |
| Slide navigator: ☰ opens a side list of every slide under its part heading; a click jumps there | 2026-12-31 |
| Back links on the explainer and demo now read “← home” | 2026-12-31 |
