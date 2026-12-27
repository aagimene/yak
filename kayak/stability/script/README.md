# Stability explainer: the script

This file is the script of [the stability explainer](https://aagimene.github.io/yak/kayak/stability/). Each `###` block below is one slide, in the order they appear. Edit it like any text file; the page is rebuilt from it with `node tools/script.mjs apply`.

**To edit**

- **Change words**: edit the text under a slide.
- **Reorder**: cut a whole block (from its `###` line to the next `###`) and paste it where it should go.
- **Remove**: delete the block.
- **Add**: write a new block with a new name after `###`, the text, and a line starting `Diagram:` saying what should be drawn. It shows as text only until the diagram is built.
- **Reuse a diagram**: give the new block the same name as the slide whose diagram it should show.

**What the lines mean**

| Line | Meaning |
| --- | --- |
| `### name` | Starts a slide. The name picks its diagram. |
| picture and `Diagram:` line | For reference only; never shown on the page. |
| plain text | The slide's caption. |
| `> text` | A smaller second line under the caption. |
| `- small/rec: text` | In a game, the caption shown at that stage (water/hull, or just the water). |
| `1. text` | A numbered list under the caption. |
| `*word*` | Emphasis. |
| `(+word)` and `(-word)` | The word in the "positive" blue or the "negative" orange. |
| `## Part ...` | A heading for finding your way; not shown on the page. |

---

## Part 1. A Floating Symmetrical Shape (That Stays Upright) ✓

### title

Diagram: text only

A Floating Symmetrical Shape (That Stays Upright)

### ask

Diagram: text only

What is the simplest way to define a kayak?

### solid

![solid](thumbs/solid.jpg)

Diagram: 3D kayak shape

A kayak is a 3-dimensional shape...

### float   (linked to previous)

![float](thumbs/float.jpg)

Diagram: 3D kayak shape, water arrives

...it has to float...

### sym   (linked to previous)

![sym](thumbs/sym.jpg)

Diagram: (animate rotation and show axis of symmetry and color code each side)

...and let's also say it has to be symmetrical from left to right, so that when perfectly centered, the kayak is balanced

### shapes

![shapes](thumbs/shapes.jpg)

Diagram: (diagram showing lots of floating 3-dimensional symmetrical shapes, log, sphere, simple kayak from earlier, rectangular prism)

So far, it's easy to come up with many valid kayaks.

### log   (linked to previous)

![log](thumbs/log.jpg)

Diagram: a floating log, end on

But if you add a paddler...

### rolls   (linked to previous)

![rolls](thumbs/rolls.jpg)

Diagram: paddler on the log capsizes; speech bubble

...some of these shapes will quickly flip over

### why   (linked to previous)

![why](thumbs/why.jpg)

Diagram: paddler wobbling on the log (keep the diagram from before don't reset to upright position)

Why though?

## Part 2. Two forces ✓

### forces

![forces](thumbs/forces.jpg)

Diagram: two big labelled arrows, gravity and buoyancy (lets use the log shape from before, just add the vector arrows. the log shape should continue to be used through part 3. lets also make the arrows originate at the center of buoyancy and center of gravity, but not intersecting, also a single big icon for each vector. the rubber ducky and a weight (trapezoid with handle and 'kg'), also "gravity" and "buoyancy" color coded to match the vectors and bolded) arrows need to be horizontally aligned, ok to move the COG higher up in order to make space to illustrate, arrow tips should point to each other and "touch tips" perfectly in line

When sitting still, there are two forces at play: (g:gravity) and (b:buoyancy)

### gravity

![gravity](thumbs/gravity.jpg)

Diagram: paddler and hull as squares, each with a down arrow

Gravity is the weight of the kayak and the paddler

### buoyancy   (linked to previous)

![buoyancy](thumbs/buoyancy.jpg)

Diagram: rubber ducks fill the part under water, each with an up arrow

Buoyancy is all the floaty bits that are submerged under the waterline, pushing upwards

### cancel   (linked to previous)

![cancel](thumbs/cancel.jpg)

Diagram: the two big arrows again, over the squares and ducks (the vectors should originate at the centers here too, but again not overlapping) again, should be horizontaly aligned arrows

If the kayak is floating, that's because the buoyancy force is pushing up as much as the gravity is pushing down.

### centers   (linked to previous)

![centers](thumbs/centers.jpg)

Diagram: the two centers appear, their arrows grow (bold the "center of gravity" and "center of buoyancy" and color coded, and the point centers need to be big and obvious in this diagram) aligned arrows

Each force acts as if from a single point: the (g:center of gravity), and the (b:center of buoyancy).

### aligned   (linked to previous)

![aligned](thumbs/aligned.jpg)

Diagram: dashed vertical line through both centers aloigned arrows

If one center is exactly above the other, nothing tilts the kayak, and it won’t roll.

## Part 3. Tip it ✓

### tip

![tip](thumbs/tip.jpg)

Diagram: the hull tips slowly start with exact same aligned arrows, then the cog one moves

But in reality, a kayak is almost never perfectly centered. What matters is what happens when it's slightly tilted.

### vectors   (linked to previous)

![vectors](thumbs/vectors.jpg)

Diagram: same tilt, the two centers apart, diagram should have the log still

Here,  tilting right moves the center of gravity to the right, but the center of buoyancy does not move. Now the centers are no longer perfectly aligned.

### unstable   (linked to previous)

![unstable](thumbs/unstable.jpg)

Diagram: diagram should show a rotational arrow of motion for the buoyancy, from its center and with its color, curving around clockwise, and one from the center/color of gravity also curving around clockwise, then again the capsize animation. should have weights and duckies from before

Because the buoyant force is on the left going up and the gravity force is on the right going down, the bottom of the "kayak" wants to rotate upwards and the top wants to rotate downwards, or "capsize"

### righting   (linked to previous)

![righting](thumbs/righting.jpg)

Diagram: flat hull tilted, needs weights and duckies, animate the morphing of log to flat hull, and the vectors smoothly morph as well, and now the rotating arrows change direction

If we modify the shape so that the center of buoyancy is further to the right than the center of gravity, the forces tilt the kayak back upright.

### over   (linked to previous)

![over](thumbs/over.jpg)

Diagram: rotate until the buoyancy center is to the left of the center of gravity, rotational arrows change direction, then capsize animnation

...but if we tilt it even more, eventually it also capsizes.

### shapes2

![shapes2](thumbs/shapes2.jpg)

Diagram: show all the shapes again, but now with a paddler on each one of them

So let's extend the definition slightly: a kayak is a 3-dimensional, floating shape, that rotates back upright when tilted slightly off-center with a paddler on top.

### shapes3   (linked to previous)

![shapes3](thumbs/shapes3.jpg)

Diagram: add question marks to the previous

..that last part makes it harder to come up with a valid kayak. So let's find out how to calculate whether it will rotate upright or capsize.

## Part 4. Measuring Stability

### measure

![measure](thumbs/measure.jpg)

Diagram: back to the tilted kayak

If we go back to the slightly tilted kayak, lets measure exactly how much it's being rotated back upright

### wrench   (linked to previous)

![wrench](thumbs/wrench.jpg)

Diagram: zoom in halfway between the two forces: a wrench appears there, with a bolt in the middle, gravity pulling down on its left end and buoyancy pushing up on its right end

When the buoyancy and gravity forces are not aligned, they tilt the kayak, like two hands turning a wrench.

### hands   (linked to previous)

![hands](thumbs/hands.jpg)

Diagram: same zoom; the two arrows grow from the ends of the wrench, equal length, with the weight and duck icons

The force pushing down on one side is the total (g:weight), and the force pushing up on the other side is the total (b:buoyancy).

### longer   (linked to previous)

![longer](thumbs/longer.jpg)

Diagram: zoom back out; the hull morphs wider and the wrench grows with it, the two arrows stay the same size

The longer the wrench, the harder the same forces tilt the kayak.

### constant   (linked to previous)

![constant](thumbs/constant.jpg)

Diagram: the kayak rocks slowly; weights and duckies on, the same duckies move from side to side, none added or removed

The total weight is constant, and so is the submerged volume: tilting the kayak moves the duckies, but never adds or removes any.

### rightingarm   (linked to previous)

![rightingarm](thumbs/rightingarm.jpg)

Diagram: duckies fade; only the wrench length changes as the kayak tilts, then the wrench becomes a plain line labelled "righting arm"

So the only thing that changes how hard the kayak tilts is the length of the wrench. We call that length the “righting arm”.

### negative   (linked to previous)

![negative](thumbs/negative.jpg)

Diagram: the kayak tilts further until the two hands swap sides; the righting arm turns orange with a minus sign, then the kayak capsizes

If the hands swap sides, the wrench tilts the kayak over instead, and we count the righting arm as (-negative).

### chart

![chart](thumbs/chart.jpg)

Diagram: the curve draws itself as the hull turns to upside down; draggable

Now if we plot the righting arm for every angle of tilt, we get the full picture of stability: the stability curve, or stability profile.

### crossing   (linked to previous)

![crossing](thumbs/crossing.jpg)

Diagram: hull held at the angle of capsize; marker on the curve

Above the line the kayak is righting. Below it, capsizing. Where the curve crosses the line is the angle of capsize.

## Part 5. Shapes and their curves

### profiles

![profiles](thumbs/profiles.jpg)

Diagram: three hulls side by side

We can compare the stability of different kayak shapes using these stability profiles.

### rec   (linked to previous)

![rec](thumbs/rec.jpg)

Diagram: recreational hull and its curve

This is what a super-stable recreational kayak looks like.

> flat bottom, wide, a high early peak in the stability chart and a high angle of capsize

### sea   (linked to previous)

![sea](thumbs/sea.jpg)

Diagram: sea kayak hull; two curves

This is a performance sea kayak.

### k1   (linked to previous)

![k1](thumbs/k1.jpg)

Diagram: K1 hull; three curves

This is an Olympic racing K1 kayak.*

> * not exactly, but a skinny round kayak

### all   (linked to previous)

![all](thumbs/all.jpg)

Diagram: three hulls, three curves

Here are their stability profiles compared on a single chart.

### ideal

![ideal](thumbs/ideal.jpg)

Diagram: three hulls, three curves

So what is the ideal stability curve?

### farthest   (linked to previous)

![farthest](thumbs/farthest.jpg)

Diagram: capsize angles marked

One with the highest amount of tilt until capsize?

### peak   (linked to previous)

![peak](thumbs/peak.jpg)

Diagram: peaks marked

The one with the highest maximum righting arm?

### highest   (linked to previous)

![highest](thumbs/highest.jpg)

Diagram: areas shaded

Or the most righting arm overall, the biggest area under the curve?

### early   (linked to previous)

![early](thumbs/early.jpg)

Diagram: peak angles marked

What’s the practical difference between having the peak righting arm at lower or higher tilt angles?

### terms

![terms](thumbs/terms.jpg)

Diagram: sea kayak curve with primary and secondary bands

We often characterize a kayak's stability profile in terms of its "primary" or "secondary" stability.

### primary   (linked to previous)

![primary](thumbs/primary.jpg)

Diagram: hull rocks near upright; primary band lit

Primary stability means how stable it feels when at near 0 tilt.

### primfill   (linked to previous)

![primfill](thumbs/primfill.jpg)

Diagram: same diagram as before but fill the area under the curve at the primary tilt range

In other words, how much righting arm there is between 0 and, say, 15° tilt

### secondary   (linked to previous)

![secondary](thumbs/secondary.jpg)

Diagram: hull held on edge, spine upright; secondary band lit

Secondary stability means how stable it feels when at higher angles (30°+)

### secfill   (linked to previous)

![secfill](thumbs/secfill.jpg)

Diagram: same as before with area filled in

Again, we can measure it with the righting arm.

### prim

![prim](thumbs/prim.jpg)

Diagram: recreational and flat-bottom hulls, each with a small curve

Recreational kayaks and other flat bottomed boats usually have high primary stability

### sec   (linked to previous)

![sec](thumbs/sec.jpg)

Diagram: adds chines and deep vee hulls with curves (also add a round bottom one)

Kayaks with round bottoms, pronounced edges along the hull (chines), or deep v-shaped bottoms (vee keels) are usually designed to have high secondary stability

### compare   (linked to previous)

![compare](thumbs/compare.jpg)

Diagram: the five small curves slide into one chart

How do their stability curves compare?

## Part 7. Paddler and waves

### still

![still](thumbs/still.jpg)

Diagram: flat water non moving paddler

Up until now, we've looked at flat water and a non-moving paddler.

### waves   (linked to previous)

![waves](thumbs/waves.jpg)

Diagram: medium waves, still non moving paddler

Let's add some waves to tilt the kayak...

### hips   (linked to previous)

![hips](thumbs/hips.jpg)

Diagram: medium waves, paddler tilts to stay upright

...and lets let the paddler loosen their hips to stay upright.

### shift   (linked to previous)

![shift](thumbs/shift.jpg)

Diagram: show the cog vector moving, also show the stability profile AND draw on top the profile with the modified righting arm to show the difference

By doing so, they are actively moving the center of gravity and changing the righting arm.

### adapt   (linked to previous)

![adapt](thumbs/adapt.jpg)

Diagram: show 3 different hulls on exact same waves and show the different hip rotation patterns compared to each other

That hip rotation is a learned skill, and the paddler has to adapt to balance on different hull shapes.

### turn

![turn](thumbs/turn.jpg)

Diagram: guided game: three hulls, small / medium / large waves

Let's see how well you can keep a kayak from capsizing on different hulls and different waves.

- small/rec: At small scales, you don’t need to do any correction to avoid capsizing. The recreational kayak is effectively impossible to capsize on small waves.
- small/k1: Even our mock K1 is stable without intervention, but you should be able to capsize it with a little “user error”.
- medium/rec: In medium waves, the rec kayak still stays upright, albeit a bit bouncy.
- medium/k1: The K1 starts getting close to the capsize angle
- large/rec: In large waves, the rec kayak finds the tipping point and becomes very difficult to avoid capsize.
- large/k1: Good luck with this one...

### quick

![quick](thumbs/quick.jpg)

Diagram: three curves

As you probably experienced, when the righting arm changes quickly (like when the flat hull gets close to capsize) you need faster reaction time to correct, making it harder to balance.

### slope   (linked to previous)

![slope](thumbs/slope.jpg)

Diagram: slope of each curve

We can derive that rate of change as the slope of the stability curve

### steep   (linked to previous)

![steep](thumbs/steep.jpg)

Diagram: slope of each curve

A steep start feels solid on flat water, but it also makes the kayak follow every wave.

### did   (linked to previous)

![did](thumbs/did.jpg)

Diagram: slope chart, with the largest waves each hull survived

Did you last longest in the hulls with the lowest rates of change in the righting arm?

### lowest

![lowest](thumbs/lowest.jpg)

Diagram: game: low-slope hull, pick the wave size

What happens if we design for the lowest rate of change of the righting arm then?

## Part 8. Kinds of water

### again

![again](thumbs/again.jpg)

Diagram: guided game: flat water with each hull, then wind chop, ocean swell, wave face

Let’s do this again, starting from flat water, but this time alongside some hulls designed for secondary stability, one with chines and one with a deep v keel, and in some more realistic wave scenarios

- flat/rec: A flat kayak on flat water is very stable. A cheerio floating in a bowl of milk.
- flat/chine: A kayak designed for secondary stability has to lean a little bit to one side to be stable, and requires a little lean help from the paddler. A balancing buoy.
- flat/deepv: A kayak designed for secondary stability has to lean a little bit to one side to be stable, and requires a little lean help from the paddler. A balancing buoy.
- chop: A little brisk wind makes small fast waves like small bumps in a road
- swell: A long ocean swell makes big long hills. The kayak tilts with the hill, but so does the water under it, so it barely notices.
- face: A steep wave face that stays put is different. Now you do have to get on the edge of the kayak.

### surfing

Diagram: text only

Ok this is fun let’s try to surf

### side

![side](thumbs/side.jpg)

Diagram: game plays itself: side current, held level

First, balancing in side current on flat water

### butt   (linked to previous)

![butt](thumbs/butt.jpg)

Diagram: game plays itself: side current, bottom turned to the current

You have to face your butt towards oncoming current, so the water can’t grab your upstream edge and trip you

### tryit

![tryit](thumbs/tryit.jpg)

Diagram: game: side current, pick a hull

Try it

### surf

![surf](thumbs/surf.jpg)

Diagram: game: standing wave, pick a hull; sunglasses after 8 s

Now let’s put that current up on a wave

## Part 9. Review, conclusion, and the full demo

### rev1

![rev1](thumbs/rev1.jpg)

Diagram: the + hull and the − hull side by side

The righting arm tells you which way a tilted kayak goes. (+Positive), it rights itself. (-Negative), it capsizes.

### rev2

![rev2](thumbs/rev2.jpg)

Diagram: four hulls and their curves on one chart

Plot it for every tilt angle and you get the stability curve. Every hull shape has its own.

### rev3

![rev3](thumbs/rev3.jpg)

Diagram: recreational and deep-vee curves with primary and secondary bands

No curve is best everywhere. High primary stability is solid on flat water but gets thrown around by steep waves. High secondary stability asks for your balance but holds you on edge.

### design

Diagram: text only

Now design your own. Change the shape, watch the curve change, then paddle it.

### tries

Diagram: text only

Try these challenges, on your own or against a friend:

1. Make a design that is very hard to balance in flat water.
2. Now try to make one that requires no intervention in large waves.
3. Try to maximize the amount you can tilt before capsizing.
4. Try to minimize it without being completely unstable.
5. Make a profile that changes gradually, or has erratic changes.

### forth

Diagram: text only; then the link to the demo

Now go forth and see how different hull shapes can affect your ability to keep a kayak from capsizing in different wave scenarios!
