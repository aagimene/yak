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

## Part 1. What is a kayak

### title

Diagram: text only

A floating shape, that doesn’t flip over

### ask

Diagram: text only

What is the simplest way to define a kayak?

### solid

![solid](thumbs/solid.jpg)

Diagram: 3D kayak shape

A kayak is a 3-dimensional, mostly static, shape

### float

![float](thumbs/float.jpg)

Diagram: 3D kayak shape, water arrives

...and it has to float

### log

![log](thumbs/log.jpg)

Diagram: a floating log, end on

So is a log a kayak?

### rolls

![rolls](thumbs/rolls.jpg)

Diagram: paddler on the log capsizes; speech bubble

Probably, but if you try to paddle one, you’ll quickly fall

### why

![why](thumbs/why.jpg)

Diagram: paddler wobbling on the log

Why though?

## Part 2. Two forces

### forces

![forces](thumbs/forces.jpg)

Diagram: two big labelled arrows, gravity and buoyancy

When sitting still, there are two forces at play: gravity and buoyancy

### gravity

![gravity](thumbs/gravity.jpg)

Diagram: paddler and hull as squares, each with a down arrow

Gravity is the weight of the kayak and the paddler

### buoyancy

![buoyancy](thumbs/buoyancy.jpg)

Diagram: rubber ducks fill the part under water, each with an up arrow

Buoyancy is all the floaty bits that are submerged under the waterline, pushing upwards

### cancel

![cancel](thumbs/cancel.jpg)

Diagram: the two big arrows again, over the squares and ducks

The kayak is floating, so the buoyancy force cancels out the gravity force.

### centers

![centers](thumbs/centers.jpg)

Diagram: the two centers appear, their arrows grow

Each force acts as if from a single point: the center of gravity, and the center of buoyancy.

### aligned

![aligned](thumbs/aligned.jpg)

Diagram: dashed vertical line through both centers

If one center is straight above the other, nothing tilts the kayak, and it won’t roll.

### sym1

![sym1](thumbs/sym1.jpg)

Diagram: left half tinted, centerline

For the centers to line up when the kayak sits level, it has to be the same on both sides.

### sym2

![sym2](thumbs/sym2.jpg)

Diagram: same, with the paddler

So let’s add that to our definition: a kayak is symmetrical, left to right.

## Part 3. Tip it

### tip

![tip](thumbs/tip.jpg)

Diagram: the hull tips slowly; ducks slide to the low side

What we can do is tip the kayak slightly

### vectors

![vectors](thumbs/vectors.jpg)

Diagram: same tilt, the two centers apart

The center of gravity tips over with the kayak. The center of buoyancy moves toward the side that went under.

### armdef

![armdef](thumbs/armdef.jpg)

Diagram: the righting arm drawn and labelled

The sideways distance between the two forces is the “righting arm”.

### armlen

![armlen](thumbs/armlen.jpg)

Diagram: hull rocks; the arm grows and shrinks

The longer the righting arm, the harder the two forces tilt the kayak. Its direction says which way.

### righting

![righting](thumbs/righting.jpg)

Diagram: flat hull tilted, blue + on the arm

If the center of buoyancy is further toward the low side, the forces tilt the kayak back upright. It is “righting” itself, and we count the arm as (+positive +).

### capsizing

![capsizing](thumbs/capsizing.jpg)

Diagram: tall hull tilted, orange − on the arm

But if the center of gravity is further toward the low side, they tilt it further over. It is “capsizing”, or flipping upside down, and we count the arm as (-negative −).

### unstable

![unstable](thumbs/unstable.jpg)

Diagram: tall hull tips a little, then goes over

Let’s see an example of an unstable kayak. When we tilt it slightly, the righting arm becomes (-negative), and the kayak capsizes

### stable

![stable](thumbs/stable.jpg)

Diagram: flat hull tips a little, then swings back

And now a stable kayak: when we tilt it slightly, the righting arm becomes (+positive), and the kayak rights itself.

## Part 4. The stability curve

### chart

