/**
 * The sound of the site, made live from oscillators and noise. One engine for the whole visit: it is built once and
 * survives page changes. It knows nothing about pages or buttons. src/audio/sound.ts tells it what is happening.
 *
 *   pad, shimmer, drone, air ──┐
 *   pings, chimes, pulse ──────┼─ mix ─ volume ─ limiter ─ fade ─ speakers
 *   room and echo ─────────────┘
 */
import { audio, moods, scenes, type Mood } from './config';

const between = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** One note of the pad: three slightly different tones that drift against each other, and a high glint for the shimmer. */
class PadNote {
  private out: GainNode;
  /** The glint has its own way out, so it can be opened without the rest. */
  private glint: GainNode;
  private sources: OscillatorNode[] = [];
  constructor(private ctx: AudioContext, readonly note: number, hz: number, pad: AudioNode, shimmer: AudioNode, attack: number) {
    const pan = new StereoPannerNode(ctx, { pan: between(-0.6, 0.6) });
    this.out = new GainNode(ctx, { gain: 0 });
    this.glint = new GainNode(ctx, { gain: 0 });
    for (const g of [this.out, this.glint]) g.gain.setTargetAtTime(1, ctx.currentTime, attack / 3);
    // Each note swells and sinks at a pace of its own.
    const sway = new GainNode(ctx, { gain: 0.8 });
    this.wobble(sway.gain, between(0.025, 0.08), 0.2);
    for (const [type, cents, level] of [['sawtooth', between(-9, -5), 0.3], ['sawtooth', between(5, 9), 0.3], ['triangle', between(-2, 2), 0.55]] as const) {
      const tone = this.tone(type, hz, cents), gain = new GainNode(ctx, { gain: level });
      this.wobble(tone.detune, between(0.05, 0.21), between(2, 5));
      tone.connect(gain).connect(sway);
    }
    sway.connect(pan).connect(this.out).connect(pad);
    const twinkle = new GainNode(ctx, { gain: 0.5 });
    this.wobble(twinkle.gain, between(0.11, 0.37), 0.45);
    this.tone('sine', hz * pick([4, 4, 6]), between(-6, 6)).connect(twinkle).connect(this.glint).connect(shimmer);
  }
  private tone(type: OscillatorType, frequency: number, detune: number) {
    const o = new OscillatorNode(this.ctx, { type, frequency, detune });
    o.start();
    this.sources.push(o);
    return o;
  }
  private wobble(param: AudioParam, rate: number, depth: number) {
    const gain = new GainNode(this.ctx, { gain: depth });
    // Slow enough to be read once per block of sound instead of for every sample, which costs far less.
    param.automationRate = 'k-rate';
    this.tone('sine', rate, 0).connect(gain).connect(param);
  }
  release(seconds: number) {
    const t = this.ctx.currentTime;
    for (const g of [this.out, this.glint]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, seconds / 4); }
    this.sources.forEach((s) => s.stop(t + seconds * 1.6));
    this.sources[0]!.onended = () => { this.out.disconnect(); this.glint.disconnect(); };
  }
}

export class Engine {
  readonly ctx: AudioContext;
  private mix: GainNode;
  private volume: GainNode;
  private fade: GainNode;
  private meter: AnalyserNode;
  private bins: Uint8Array<ArrayBuffer>;
  private room: GainNode;
  private echo: GainNode;
  private pad: GainNode;
  private padFilter: BiquadFilterNode;
  private swell: GainNode;
  private shimmer: GainNode;
  private drone: { tone: OscillatorNode; ratio: number }[] = [];
  private deep: GainNode;
  private airGain: GainNode;
  private airFilter: BiquadFilterNode;
  private noise: AudioBuffer;

  private notes: PadNote[] = [];
  private bass = 0;
  private mood: Mood = moods.home!;
  private open = 1;
  private scrolled = 0;
  private next = { chord: 0, ping: 0, drift: 0, pulse: 0, swell: 0 };
  private heard = { ayam: -9, zyren: -9 };
  private timer = 0;
  private turn = 0;
  private begun = 0;
  on = false;

