# AURALISS website

## Run it

```
npm install
npm run dev
```

Open the address shown in the terminal. `npm run build` checks the code and builds the site into `dist/`. `npm run preview` shows that built version.

## Publish on GitHub Pages

`.github/workflows/pages.yml` builds the site and publishes it on every push to `main`. The site is then served at `https://veonsustainables.github.io/Auraliss_14/`.

One-time setup: in the repository, open **Settings → Pages** and choose **Source: GitHub Actions** (the workflow can also enable this itself). Then run the workflow from the **Actions** tab, or push to `main`.

Internal links are written with `link()` from `src/lib/link.ts`, so they work at the root and in the repository folder. Write a new link the same way.

## Where to add things

| What | Where |
|---|---|
| **Logo** | `public/logo.svg` (or `public/logo.png`). Transparent, in white or turquoise. It then appears in the header, footer and loader. |
| **Background videos** | `public/videos/`, as `.mp4` or `.webm`. They play in the full-screen section of the home page, in your colours, and dissolve into each other. No code change. |
| Page headlines and summaries | `src/data/pages.ts` |
| Slogan, menu, contact details | `src/data/site.ts` |
| Home page copy, quotes, team | `src/data/home.ts` |
| Ayam and Zyren | `src/data/products.ts` |
| Kiln and Murmur, and what they answer | `src/data/agents.ts` |
| Services, research, contact form | `src/data/services.ts`, `research.ts`, `contact.ts` |
| Blog posts | `src/content/blog/`, one `.md` file per post. Remove `placeholder: true` when a post is real. |
| **Sound files (stems)** | `public/audio/`, as `.mp3`, `.m4a`, `.ogg` or `.wav`. Optional. They play under the generated sound. No code change. |
| Loudness, brightness and notes of the sound | `src/audio/config.ts` |
| Colours, type, spacing, timing | `src/styles/tokens.css` and `src/motion/tokens.ts` |

All copy is draft. Anything that starts with "Placeholder" needs real content. While developing, a line under the footer names the files that hold that page's copy.

## Not connected yet

- **Contact form.** It checks the answers and sends nothing. Add your email service at the marked line in `src/motion/form.ts`, then change the messages in `src/data/contact.ts`.
- **Kiln and Murmur.** The workspace on the Agents page is a guided demonstration with answers written in advance, and says so. To connect a real service, replace `answer()` in `src/motion/pages/agents.ts`. Call the service from a server, never from the browser, so its key stays private.

## Who is who

| Name | What | Where it appears |
|---|---|---|
| **Ayam** | Robot. Black, four legs, one lens. Walks, crouches, sits. | Home (no text about him), Products, his own page, Contact, 404 |
| **Zyren** | Robot. White, hovers in a cloak of blades that open. | Home (no text about her), Products, her own page, Contact |
| **Kiln** | Software agent that builds. 125 blocks that rearrange into what it makes. | Agents page only |
| **Murmur** | Software agent that listens. A flock that gathers where something changed. | Agents page only |

## Place a robot or a machine

Put an empty box in the layout. The stage draws the robot inside it, so it never sits on text:

```astro
<Mark actor="ayam" class="my-box" enter="walk-right" ask={{ yaw: -30, sit: 1 }} describe />
```

`ask` says how it stands: `yaw`, `look`, `sit`, `crouch`, `open`, `zoom` and more, listed in `src/stage/score.ts`. To change it while someone scrolls, put `data-cue='{"ayam":{"sit":1}}'` on the steps inside a `data-steps` list. Robots do only what they are asked to do. Scrolling alone never moves them.

## Set the light of a section

`data-scene="dawn"` picks one of the settings in `src/stage/weather.ts`: `dawn`, `corona`, `studio`, `studioLeft`, `hall`, `silk`, `still`, `dusk`, `day`. The light then moves from one section to the next by itself. `data-air='{"auraX":0.4}'` adjusts one value, `data-ground="light"` makes a daylight section, and `data-video="0.5"` shows the background videos there.

## Tune the sound

The sound is made live in the browser, from oscillators and noise. There is no recording, so there is no loop: chords, small notes and filters draw new random values every time.

All settings are in `src/audio/config.ts`. Change a number, save, and switch the sound off and on again.

| Setting | What it does |
|---|---|
| `volume` | Loudness of everything. 0.25 is the default. |
| `brightness` | 0.6 is dark and soft, 1.5 is bright and clear. |
| `pingDensity` | How often small notes appear. 0 is never, 2 is twice as often. |
| `root`, `scale` | The key, and the notes that may be used. |
| `levels` | Balance between pad, drone, air, shimmer, small notes, pulse, character chimes, clicks and your own files. 0 switches a part off. |
| `scroll` | How much scrolling opens the sound. |
| `moods` | What each page asks for: brighter, sparser, with a pulse, or settled on one chord. |

Your own files in `public/audio/` are optional. They are played in long pieces that start at random places and melt into each other. Use calm material of 40 seconds or more, in D major or without a clear key. `levels.stems` sets how loud they are.

Browsers allow sound only after a click, tap or key press. A first visit to the home page therefore ends the loader with **Enter with sound** and **Enter muted**. The choice is remembered, so the buttons do not come back, and a remembered "on" starts with the first click. To see the buttons again, delete `auraliss-sound` from the browser's local storage, or open a private window.

`engine.ts` makes the sound, and `sound.ts` tells it about scrolling, sections, pages and characters and runs the button in the header.

## Change a model

The robots and machines are original shapes described in code, in `scripts/models/`. After a change:

```
npm run models -- ayam
npm run stills -- ayam
```

`models` rebuilds the file in `public/models/`. `stills` photographs it for visitors who see the site without motion. It needs the dev server running on port 4331, and Playwright (`npm i --no-save playwright`).

## Compare two versions

`node qa/shoot.mjs after dist` photographs every page of the built site, and `node qa/compare.mjs before after` lists every difference in text, place, size, font and colour from the frozen version. Both explain themselves at the top of the file. [docs/motion-inventory.md](docs/motion-inventory.md) lists the sequences that exist.

## How it works

- **Stage** (`src/stage/`): one Three.js canvas behind every page. It is kept when the page changes, so the background never restarts. `atmosphere.ts` paints the air, `picture.ts` puts each frame together, `actor.ts` places the robots. A page loads only the models it shows.
- **Motion** (`src/motion/`): `scenes.ts` runs the steps of a scene, `reveal.ts` brings in text, `pages/` holds what only one page does. The page always scrolls at its normal speed. Nothing is pinned by script.
- **Without motion**: visitors who prefer reduced motion, or who use the switch in the footer, get still pictures and the same content. The same applies without WebGL.
