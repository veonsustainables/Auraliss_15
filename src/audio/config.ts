/**
 * Everything worth tuning by ear. Change a number, save, and switch the sound off and on again to hear it.
 * All sound is made in the browser from these settings. There is no recording and so no loop.
 */
export const audio = {
  /** Loudness of everything, 0 to 1. */
  volume: 0.25,
  /** Seconds. */
  fadeIn: 2.5,
  fadeOut: 0.6,

  /** How open the sound is. 0.6 is dark and soft, 1.5 is bright and clear. */
  brightness: 1,
  /** How often small notes appear. 0 is never, 1 is every 3 to 12 seconds, 2 is twice as often. */
  pingDensity: 1,

  /** The lowest note of the pad, in hertz. 146.83 is D, 130.81 is C, 164.81 is E. */
  root: 146.83,
  /** The notes that may be used, in semitones above the root. This is a major scale without its fourth, so any of them fit together. */
  scale: [0, 2, 4, 7, 9, 11],

  /** Seconds between chord changes, and between small notes. A new random value is drawn every time. */
  chordEvery: [25, 50],
  pingEvery: [3, 12],

  /** Balance between the parts, before `volume`. 0 switches a part off. */
  levels: {
    pad: 1,
    drone: 1,
    air: 1,
    shimmer: 1,
    pings: 1,
    /** The steady pulse on the Services pages. */
    pulse: 1,
    /** Ayam and Zyren arriving. */
    chimes: 1,
    /** Hover and click. */
    ticks: 1,
    /** Your own files in public/audio. */
    stems: 0.7,
  },

  /** Length of the room in seconds, and how much of the small notes goes into it. */
  room: 5.5,
  echo: 1,

  /** How much scrolling opens the sound. 0 is not at all. */
  scroll: 1,
};

/** What each page asks for, on top of the settings above. The name is the `page` in src/pages. */
export interface Mood {
  brightness: number;
  /** Times the density of small notes. */
  pings: number;
  /** Strength of the steady pulse. */
  pulse?: number;
  /** Who plays the small notes: both at random, one of them, or one after the other. */
  voice?: 'both' | 'ayam' | 'zyren' | 'duet';
  /** More room, less pad. */
  space?: number;
  /** Semitones above the root. With a chord of its own a page settles on it and stays there. */
  chord?: number[];
}
export const moods: Record<string, Mood> = {
  home: { brightness: 1.2, pings: 1 },
  services: { brightness: 0.95, pings: 0.8, pulse: 1 },
  'factory-automation': { brightness: 0.9, pings: 0.8, pulse: 1.1 },
  'digital-twin': { brightness: 1.05, pings: 0.9, pulse: 0.8 },
  products: { brightness: 1, pings: 1, voice: 'duet' },
  ayam: { brightness: 0.85, pings: 1, voice: 'ayam' },
  zyren: { brightness: 1.25, pings: 0.9, voice: 'zyren', space: 0.4 },
  agents: { brightness: 1.1, pings: 1.4 },
  research: { brightness: 0.9, pings: 0.5, voice: 'zyren', space: 1 },
  blog: { brightness: 0.7, pings: 0.5, voice: 'ayam' },
  post: { brightness: 0.65, pings: 0.35, voice: 'ayam' },
  contact: { brightness: 0.95, pings: 0.6, chord: [0, 7, 12, 16] },
  missing: { brightness: 0.6, pings: 0.4, space: 0.8 },
};

/** How open each kind of section is. The names are the settings in src/stage/weather.ts. */
export const scenes: Record<string, number> = { dawn: 1.1, corona: 1.1, day: 1.3, studio: 1, studioLeft: 1, hall: 0.95, silk: 1.05, still: 0.85, dusk: 0.8 };
