# Motion inventory

Every moving sequence on the site at tag `v2-frozen`, before update v2.1. No new sequence may repeat one of these.

Three things hold everywhere, and new sequences should follow them:

- The script never pins or forces the scroll. Where a picture holds still, it is a plain sticky box and the words pass at normal speed.
- Scrolling picks a step. The character or machine then acts in its own time, and scrolling back returns it to the earlier step.
- Timing comes from `src/motion/tokens.ts`: 0.2 s react, 0.6 s interface, 1.25 s reveal, `expo.out`.

## On every page

| Id | Sequence |
|---|---|
| S1 | **Heading lines.** Each line of a heading rises out of a soft mask, 0.1 s apart. |
| S2 | **Rise and fade.** Text, buttons and rows lift 30 px and fade in. Lists do it one item after another. |
| S3 | **Travelling light.** One turquoise light moves, grows and changes mood from section to section, blended by scroll. |
| S4 | **Night to day.** Light sections arrive as a soft band of daylight, and the header turns pale with dark text. |
| S5 | **Floor and reflection.** A mirror floor fades in under characters and machines. Not on phones. |
| S6 | **Dust.** Soft points of light drift, and move past faster with the scroll. |
| S7 | **Closing eclipse.** The last words sit inside a bright ring around a dark disc. Every page with a closing scene. |
| S8 | **Reading line.** A thin line under the header grows with the scroll. |
| S9 | **Page change.** Words lift away, the light sinks, and the next page rises out of the same dark. |
| S10 | **Pointer.** Trailing ring, magnetic buttons, a spotlight on panels, a sheen across buttons. |
| S11 | **Panel edge.** A light runs slowly around the edge of glass panels. |

## Home

| Id | Sequence |
|---|---|
| H1 | **Loader.** The number counts to 100 over a thin bar while the eclipse starts to glow behind it. Not tied to scroll. |
| H2 | **Opening.** Zyren glides in from the side and folds. Ayam stands beside her. Both stand before the eclipse and look at the cursor. |
| H3 | **Factory machine.** An arm builds a motor on a conveyor, part by part, in a loop on its own clock. |
| H4 | **Scan to twin.** A sheet of light crosses the motor once, and its twin appears beside it where the light has passed. |
| H5 | **Showcase.** Three lines of large type rise in turn. Ayam walks in from the left, Zyren glides down, and they look at each other. Background clips play here when there are any. |
| H6 | **Testimonials in depth.** Three quotes move at slightly different speeds. Not on phones. |
| H7 | **Research title.** The title stays in place while the topics pass beside it. |

About, "Where does it hurt?", blog preview and team use only S1, S2 and S4.

## Services

| Id | Sequence |
|---|---|
| V1 | **Half matter, half light.** The motor and its twin share one place. A sheet of light drifts back and forth and divides them. Not tied to scroll. |

The two service sections and "Which one first?" use only S1, S2 and S4.

## Factory Automation

| Id | Sequence |
|---|---|
| F1 | **One machine being built.** The picture holds while five stations scroll past. The arm loads, shapes, joins, checks with a sheet of light, and packs. The view turns a little at each station. |

## Digital Twin

| Id | Sequence |
|---|---|
| D1 | **Scan.** The picture holds. A sheet of light crosses the motor and leaves the twin behind. |
| D2 | **Push the copy.** A slider speeds the twin up. It heats, shakes and comes apart, and the original runs on. Driven by the slider, not by scroll. |

## Products

| Id | Sequence |
|---|---|
| P1 | **Ayam arrives.** He walks in from the left to an empty floor. |
| P2 | **Zyren arrives.** She glides down from the right. |
| P3 | **Three moments, two reactions.** The picture holds while three situations scroll past. Each changes the pose of both: he crouches, sits or stands, and she half opens, opens or folds. |

## Ayam

| Id | Sequence |
|---|---|
| A1 | **One shot of Ayam.** He walks in from the right. The steps bring a close-up of the face, then low and sideways, then sitting with a head tilt. |
| A2 | **Open machine.** The motor comes apart along its axis. Pointing at a part in the list lifts it and lights it up. |

## Zyren

| Id | Sequence |
|---|---|
| Z1 | **One shot of Zyren.** She glides down. The steps show Admin (folded), Advisor (open, further away) and Decision (folded again, a close-up and a nod). |

## Agents

| Id | Sequence |
|---|---|
| G1 | **Kiln takes shape.** 125 blocks move from a restless cube to a rising stair to a screen, step by step. |
| G2 | **Murmur gathers.** A flock of slivers becomes a wave, gathers around one point, and flies on. |
| G3 | **Workspace.** Kiln and Murmur react to the request you choose, and plan steps tick off. Driven by clicks, not by scroll. |

## Research, Blog, Blog post

Only S1 to S6, with S7 at the end of Research. On Research, one question fills the screen at a time and the light changes side.

## Contact

| Id | Sequence |
|---|---|
| C1 | **Being watched.** Both characters look at the field you are filling in. They react when the message is checked: she opens and he hops, or she nods and he perks up. Not tied to scroll. |

## Page not found

| Id | Sequence |
|---|---|
| N1 | **Looking too.** Ayam walks in from the right, low to the floor, and searches. |

---

## Ideas in the v2.1 pool that already exist here

| Page | Idea | Clashes with | Plan for step 4 |
|---|---|---|---|
| Digital Twin | Reality-to-twin slider wipes across a machine | V1, D1, H4 | Drop |
| Digital Twin | Layers peel apart and reassemble | A2, and the end of D2 | Keep only as flat layers of data, not machine parts |
| Ayam | Parts tree builds as an exploded view | A2, on the same page | Keep the tree, leave out the explosion |
| Services | Stack of layers separates in 3D | Near the idea above | Only one of the two pages gets it |
| Home | Showcase opens through an iris mask | H5 is in the same place | The iris opens first, then H5 plays unchanged |
| Home | Testimonials on a 3D ring | H6 is in the same place | Skip, or replace H6 if you allow it |

The pool has no ideas for **Agents** and **Page not found**. Agents will get two new sequences of its own. Page not found stays as it is.