![chart](thumbs/chart.jpg)

Diagram: the curve draws itself as the hull turns to upside down; draggable

To get an idea of the stability overall, we can plot the righting arm for every tilt angle. This is our “stability curve”

### crossing

![crossing](thumbs/crossing.jpg)

Diagram: hull held at the angle of capsize; marker on the curve

Above the line the kayak is righting. Below it, capsizing. Where the curve crosses the line is the angle of capsize.

## Part 5. Shapes and their curves

### profiles

![profiles](thumbs/profiles.jpg)

Diagram: three hulls side by side

Using this we can make lots of different stability profiles.

### rec

![rec](thumbs/rec.jpg)

Diagram: recreational hull and its curve

This is what a super-stable recreational kayak looks like.

> flat bottom, wide, a high early peak in the stability chart and a high angle of capsize

### sea

![sea](thumbs/sea.jpg)

Diagram: sea kayak hull; two curves

This is a performance sea kayak.

### k1

![k1](thumbs/k1.jpg)

Diagram: K1 hull; three curves

This is an Olympic racing K1 kayak.*

> * not exactly, but a skinny round kayak

### all

![all](thumbs/all.jpg)

Diagram: three hulls, three curves

Here are all three righting arm curves on one chart.

### terms

![terms](thumbs/terms.jpg)

Diagram: sea kayak curve with primary and secondary bands

You’ll often read or hear the terms primary stability and secondary stability.

### primary

![primary](thumbs/primary.jpg)

Diagram: hull rocks near upright; primary band lit

Primary generally meaning how stable when at near 0 tilt (centered on flat water),

### secondary

![secondary](thumbs/secondary.jpg)

Diagram: hull held on edge, spine upright; secondary band lit

and secondary meaning how stable when at higher angles, or on a kayak’s “edge”, either in waves or just leaning (“edging”) a kayak by curving your spine sideways

### prim

![prim](thumbs/prim.jpg)

Diagram: recreational and flat-bottom hulls, each with a small curve

Recreational kayaks and other flat bottomed boats usually have high primary stability

### sec

![sec](thumbs/sec.jpg)

Diagram: adds chines and deep vee hulls with curves

Kayaks with pronounced edges along the hull (chines), or deep v-shaped bottoms (vee keels) are usually designed to have high secondary stability

### compare

![compare](thumbs/compare.jpg)

Diagram: the four small curves slide into one chart

How do their stability curves compare?

## Part 6. The ideal curve

### ideal

![ideal](thumbs/ideal.jpg)

Diagram: three hulls, three curves

So what is the ideal stability curve?

### farthest

![farthest](thumbs/farthest.jpg)

Diagram: capsize angles marked

One with the highest amount of tilt until capsize?

### peak

![peak](thumbs/peak.jpg)

Diagram: peaks marked

The one with the highest maximum righting arm?

### highest

![highest](thumbs/highest.jpg)

Diagram: areas shaded

Or the most righting arm overall, the biggest area under the curve?

### early

![early](thumbs/early.jpg)

Diagram: peak angles marked

What’s the practical difference between having the peak righting arm at lower or higher tilt angles?

### findout

![findout](thumbs/findout.jpg)

Diagram: three hulls, three curves

Let’s find out.

## Part 7. Paddler and waves

### waves

![waves](thumbs/waves.jpg)

Diagram: game plays itself: sea kayak, medium waves, perfect paddler

Let’s add a paddler and some waves now. A “perfectly stable paddler” leans their body against the tilt, just enough to keep the center of gravity in line with the center of buoyancy

### turn

![turn](thumbs/turn.jpg)

Diagram: guided game: three hulls, small / medium / large waves

Now your turn: see up until what wave height you can avoid capsizing.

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

### slope

![slope](thumbs/slope.jpg)

Diagram: slope of each curve

We can derive that rate of change as the slope of the stability curve

### steep

![steep](thumbs/steep.jpg)

Diagram: slope of each curve

A steep start feels solid on flat water, but it also makes the kayak follow every wave.

### did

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

### butt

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