  constructor(small: boolean) {
    // 32 kHz reaches as high as this sound ever goes, and takes a third less work than the usual 48.
    const ctx = (this.ctx = new AudioContext({ latencyHint: 'playback', sampleRate: 32000 })), gain = (value: number) => new GainNode(ctx, { gain: value });
    /* The way out */
    this.mix = gain(0.62);
    this.volume = gain(audio.volume);
    this.fade = gain(0);
    const low = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 32, Q: 0.5 });
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -14, knee: 6, ratio: 20, attack: 0.002, release: 0.22 });
    // The browser's compressor raises everything by a fixed amount. This takes it back, so `volume` means what it says.
    const level = gain(0.45);
    this.mix.connect(low).connect(this.volume).connect(limiter).connect(level).connect(this.fade).connect(ctx.destination);
    this.meter = new AnalyserNode(ctx, { fftSize: 1024, smoothingTimeConstant: 0.72, minDecibels: -74, maxDecibels: -22 });
    this.bins = new Uint8Array(this.meter.frequencyBinCount);
    this.mix.connect(this.meter);

    /* Room: a burst of noise that dies away, darker as it goes */
    const seconds = small ? Math.min(3, audio.room) : audio.room, reverb = new ConvolverNode(ctx, { buffer: this.impulse(seconds) }), wet = gain(1.1);
    this.room = gain(1);
    this.room.connect(reverb).connect(wet).connect(this.mix);

    /* Echo: two delays that feed each other, left and right */
    this.echo = gain(audio.echo);
    const left = new DelayNode(ctx, { delayTime: 0.47, maxDelayTime: 2 }), right = new DelayNode(ctx, { delayTime: 0.71, maxDelayTime: 2 });
    const tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2300, Q: 0.3 }), back = gain(0.42);
    const toLeft = new StereoPannerNode(ctx, { pan: -0.7 }), toRight = new StereoPannerNode(ctx, { pan: 0.7 }), echoOut = gain(0.5);
    this.echo.connect(left).connect(right).connect(tone).connect(back).connect(left);
    left.connect(toLeft).connect(echoOut);
    right.connect(toRight).connect(echoOut);
    echoOut.connect(this.mix);
    echoOut.connect(this.room);

    /* Pad */
    this.pad = gain(0.23 * audio.levels.pad);
    this.padFilter = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 500, Q: 0.6 });
    const second = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4800, Q: 0.2 });
    this.swell = gain(1);
    this.pad.connect(this.padFilter).connect(second).connect(this.swell);
    this.swell.connect(this.mix);
    this.swell.connect(new GainNode(ctx, { gain: 0.35 })).connect(this.room);
    this.shimmer = gain(0);
    const thin = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 500 });
    this.shimmer.connect(thin).connect(this.mix);
    thin.connect(this.room);

    /* Drone: the root, low, with two softer tones that come and go at paces of their own */
    const deep = (this.deep = gain(0.15 * audio.levels.drone)), round = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 260 });
    for (const [type, ratio, level, sway] of [['sine', 0.5, 0.62, 0.1], ['triangle', 1, 0.2, 0.14], ['triangle', 0.25, 0.22, 0.12]] as const) {
      const o = new OscillatorNode(ctx, { type, frequency: audio.root * ratio }), out = gain(level);
      o.connect(out).connect(deep);
      o.start();
      // Two slow waves whose lengths never fit together.
      for (const rate of [between(0.017, 0.031), between(0.043, 0.071)]) {
        const slow = new OscillatorNode(ctx, { frequency: rate });
        out.gain.automationRate = 'k-rate';
        slow.connect(gain(sway)).connect(out.gain);
        slow.start();
      }
      this.drone.push({ tone: o, ratio });
    }
    deep.connect(round).connect(this.mix);

    /* Air: two lengths of noise that never line up, behind a filter that wanders */
    this.noise = this.hiss(7.31);
    this.airGain = gain(0.02 * audio.levels.air);
    this.airFilter = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 620, Q: 0.5 });
    for (const [buffer, rate, pan] of [[this.noise, 0.83, -0.5], [this.hiss(11.87), 1, 0.5]] as const) {
      const s = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: rate });
      s.connect(new StereoPannerNode(ctx, { pan })).connect(this.airFilter);
      s.start(0, between(0, 7));
    }
    this.airFilter.connect(this.airGain).connect(this.mix);
    this.airGain.connect(new GainNode(ctx, { gain: 0.5 })).connect(this.room);
  }

  private hiss(seconds: number) {
    const buffer = new AudioBuffer({ length: Math.floor(seconds * this.ctx.sampleRate), sampleRate: this.ctx.sampleRate }), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
  private impulse(seconds: number) {
    const rate = this.ctx.sampleRate, length = Math.floor(seconds * rate), buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: rate });
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      let soft = 0;
      for (let i = 0; i < length; i++) {
        const k = i / length, shade = 0.5 * (1 - k) ** 2 + 0.035;
        soft += (Math.random() * 2 - 1 - soft) * shade;
        data[i] = soft * (1 - k) ** 2 * Math.exp(-k * 3.4) * Math.min(1, i / (rate * 0.025));
      }
    }
    return buffer;
  }

  private hz(note: number) { return audio.root * 2 ** (note / 12); }
  private ease(param: AudioParam, value: number, seconds: number) { param.setTargetAtTime(value, this.ctx.currentTime, seconds / 3); }

  /* ---------- on and off ---------- */

  private run = 0;
  /** Call this inside a click, tap or key press: browsers allow sound only then. */
  async start(fade = audio.fadeIn) {
    const mine = ++this.run;
    this.on = true;
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    await this.ctx.resume();
    if (mine !== this.run) return;
    if (!this.notes.length) { this.begun = this.ctx.currentTime; this.settle(); }
    this.ramp(1, fade);
    clearInterval(this.timer);
    this.timer = window.setInterval(() => this.tick(), 250);
    this.tick();
  }
  /** Fades out, then puts the whole engine to sleep so it costs nothing. */
  async stop(fade = audio.fadeOut) {
    const mine = ++this.run;
    this.on = false;
    if (this.ctx.state !== 'running') return;
    this.ramp(0, fade);
    await new Promise((r) => setTimeout(r, fade * 1000 + 60));
    if (mine !== this.run) return;
    clearInterval(this.timer);
    await this.ctx.suspend();
  }
  private ramp(to: number, seconds: number) {
    const g = this.fade.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + seconds);
  }

  /* ---------- what happens over time ---------- */

  private tick() {
    const t = this.ctx.currentTime, next = this.next;
    if (t > next.drift) { next.drift = t + between(3, 8); this.drift(); }
    if (t > next.chord) { if (next.chord) this.move(); next.chord = t + between(audio.chordEvery[0]!, audio.chordEvery[1]!); }
    const often = audio.pingDensity * this.mood.pings;
    if (t > next.ping) { if (next.ping && often > 0) this.ping(); next.ping = t + between(audio.pingEvery[0]!, audio.pingEvery[1]!) / Math.max(0.05, often); }
    // The pulse is written a little ahead, so a busy page cannot make it stumble.
    if (next.pulse < t) next.pulse = t + 0.3;
    while (next.pulse < t + 0.7) { if (this.mood.pulse) this.beat(next.pulse, this.mood.pulse); next.pulse += 60 / 54; }
  }

  /** The filter and the air wander, each time somewhere else and at another pace. */
  private drift(seconds = between(5, 12)) {
    const light = clamp(audio.brightness * this.mood.brightness * this.open, 0.3, 2.4), scroll = this.scrolled * audio.scroll, space = this.mood.space ?? 0;
    this.ease(this.padFilter.frequency, clamp(820 * light ** 1.3 * between(0.72, 1.32) * (1 + scroll * 2.4), 200, 6500), seconds);
    this.ease(this.airFilter.frequency, 620 * light * between(0.6, 1.7) * (1 + scroll * 0.8), seconds);
    this.ease(this.airGain.gain, 0.02 * audio.levels.air * between(0.5, 1.25) * (1 + space * 0.5 + scroll * 1.3), seconds);
    this.ease(this.pad.gain, 0.23 * audio.levels.pad * (1 - space * 0.35), seconds);
    this.shine(seconds);
  }
  private shine(seconds: number) {
    this.ease(this.shimmer.gain, audio.levels.shimmer * (0.007 * this.mood.brightness + 0.055 * this.scrolled * audio.scroll), seconds);
  }

  /** Scrolling opens the filter and lets the shimmer through. `speed` runs from 0 to 1. */
  scroll(speed: number) {
    if (Math.abs(speed - this.scrolled) < 0.03 && !(speed === 0 && this.scrolled)) return;
    const opens = speed > this.scrolled;
    this.scrolled = speed;
    this.drift(opens ? 0.7 : 2.6);
    this.next.drift = this.ctx.currentTime + between(3, 6);
  }

  /* ---------- harmony ---------- */

  /** Every note of the scale within reach of the pad. */
  private get ladder() { return [-12, 0, 12].flatMap((o) => audio.scale.map((n) => n + o)).filter((n) => n >= -1 && n <= 20); }
  private play(note: number, attack: number) { this.notes.push(new PadNote(this.ctx, note, this.hz(note), this.pad, this.shimmer, attack)); }
  /** The first chord of a visit: wide, with room between the notes. */
  private settle() {
    const ladder = this.ladder, chord = this.mood.chord ?? [pick([0, 0, 2]), 7, pick([11, 9]), pick([16, 14])];
    chord.forEach((n) => this.play(ladder.reduce((best, x) => (Math.abs(x - n) < Math.abs(best - n) ? x : best)), 4));
    this.notes.sort((a, b) => a.note - b.note);
  }
  /** Changes one or two notes by a step and leaves the others, so a change is felt before it is heard. */
  private move(attack = between(6, 10)) {
    const ladder = this.ladder, home = this.mood.chord;
    let left = home ? 4 : Math.random() < 0.55 ? 2 : 1;
    for (const i of [0, 1, 2, 3].sort(() => Math.random() - 0.5)) {
      const old = this.notes[i];
      if (!old || !left) continue;
      const others = this.notes.filter((n) => n !== old).map((n) => n.note), at = ladder.indexOf(old.note);
      const choices = home ? [home[i]!].filter((n) => n !== old.note) : [ladder[at - 1], ladder[at + 1], ladder[at + 2]].filter((n): n is number => n !== undefined && others.every((o) => Math.abs(o - n) >= 3));
      if (!choices.length) continue;
      old.release(attack);
      this.notes.splice(i, 1);
      this.play(pick(choices), attack);
      this.notes.splice(i, 0, this.notes.pop()!);
      left--;
    }
    // The ground moves now and then: the root, the sixth or the fifth below it.
    const bass = home ? 0 : Math.random() < 0.45 ? pick([0, 0, -3, -5]) : this.bass;
    if (bass === this.bass) return;
    this.bass = bass;
    // It sinks away, and comes back on the new note. It never slides.
    const t = this.ctx.currentTime, g = this.deep.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, 0.7);
    g.setTargetAtTime(0.15 * audio.levels.drone, t + 4, 1.4);
    for (const d of this.drone) { d.tone.frequency.cancelScheduledValues(t); d.tone.frequency.setValueAtTime(this.hz(bass) * d.ratio, t + 3.9); }
  }
  private lift(amount: number) {
    const t = this.ctx.currentTime, g = this.swell.gain;
    if (t < this.next.swell) return;
    this.next.swell = t + 3.5;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1 + amount, t, 0.7);
    g.setTargetAtTime(1, t + 2, 1.8);
  }

  /* ---------- the site speaks ---------- */

  /** A new page: its own mood, a step in the harmony and a soft swell. */
  page(name: string) {
    this.mood = moods[name] ?? moods.home!;
    this.open = 1;
    if (!this.on || !this.notes.length) return;
    this.drift(3);
    this.move(3.5);
    this.lift(0.35);
    this.next.chord = this.ctx.currentTime + between(audio.chordEvery[0]!, audio.chordEvery[1]!);
    this.next.ping = this.ctx.currentTime + between(2, 5);
  }
  /** The page is on its way out: the sound closes a little, like the light does. */
  leave() {
    if (!this.on) return;
    this.ease(this.padFilter.frequency, 240, 0.9);
    this.ease(this.airGain.gain, 0.035 * audio.levels.air, 0.6);
  }
  section(scene: string) {
    const open = scenes[scene] ?? 1;
    if (open === this.open && Math.random() < 0.5) return;
    this.open = open;
    if (!this.on || !this.notes.length) return;
    this.drift(2.4);
    this.lift(0.2);
    // Half of the time one note of the chord answers too.
    const t = this.ctx.currentTime;
    if (Math.random() < 0.5 && this.next.chord - t < 35) { this.move(4); this.next.chord = t + between(audio.chordEvery[0]!, audio.chordEvery[1]!); }
  }
  /** Ayam or Zyren comes in. `side` runs from -1 to 1. */
  chime(who: 'ayam' | 'zyren', side: number) {
    const now = this.ctx.currentTime;
    if (!this.on || !this.notes.length || now - this.heard[who] < 6) return;
    this.heard[who] = now;
    // Never lost in the first seconds, while the sound is still coming up.
    const t = Math.max(now + (who === 'zyren' ? 0.5 : 0.15), this.begun + 1.6), k = audio.levels.chimes;
    if (who === 'ayam') [-12, -5, 0].forEach((n, i) => this.pluck(this.near(n), t + i * between(0.1, 0.15), 0.34 * k, side * 0.6));
    else [12, 19, 23].forEach((n, i) => this.breath(this.near(n), t + i * between(0.16, 0.26), 0.15 * k, side * 0.6));
  }
  click(strong: boolean) {
    if (!this.on) return;
    const t = this.ctx.currentTime, level = (strong ? 0.05 : 0.018) * audio.levels.ticks, out = new GainNode(this.ctx, { gain: 0 });
    const s = new AudioBufferSourceNode(this.ctx, { buffer: this.noise }), shape = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: strong ? 1500 : between(2600, 3400), Q: 6 });
    out.gain.setValueAtTime(level * 6, t);
    out.gain.exponentialRampToValueAtTime(0.0001, t + (strong ? 0.06 : 0.03));
    s.connect(shape).connect(out).connect(this.mix);
    out.connect(this.echo);
    s.start(t, between(0, 6), 0.08);
    s.onended = () => out.disconnect();
  }

  /* ---------- small notes ---------- */

  /** The note of the scale that is closest. */
  private near(note: number) {
    const wrap = ((note % 12) + 12) % 12, base = note - wrap;
    return base + audio.scale.reduce((best, n) => (Math.abs(n - wrap) < Math.abs(best - wrap) ? n : best));
  }
  private ping() {
    const voice = this.mood.voice ?? 'both', t = this.ctx.currentTime + 0.05, k = audio.levels.pings, pan = between(-0.75, 0.75);
    const low = (at: number) => this.pluck(pick(audio.scale) + pick([-12, 0, 0]), at, between(0.17, 0.36) * k, pan);
    const high = (at: number) => this.breath(pick(audio.scale) + pick([12, 12, 24]), at, between(0.06, 0.14) * k, -pan);
    if (voice === 'duet') {
      // He says something, she answers. Now and then the other way round.
      const [first, then] = this.turn++ % 4 === 3 ? [high, low] : [low, high];
      first(t);
      then(t + between(0.6, 1.3));
      return;
    }
    const who = voice === 'both' ? pick([low, high]) : voice === 'ayam' ? low : high;
    who(t);
    // Sometimes a short run, like data passing by.
    if (Math.random() < 0.28) for (let i = 1, n = pick([2, 3, 3, 4]), at = t; i < n; i++) who((at += between(0.09, 0.24)));
  }

  /** Warm and plucked: a string that is bright for a moment and then dark. Ayam. */
  private pluck(note: number, t: number, level: number, pan: number) {
    const { ctx } = this, hz = this.hz(note), long = between(1.1, 1.9), out = new GainNode(ctx, { gain: 0 }), tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 300, Q: 1.2 });
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(level, t + 0.008);
    out.gain.exponentialRampToValueAtTime(0.0001, t + long);
    tone.frequency.setValueAtTime(Math.min(6000, hz * 7), t);
    tone.frequency.exponentialRampToValueAtTime(Math.max(120, hz * 1.4), t + 0.45);
    const voices = ([['triangle', 1, 0.8], ['sawtooth', 1.003, 0.22], ['sine', 2, 0.2]] as const).map(([type, ratio, part]) => this.voice(type, hz * ratio, part, t, long, tone));
    this.place(tone.connect(out), voices[0]!, pan, 0.8, 0.3);
  }
  /** Airy and high: soft glass with a little breath in front. Zyren. */
  private breath(note: number, t: number, level: number, pan: number) {
    const { ctx } = this, hz = this.hz(note), long = between(2.2, 3.4), out = new GainNode(ctx, { gain: 0 });
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(level, t + between(0.05, 0.14));
    out.gain.exponentialRampToValueAtTime(0.0001, t + long);
    const voices = ([[1, 0.8], [2.004, 0.16], [3.01, 0.06]] as const).map(([ratio, part]) => this.voice('sine', hz * ratio, part, t, long, out));
    const s = new AudioBufferSourceNode(ctx, { buffer: this.noise }), air = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: Math.min(9000, hz * 3), Q: 9 });
    s.connect(air).connect(new GainNode(ctx, { gain: 0.35 })).connect(out);
    s.start(t, between(0, 4), 0.5);
    this.place(out, voices[0]!, pan, 0.55, 0.7);
  }
  /** The steady pulse: felt more than heard, never twice the same strength. */
  private beat(t: number, strength: number) {
    const { ctx } = this, out = new GainNode(ctx, { gain: 0 }), level = 0.15 * strength * audio.levels.pulse * between(0.75, 1.1);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(level, t + 0.03);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    this.voice('triangle', this.hz(this.bass), 0.55, t, 0.7, out);
    this.place(out, this.voice('sine', this.hz(this.bass - 12), 1, t, 0.7, out), 0, 1, 0.12);
  }
  private voice(type: OscillatorType, frequency: number, level: number, t: number, long: number, to: AudioNode) {
    const o = new OscillatorNode(this.ctx, { type, frequency, detune: between(-4, 4) }), g = new GainNode(this.ctx, { gain: level });
    o.start(t);
    o.stop(t + long + 0.05);
    o.connect(g).connect(to);
    return o;
  }
  /** Puts a small note somewhere between left and right, and into the room. It is taken apart when its first tone has ended. */
  private place(from: AudioNode, tone: OscillatorNode, pan: number, dry: number, wet: number) {
    const { ctx } = this, spot = new StereoPannerNode(ctx, { pan: clamp(pan, -1, 1) }), near = new GainNode(ctx, { gain: dry }), far = new GainNode(ctx, { gain: wet });
    from.connect(spot);
    spot.connect(near).connect(this.mix);
    spot.connect(far).connect(this.room);
    far.connect(this.echo);
    tone.onended = () => { for (const node of [from, spot, near, far]) node.disconnect(); };
  }

  /* ---------- your own files ---------- */

  /** Each file plays in long pieces that start at random places and melt into each other, so it never loops. */
  async stems(files: string[]) {
    await Promise.all(files.map(async (file) => {
      const buffer = await fetch(file).then((r) => r.arrayBuffer()).then((data) => this.ctx.decodeAudioData(data)), blend = Math.min(8, buffer.duration / 4);
      const fadeUp = Float32Array.from({ length: 64 }, (_, i) => Math.sin(((i / 63) * Math.PI) / 2)), fadeDown = fadeUp.slice().reverse();
      const play = (t: number) => {
        const long = Math.min(buffer.duration * 0.8, between(24, 60)), from = between(0, buffer.duration - long), s = new AudioBufferSourceNode(this.ctx, { buffer }), g = new GainNode(this.ctx, { gain: 0 });
        g.gain.setValueCurveAtTime(fadeUp, t, blend);
        g.gain.setValueCurveAtTime(fadeDown, t + long - blend, blend);
        s.connect(g).connect(new GainNode(this.ctx, { gain: (audio.levels.stems * 0.5) / Math.sqrt(files.length) })).connect(this.mix);
        s.start(t, from, long);
        // The next piece is written down early, by a silent tone that sleeps whenever the engine sleeps.
        const bell = new OscillatorNode(this.ctx);
        bell.connect(new GainNode(this.ctx, { gain: 0 })).connect(this.mix);
        bell.onended = () => play(Math.max(this.ctx.currentTime, t + long - blend));
        bell.start(t);
        bell.stop(t + long - blend - 0.5);
      };
      play(this.ctx.currentTime + between(0.2, 6));
    }));
  }

  /* ---------- for the bars in the header ---------- */

  /** Writes the strength of each band, 0 to 1. */
  levels(out: number[]) {
    this.meter.getByteFrequencyData(this.bins);
    const top = this.bins.length * 0.22;
    for (let i = 0; i < out.length; i++) {
      const a = Math.floor(top ** (i / out.length)), b = Math.max(a + 1, Math.floor(top ** ((i + 1) / out.length)));
      let sum = 0;
      for (let k = a; k < b; k++) sum = Math.max(sum, this.bins[k]!);
      out[i] = (sum / 255) ** 1.4;
    }
  }
}
