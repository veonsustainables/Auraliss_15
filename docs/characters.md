# Ayam and Zyren

Both are original living creatures, made in code. There is no picture, model file or outside artwork behind them.

- **Ayam** is a small, soft creature in cream and cocoa, with big ears, a ringed tail and a turquoise scarf. He carries a wrench and a small device with a hologram.
- **Zyren** is a white moth spirit with a deep soft collar, feathered antennae and large sea-green wings that fold like a cloak.

## What felt mechanical in the frozen version

The stand-ins were a black four-legged machine and a white one with blades.

| Where | What felt mechanical |
|---|---|
| Zyren, everywhere | She bobbed up and down on one even wave. |
| Zyren, everywhere | Head, body and entrance all slowed down the same way, without overshoot, so nothing had weight. |
| Zyren, everywhere | Her head followed the cursor in one long glide, the way a camera does. |
| Ayam, everywhere | His tail was one wave at a fixed speed, and his breath repeated exactly. |
| Ayam, Home, Products, his page | He marched in at one speed with an even step, turned on the spot and stopped. |
| Both, everywhere | They looked at the cursor without ever looking away. A light went on and off instead of an eye that blinks. |
| Both, Products and own pages | Poses changed all at once, as if a switch was turned. |

## What they do now

| | Ayam | Zyren |
|---|---|---|
| **Gaze** | Eyes jump first, the head follows with a small swing, the shoulders come last. | Eyes jump, then the head turns in one short movement and holds still before it moves again. |
| **They look at** | The cursor when it moves, now and then the heading you are reading, each other, his own hologram. | The cursor when it moves, now and then the heading you are reading, each other. |
| **Blinks** | Real lids, every 2 to 6 seconds, sometimes twice, sometimes slowly. | The same, on her own clock, and sometimes with a turn of the head. |
| **Small life** | Each ear flicks on its own. A head tilt that lasts a moment. Weight from one foot to the other. A scratch behind the ear. | Her fur ruffles in a short shake, the antennae twitch, the folded hands settle. |
| **Follow-through** | Eleven links of tail pass each movement on, later and wider. Ears, scarf and fur swing after the body. | Wing tips and the long tails arrive after the wings. The two wings are never quite in step. |
| **Signature** | He twirls the wrench, with a wind-up and a small swing at the end. | Wings open with a spring and close slowly, until they hang like a cloak. |
| **Movement** | Real steps: each foot stays where it stands. He crouches, sits, hops. | She hovers on a soft, uneven wing beat, leans into a glide, sinks a little when she arrives. |
| **Entrance and exit** | Motes of light gather into him and he walks to his place. On leaving the page he turns back into light. | She glides down out of the light with wide wings. On leaving, the same light. |

The hologram is a turning wireframe above Ayam's device only. On Digital Twin he watches the light scan the machine, hops when the twin appears, and ducks when you push the twin too far.

With reduced motion, or without WebGL, both are still pictures with a gentle fade.

## Where things are

| What | Where |
|---|---|
| Fur, eyes, lids, light, motes | `src/stage/characters/fur.ts` |
| What they notice, when they blink, how they arrive | `src/stage/characters/living.ts` |
| Their bodies, colours and movements | `src/stage/characters/ayam.ts`, `zyren.ts` |
| Ayam's hologram | `src/stage/characters/hologram.ts` |

To change a colour, edit the list at the top of `ayam.ts` or `zyren.ts` (red, green, blue in linear light, 0 to 1). Afterwards make the still pictures again: `npm run stills -- ayam`.
