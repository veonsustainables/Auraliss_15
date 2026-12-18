# Motion inventory

Every moving sequence on the site at tag `v2-frozen`, before update v2.1. No new sequence may repeat one of these.

The second part lists what v2.1 added. How the characters move now is in [characters.md](characters.md).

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

# Added in v2.1

Same line weights, colours, easing and timing as above. One lead movement at a time. Every one has a simpler version for phones, and without motion the finished picture is simply there. Copy is in `src/data/sequences.ts`, code in `src/motion/sequences/`, markup in `src/components/seq/`.

| Page | Sequence | On phones |
|---|---|---|
| Home | **Decoded statement.** The lines rise as before, but their letters are unreadable until a light has read them. | Fewer letters change at once. |
| Home | **Shutter.** The full-screen scene opens through a round shutter with corner marks and a clock that counts the scroll. Then the scene plays as before. | No clock. |
| Home | **Net of questions.** Points circle three questions, come closer and link. Illustrative. | Fewer points, no drift. |
| Home | **Light over the team.** One light passes over the portraits and uncovers them. | Both portraits of a row at once. |
| Home | **The name.** It stretches with the speed of the scroll, springs back, and four lines start up below it. | Smaller stretch, no typing. |
| Services | **Three layers.** One block comes apart into sensing, data and control. A signal rises through them. | Above the text, smaller gaps. |
| Services | **Calmer line.** A nervous line draws itself, settles and climbs. Illustrative. | Lower drawing. |
| Factory Automation | **Ladder logic.** The diagram draws, then each rung lights up when both conditions are true. | Labels below each other. |
| Factory Automation | **Sorting.** Mixed pieces run along a belt, lean into the turn and stop in their lane. | Larger pieces, lanes as a list. |
| Digital Twin | **In step.** The twin's pulse trails behind the machine's, overshoots once and locks. Illustrative. | Fewer points. |
| Digital Twin | **Four futures.** Today branches into four. Three fade, the chosen one stays. | Names beside short branches. |
| Products | **Conversation.** Each line runs across from one to the other, and the other one reacts. | Characters above the lines. |
| Products | **Orbits.** Two ring systems come together around one centre. | Smaller rings. |
| Ayam | **Dimension lines.** They grow around the closed machine, as on a drawing. No numbers. | Text above the machine. |
| Ayam | **Parts tree.** Branches grow, then the parts take their places. Ayam watches, and hops at the end. | Ayam above the tree. |
| Zyren | **Dial.** A ring of three parts jumps to Admin, Advisor and Decision and locks. | One role at a time below the dial. |
| Zyren | **Gates.** A recommendation waits at four gates. The last one is yours. | Vertical. |
| Agents | **Sentence to tool.** The words of a request fly to their places in a small tool. | Tool below the sentence. |
| Agents | **One signal.** A restless field falls quiet, and one reading is left standing. Illustrative. | A third fewer bars. |
| Research | **Staircase of papers.** It turns and climbs with the scroll. Placeholder. | Below the text, no drift. |
| Research | **Years.** A marker slides along and lights up each step. Placeholder data. | Vertical. |
| Blog | **Hand of cards.** The notes open like a fan. Each card is a link. | Three cards. |
| Blog | **Magnetic topics.** Loose posts are pulled to their topic. A topic can also be pressed. | Small offsets only. |
| Blog post | **Contents rail.** It stays beside the text and shows where you are. | A line beside the heading you are reading. |
| Contact | **System check.** The fields come up one by one, each with a tick. | Faster. |
| Contact | **Packet.** When the form is complete, particles stream away past the two characters. The message still says that nothing was sent. | Fewer particles. |

## Ideas from the pool that were left out

| Page | Idea | Why |
|---|---|---|
| Home | Testimonials on a 3D ring | The testimonials already move in depth (H6), and that is frozen. |
| Home | Blog preview in two rows | There are only three posts. |
| Digital Twin | Reality-to-twin slider | The same as V1, D1 and H4. |
| Digital Twin | Layers peel apart | Services has the layers now. |
| Products | Spec lines with dimension arrows | Ayam has the dimension lines. |
| Ayam | The tree as an exploded view | The same page already opens the machine (A2). |

Page not found has no new sequence. Nothing was planned for it.
