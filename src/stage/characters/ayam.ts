/** Ayam, the engineer: a small, soft, curious creature in cream and cocoa, with big ears, a ringed tail and a scarf. Sizes are metres. */
import { CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, Group, Matrix4, Mesh, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type Texture } from 'three';
import type { View } from '../actor';
import { openTo } from '../machines/parts';
import { surface } from '../robots/materials';
import { clamp, follow, mix, Spring, wander } from '../robots/motion';
import type { Direction } from '../score';
import { ball, blend, Eye, fur, limb, makeLook, melt, press, type Skin, type V3 } from './fur';
import { Hologram } from './hologram';
import { between, Blink, Living, ramp, Whim } from './living';

const CREAM: V3 = [0.74, 0.5, 0.28], LIGHT: V3 = [0.92, 0.82, 0.68], COCOA: V3 = [0.095, 0.04, 0.022], ROSE: V3 = [0.58, 0.25, 0.2], SCARF: V3 = [0.012, 0.36, 0.3];
const UPPER = 0.135, FORE = 0.13, THIGH = 0.135, SHIN = 0.135, ANKLE = 0.045, STAND = 0.29, WIDE = 0.088, TAIL = 11;
const HIP: V3 = [0.082, -0.035, 0.005], SHOULDER: V3 = [0.122, 0.235, 0.005], NECK: V3 = [0, 0.315, 0.012];

interface Leg { side: number; planted: Vector3; from: Vector3; to: Vector3; step: number; time: number; thigh: Group; shin: Group; foot: Group }

export class AyamActor extends Living {
  private hips = new Group();
  private head = new Group();
  private ears: Group[] = [];
  private eyeballs: Eye[] = [];
  private tail: Group[] = [];
  private legs: Leg[] = [];
  private arms: { side: number; upper: Group; fore: Group; hand: Vector3 }[] = [];
  private scarfEnd = new Group();
  private tool = new Group();
  private device = new Group();
  private hologram = new Hologram();
  /** Parts without fur. They come in once the light has become a body. */
  private solid: Mesh[] = [];

  private at = { x: 0, z: 0, yaw: 0 };
  private goal = { x: 0, z: 0, yaw: 0, pace: 0.7 };
  private velocity = new Vector3();
  private turning = 0;
  private stride = 0;

  private turn = new Spring(0, 6.5, 0.6);
  private nod = new Spring(0, 6, 0.6);
  private tilt = new Spring(0, 4.6, 0.48);
  private twist = new Spring(0, 2.8, 0.8);
  private lean = new Spring(0, 3, 0.5);
  private pitch = new Spring(0, 4.5, 0.65);
  private tall = new Spring(STAND, 8, 0.5);
  private low = new Spring(0, 3.6, 0.85);
  private sit = new Spring(0, 3, 0.9);
  private earOut = [new Spring(0, 15, 0.26), new Spring(0, 14, 0.24)];
  private earFold = [new Spring(0, 11, 0.32), new Spring(0, 12, 0.3)];
  private links = Array.from({ length: TAIL }, (_, i) => ({ x: new Spring(0, 7 - i * 0.25, 0.45), y: new Spring(0, 6.4 - i * 0.25, 0.42) }));
  private reach = [-1, 1].map((side) => [new Spring(side * 0.2, 6, 0.6), new Spring(0.05, 6, 0.55), new Spring(0.08, 6, 0.6)] as const);
  private cloth = [new Spring(0, 6, 0.25), new Spring(0, 5.5, 0.25)];
  private spinner = new Spring(0, 9, 0.5);
  private lift = new Spring(0, 10, 1);

  private pupils = { x: 0, y: 0 };
  private blink = new Blink();
  private whims = { earL: new Whim(1.6, 6.5), earR: new Whim(2.2, 7.5), tilt: new Whim(6, 13), shift: new Whim(4, 9), tail: new Whim(3, 8), twirl: new Whim(13, 28, between(6, 11)), plate: new Whim(8, 18), scratch: new Whim(16, 34) };
  private flick = [-9, -9];
  private tilted = { by: 0, until: 0 };
  private weight = 0;
  private sweep = { from: -9, power: 0 };
  private spin = { from: -9, turns: 1 };
  private plate = -9;
  private scratch = -9;
  private hop = -9;
  private perk = 0;
  private breath = 0;
  private landed = true;
  private sideways = 1;

  protected override get focus() { return 0.83; }

  constructor(env: Texture, small: boolean) {
    const look = makeLook();
    super('ayam', look, 1.3, 0.86, small ? 240 : 460);
    const shells = small ? 13 : 24, b = this.body3;
    b.add(this.hips);

    /* Body */
    const torso = melt(0.11, ball(0, 0, 0, 0.158, 0.15, 0.142), ball(0, 0.15, 0, 0.122, 0.14, 0.112), ball(0, 0.27, 0, 0.082, 0.08, 0.078));
    this.hips.add(fur(look, shells, torso, (x, y, _z, _nx, _ny, nz) => {
      const front = ramp(0.1, 0.75, nz) * ramp(0.135, 0.06, Math.abs(x) + Math.max(0, y - 0.12) * 0.25);
      return { color: blend(blend(CREAM, COCOA, ramp(0.25, -0.9, nz) * 0.35), LIGHT, front), length: mix(0.034, 0.044, front), comb: [x * 1.5, -1, 0.1] };
    }, { from: [0, 0.09, 0], detail: 13 }));

    /* Scarf: felt, with folds, and one loose end that swings. */
    const felt: Skin = (_x, y) => ({ color: blend(SCARF, [0.02, 0.62, 0.52], 0.5 + 0.5 * Math.sin(y * 130)), length: 0.0075, comb: [0, -0.5, 0] });
    const ringForm = ball(0, 0, 0, 0.132, 0.05, 0.126), scarf = fur(look, shells, (x, y, z) => { const a = Math.atan2(z, x); return ringForm(x, y + Math.sin(a * 2 + 0.7) * 0.008, z) + Math.sin(y * 130 + a * 3) * 0.0028; }, felt, { detail: 12, short: true, strand: 0.55 });
    scarf.position.set(0, 0.292, 0.008);
    scarf.rotation.x = 0.16;
    this.scarfEnd.add(fur(look, shells, melt(0.03, ball(0, -0.07, 0, 0.034, 0.085, 0.013), ball(0, -0.14, 0, 0.042, 0.035, 0.012)), (_x, y) => ({ color: y < -0.145 || (y < -0.118 && y > -0.13) ? [0.75, 0.95, 0.9] : SCARF, length: y < -0.15 ? 0.022 : 0.007, comb: [0, -1, 0] }), { from: [0, -0.09, 0], detail: 8, short: true, strand: 0.55 }));
    this.scarfEnd.position.set(0.062, 0.285, 0.108);
    this.hips.add(scarf, this.scarfEnd);

    /* Head */
    this.head.position.set(...NECK);
    this.hips.add(this.head);
    const E: V3 = [0.094, 0.162, 0.148], R = 0.062;
    const skull = press(0.035, melt(0.075, ball(0, 0.17, 0, 0.215, 0.182, 0.178), ball(0.112, 0.102, 0.052, 0.1, 0.082, 0.098), ball(-0.112, 0.102, 0.052, 0.1, 0.082, 0.098), ball(0, 0.094, 0.152, 0.07, 0.052, 0.068)), ball(E[0], E[1], E[2] + 0.04, 0.062, 0.06, 0.06), ball(-E[0], E[1], E[2] + 0.04, 0.062, 0.06, 0.06));
    this.head.add(fur(look, shells, skull, (x, y, z, nx) => {
      const s = Math.abs(x), eye = Math.hypot(s - E[0], y - E[1], (z - E[2] - 0.02) * 0.8), muzzle = Math.hypot(x * 0.9, y - 0.09, (z - 0.2) * 0.7), mask = Math.hypot(s - 0.15 - (y - 0.17) * 0.35, (y - 0.195) * 0.7, (z - 0.11) * 0.8), stripe = ramp(0.03, 0.008, s) * ramp(0.2, 0.26, y) * ramp(-0.14, 0.02, z), cheek = ramp(0.14, 0.2, s) * ramp(0.15, 0.1, y);
      let color = blend(CREAM, COCOA, ramp(0, -0.15, z) * 0.3);
      color = blend(color, LIGHT, Math.max(ramp(0.15, 0.085, muzzle), ramp(0.1, 0.045, Math.hypot(s - 0.075, y - 0.235, (z - 0.14) * 0.6)), cheek * 0.75));
      color = blend(color, COCOA, Math.max(ramp(0.075, 0.035, mask) * 0.92, stripe * 0.75, ramp(0.072, 0.06, eye) * 0.85));
      const length = mix(0.034, 0.011, Math.max(ramp(0.13, 0.085, eye), ramp(0.14, 0.09, muzzle)));
      return { color, length: mix(length, 0.06, cheek * ramp(0.15, 0.03, z)) + ramp(0.3, 0.35, y) * 0.014, comb: [nx * 0.8 + x * 2, (y - 0.13) * 2.2 - 0.25, -0.75] };
    }, { from: [0, 0.15, 0.02], detail: 19 }));
    for (const side of [-1, 1]) {
      const eye = new Eye(look, shells, R, { iris: [0.03, 0.6, 0.5], ring: [0.004, 0.08, 0.08], white: [0.2, 0.17, 0.14], wide: 1.0, pupil: 0.58 }, blend(CREAM, COCOA, 0.45));
      eye.root.position.set(side * E[0], E[1], E[2] - 0.006);
      eye.root.rotation.y = side * 0.24;
      this.eyeballs.push(eye);
      this.head.add(eye.root);
    }
    const skin = surface(look, env, { color: new Color(0.05, 0.016, 0.014), roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2 }, { grain: 0 }), nose = new Mesh(openTo(new SphereGeometry(0.02, 20, 14)), skin);
    nose.scale.set(1.15, 0.78, 0.8);
    nose.position.set(0, 0.112, 0.223);
    const smile = (side: number) => new Mesh(openTo(new TubeGeometry(new CatmullRomCurve3([[0, 0.094, 0.2245], [0.004, 0.083, 0.2245], [0.02, 0.0725, 0.221], [0.038, 0.076, 0.21], [0.047, 0.084, 0.2]].map(([x, y, z]) => new Vector3(side * x!, y, z))), 20, 0.0026, 6)), skin);
    const face = [nose, smile(1), smile(-1)];
    this.head.add(...face);

    /* Ears: thin shells, dark outside and rosy inside. */
    for (const side of [-1, 1]) {
      const ear = new Group();
      ear.add(fur(look, shells, press(0.02, ball(0, 0.15, 0, 0.098, 0.172, 0.04), ball(0, 0.155, 0.052, 0.08, 0.15, 0.046)), (x, y, z, _nx, _ny, nz) => {
        const inner = ramp(0.1, 0.5, nz) * ramp(1, 0.72, Math.hypot(x / 0.098, (y - 0.15) / 0.172));
        return { color: blend(blend(CREAM, COCOA, ramp(0.06, 0.2, y + (nz < 0 ? 0.05 : 0))), blend(ROSE, LIGHT, ramp(0.1, 0.02, y) * 0.7), inner), length: mix(0.02, 0.01, inner) + ramp(0.1, 0.03, y) * 0.02 + (z > 0 && y < 0.1 ? 0.02 : 0), comb: [x * 4, 0.9, -0.1] };
      }, { from: [0, 0.15, -0.016], detail: 12 }));
      ear.position.set(side * 0.128, 0.29, -0.012);
      this.ears.push(ear);
      this.head.add(ear);
    }

    /* Limbs */
    const sleeve = (length: number, ra: number, rb: number, from: number, to: number) => fur(look, shells, limb([0, 0, 0], [0, -length, 0], ra, rb), (_x, y) => ({ color: blend(CREAM, COCOA, mix(from, to, clamp(-y / length))), length: 0.026, comb: [0, -1, 0] }), { from: [0, -length / 2, 0], detail: 7 });
    for (const side of [-1, 1]) {
      const upper = new Group(), fore = new Group();
      upper.add(sleeve(UPPER, 0.05, 0.042, 0, 0.15));
      fore.add(sleeve(FORE, 0.041, 0.036, 0.15, 1));
      const paw = fur(look, shells, melt(0.022, ball(0, -0.022, 0, 0.04, 0.042, 0.034), ball(-0.023, -0.058, 0.008, 0.0165, 0.024, 0.0175), ball(0, -0.064, 0.008, 0.0165, 0.025, 0.0175), ball(0.023, -0.058, 0.008, 0.0165, 0.024, 0.0175), ball(side * -0.034, -0.024, 0.022, 0.016, 0.022, 0.016)), () => ({ color: COCOA, length: 0.0085, comb: [0, -0.8, 0] }), { from: [0, -0.028, 0], detail: 10, short: true, strand: 0.8 });
      paw.position.y = -FORE;
      fore.add(paw);
      this.hips.add(upper, fore);
      this.arms.push({ side, upper, fore, hand: new Vector3() });

      const thigh = new Group(), shin = new Group(), foot = new Group();
      thigh.add(sleeve(THIGH, 0.078, 0.058, 0, 0.1));
      shin.add(sleeve(SHIN, 0.054, 0.042, 0.15, 1));
      foot.add(fur(look, shells, melt(0.025, ball(0, 0.006, 0.022, 0.049, 0.04, 0.078), ball(-0.026, -0.008, 0.088, 0.02, 0.024, 0.026), ball(0, -0.007, 0.096, 0.02, 0.025, 0.027), ball(0.026, -0.008, 0.088, 0.02, 0.024, 0.026)), () => ({ color: COCOA, length: 0.0125, comb: [0, -0.3, 0.8] }), { from: [0, 0.004, 0.034], detail: 10, short: true, strand: 0.9 }));
      b.add(thigh, shin, foot);
      this.legs.push({ side, planted: new Vector3(), from: new Vector3(), to: new Vector3(), step: -1, time: 0.3, thigh, shin, foot });
    }

    /* Tail: bushy, ringed, light at the tip. */
    let parent: Group = this.hips;
    for (let i = 0; i < TAIL; i++) {
      const g = new Group(), k = i / (TAIL - 1), r = 0.03 + 0.034 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.12)), dark = i % 3 === 2 && i < TAIL - 1;
      g.add(fur(look, shells, ball(0, 0, -0.035, r, r, 0.058), () => ({ color: i === TAIL - 1 ? LIGHT : dark ? COCOA : blend(CREAM, LIGHT, k * 0.4), length: 0.036 + 0.026 * Math.sin(Math.PI * k), comb: [0, 0, -1] }), { from: [0, 0, -0.035], detail: 6 }));
      g.position.set(0, i ? 0 : 0.015, i ? -0.066 : -0.118);
      parent.add(g);
      this.tail.push(g);
      parent = g;
    }

    /* What he carries */
    const steel = surface(look, env, { color: new Color(0.62, 0.64, 0.64), roughness: 0.24, metalness: 1 }), dark = surface(look, env, { color: new Color(0.03, 0.035, 0.036), roughness: 0.4, metalness: 0.7 }), glow = surface(look, env, { color: new Color(0, 0, 0), roughness: 1 }, { glow: 'glow = vec3(0.0252, 0.7231, 0.5972) * 2.2;' });
    const s = new Shape();
    s.moveTo(-0.0125, -0.13).lineTo(0.0125, -0.13).lineTo(0.0155, 0.05).quadraticCurveTo(0.05, 0.062, 0.052, 0.102).lineTo(0.036, 0.14).lineTo(0.018, 0.128).lineTo(0.021, 0.094).lineTo(-0.019, 0.088).lineTo(-0.03, 0.13).lineTo(-0.048, 0.122).quadraticCurveTo(-0.052, 0.068, -0.0155, 0.05).closePath();
    const blade = new Mesh(openTo(new ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.0035, bevelThickness: 0.0035, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.006)), steel);
    const eyelet = new Mesh(openTo(new TorusGeometry(0.015, 0.0065, 10, 24)), steel), disc = new Mesh(openTo(new CylinderGeometry(0.062, 0.07, 0.02, 36)), dark), lamp = new Mesh(openTo(new TorusGeometry(0.048, 0.0032, 8, 40).rotateX(Math.PI / 2)), glow);
    eyelet.position.y = -0.142;
    lamp.position.y = 0.0105;
    this.tool.add(blade, eyelet);
    this.device.add(disc, lamp);
    this.hips.add(this.tool, this.device);
    b.add(this.hologram.root);
    this.solid.push(...face, blade, eyelet, disc, lamp);
    b.traverse((o) => { o.frustumCulled = false; });
  }

  protected arrive(how: string, view: View) {
    const ask = this.ask, quick = view.quick && how !== 'wait', side = quick ? 0 : how === 'walk-left' ? -1 : how === 'walk-right' ? 1 : 0;
    // He forms out of the light a few steps away and walks to his place, or drops in softly where he stands.
    this.place((ask.x ?? 0) + side * 0.75, (ask.z ?? 0) - (side ? 0.12 : 0), side ? -side * 1.2 : this.facing(ask));
    this.landed = quick || side !== 0;
    this.lift.set(this.landed ? 0 : 0.08);
    this.sideways = this.spot.x > 0 ? 1 : -1;
    this.low.set(ask.crouch ?? 0);
    this.sit.set(ask.sit ?? 0);
    this.whims.twirl.wait(this.time, 7);
  }
  private facing(ask: Direction) { return clamp((ask.yaw ?? 0) * 0.62, -46, 46) * (Math.PI / 180); }
  private place(x: number, z: number, yaw: number) {
    Object.assign(this.at, { x, z, yaw });
    Object.assign(this.goal, { x, z, yaw });
    this.velocity.set(0, 0, 0);
    this.turning = 0;
    for (const leg of this.legs) { this.home(leg, leg.planted); leg.step = -1; }
  }
  /** Where a foot would like to stand, on the floor. */
  private home(leg: Leg, out: Vector3) {
    const c = Math.cos(this.at.yaw), s = Math.sin(this.at.yaw), x = leg.side * WIDE, z = this.sit.value * 0.21;
    return out.set(this.at.x + x * c + z * s, 0, this.at.z - x * s + z * c);
  }

  act(cue: string) {
    const t = this.time;
    if (cue === 'hop') { this.hop = t; this.perk = 1; }
    if (cue === 'perk') { this.perk = 1; this.flick[0] = this.flick[1] = t; }
    if (cue === 'blink') this.blink.now(t);
    if (cue === 'twirl') this.twirl(t);
  }
  private twirl(t: number) { if (t - this.spin.from > 2.5) this.spin = { from: t, turns: Math.random() < 0.25 ? 2 : 1 }; }
  eyes(out: Vector3) { const s = this.scale; return out.set(this.spot.x + (this.at.x + Math.sin(this.at.yaw) * 0.12) * s, this.floor + (this.tall.value + 0.53) * s, 0); }

  /** One step after the other: the foot that is furthest behind goes next, and only when the other one stands. */
  private walk(dt: number) {
    const { at, goal } = this, dx = goal.x - at.x, dz = goal.z - at.z, far = Math.hypot(dx, dz), heading = far > 0.1 ? Math.atan2(dx, dz) : goal.yaw;
    const off = Math.atan2(Math.sin(heading - at.yaw), Math.cos(heading - at.yaw));
    this.turning += (clamp(off * 3, -2.6, 2.6) - this.turning) * follow(7, dt);
    at.yaw += this.turning * dt;
    const pace = far > 0.015 ? Math.min(goal.pace, far * 2.6) * Math.max(0, Math.cos(off)) ** 2 : 0, want = v1.set(Math.sin(at.yaw) * pace, 0, Math.cos(at.yaw) * pace);
    if (far < 0.1) want.set(dx * 2, 0, dz * 2);
    this.velocity.lerp(want, follow(5, dt));
    at.x += this.velocity.x * dt;
    at.z += this.velocity.z * dt;
    const speed = this.velocity.length(), [a, b] = this.legs as [Leg, Leg];
    for (const leg of this.legs) if (leg.step >= 0) { leg.step += dt / leg.time; if (leg.step >= 1) { leg.planted.copy(leg.to); leg.step = -1; } }
    if (a.step < 0 && b.step < 0) {
      const sa = this.home(a, v2).distanceTo(a.planted), sb = this.home(b, v2).distanceTo(b.planted), leg = sa > sb ? a : b;
      if (Math.max(sa, sb) > (speed > 0.08 ? 0.075 : 0.035)) {
        leg.step = 0;
        leg.time = clamp(0.3 - speed * 0.12, 0.17, 0.32);
        leg.from.copy(leg.planted);
        this.home(leg, leg.to).addScaledVector(this.velocity, leg.time + 0.16);
      }
    }
    return speed;
  }

  perform(ask: Direction, view: View) {
    const { dt } = view, w = this.whims, p = this.phase;
    this.begin(view, ask);
    const t = this.time, alive = !this.arriving;
    this.perk = Math.max(0, this.perk - dt * 0.55);
    if (this.here > 0.3) Object.assign(this.goal, { x: ask.x ?? 0, z: ask.z ?? 0, yaw: this.facing(ask), pace: (ask.pace ?? 0.85) * 0.8 });
    const speed = this.here > 0.3 ? this.walk(dt) : 0, moving = clamp(speed * 2.4), calm = 1 - moving;

    /* Landing and hopping: he dips before he jumps, and his knees give when he lands. */
    if (alive && !this.landed) { this.lift.to(0, dt); if (this.lift.value < 0.006) { this.landed = true; this.lift.set(0); this.tall.speed -= 0.75; this.sweep = { from: t, power: 1.2 }; } }
    const h = t - this.hop, dip = h < 0.2 ? ramp(0, 0.2, h) : 0, air = h > 0.2 && h < 0.6 ? (h - 0.2) / 0.4 : 0, jump = air ? 4 * air * (1 - air) * 0.14 : 0;
    if (h >= 0.6 && h - dt < 0.6) { this.tall.speed -= 0.9; this.sweep = { from: t, power: 1.1 }; }

    if (alive) {
      if (w.earL.due(t)) this.flick[0] = t;
      if (w.earR.due(t)) this.flick[1] = t;
      if (w.tilt.due(t)) this.tilted = { by: between(0.16, 0.34) * (Math.random() < 0.5 ? -1 : 1), until: t + between(1.3, 3) };
      if (w.shift.due(t)) this.weight = between(-1, 1);
      if (w.tail.due(t)) this.sweep = { from: t, power: between(0.6, 1.3) * (Math.random() < 0.5 ? -1 : 1) };
      if (calm > 0.9 && w.twirl.due(t) && this.low.value < 0.3) this.twirl(t);
      if (calm > 0.9 && w.plate.due(t)) this.plate = t;
      if (calm > 0.9 && w.scratch.due(t) && this.low.value < 0.2 && t - this.spin.from > 3) this.scratch = t;
    }
    const low = this.low.to(ask.crouch ?? 0, dt), sit = this.sit.to(moving > 0.3 ? 0 : (ask.sit ?? 0), dt);

    /* Eyes first, then the head, then the shoulders. */
    const own = t - this.plate < 2.1 && !(ask.look && ask.look !== 'cursor') && moving < 0.2, see = this.attend(ask, view), face = this.at.yaw;
    const gx = own ? 0.75 : see.x - face * 0.75, gy = own ? -0.75 : see.y + sit * 0.15;
    this.pupils.x += (clamp(gx, -1, 1) - this.pupils.x) * follow(18, dt);
    this.pupils.y += (gy - this.pupils.y) * follow(18, dt);
    const turn = this.turn.to(clamp(gx * 0.72 + this.turning * 0.12, -0.95, 0.95), dt), nod = this.nod.to(clamp(-gy * 0.42 - low * 0.3 - (h < 0.6 ? 0.15 : 0), -0.5, 0.5), dt);
    const tilt = this.tilt.to((t < this.tilted.until && calm > 0.8 ? this.tilted.by : 0) - (ask.tilt ?? 0) * 0.022 - gx * 0.08 + this.perk * 0.12 + wander(t * 0.31 + p, 2) * 0.03, dt);
    const twist = this.twist.to(turn * 0.28, dt);

    /* Hips: his weight moves from one foot to the other, and every step pushes him up a little. */
    let swing = 0, rise = 0;
    for (const leg of this.legs) if (leg.step >= 0) { const k = Math.sin(Math.PI * leg.step); swing += k * -leg.side; rise += k; }
    this.stride += (swing - this.stride) * follow(12, dt);
    this.breath += dt * (1.5 + wander(t * 0.21 + p, 4) * 0.5 + this.perk + moving * 1.5);
    const b01 = Math.sin(this.breath) * 0.5 + 0.5, breath = b01 * b01 * (3 - 2 * b01);
    const lean = this.lean.to(this.weight * 0.6 * calm + wander(t * 0.37 + p, 5) * 0.25 + this.stride * 0.9, dt);
    const high = this.tall.to(mix(STAND - low * 0.135 - dip * 0.1, 0.125, sit) + rise * 0.012 - Math.abs(lean) * 0.006 + breath * 0.0035, dt), pitch = this.pitch.to(low * 0.62 - sit * 0.1 + moving * 0.1 + (own ? 0.05 : 0) + dip * 0.2, dt);
    this.hips.position.set(lean * 0.024, high, -low * 0.06 - sit * 0.04);
    this.hips.rotation.set(pitch + breath * 0.012, twist - this.stride * moving * 0.18, lean * -0.045 + this.stride * 0.05);
    this.hips.scale.set(1 + breath * 0.008, 1, 1 + breath * 0.014);
    this.head.rotation.set(nod - pitch * 0.78, turn - twist, tilt + lean * 0.03, 'YXZ');
    this.head.position.set(NECK[0], NECK[1] - Math.abs(nod) * 0.008 + breath * 0.004, NECK[2] + low * 0.02);

    /* Eyes and lids */
    const shut = this.blink.at(t), glad = this.perk > 0.6 ? ramp(0.6, 0.85, this.perk) : 0;
    this.eyeballs.forEach((eye, i) => {
      const side = i ? 1 : -1;
      eye.set(clamp(this.pupils.x * 0.62 - turn * 0.45, -0.46, 0.46) - side * 0.16, clamp(this.pupils.y * 0.45 + nod * 0.4, -0.34, 0.36), Math.max(shut, glad * 0.2, own ? 0.08 : 0, low * 0.06), glad * 0.95 + 0.04, side * (low * 0.1 - 0.1));
      eye.open.value = 1 - glad * 0.4;
    });

    /* Ears answer sounds we cannot hear, each on its own, and swing when the head moves. */
    const alert = clamp((ask.ears ?? 0.5) + this.perk * 0.6 - speed * 0.5);
    this.ears.forEach((ear, i) => {
      const side = i ? 1 : -1, since = t - this.flick[i]!, kick = since < 0.08 ? 1 : since > 0.17 && since < 0.23 ? 0.6 : 0;
      const out = this.earOut[i]!.to(0.5 - alert * 0.26 + low * 0.25 + kick * 0.4 - side * this.tilt.speed * 0.05 + side * this.turn.speed * 0.05 + wander(t * 0.4 + p, i * 5) * 0.06 + moving * 0.12, dt);
      const fold = this.earFold[i]!.to(-0.12 + alert * 0.2 - low * 0.35 - moving * 0.22 - this.nod.speed * 0.06 + kick * 0.25, dt);
      ear.rotation.set(fold, side * (0.32 - alert * 0.14 + kick * 0.5), -side * out);
    });

    /* Tail: whatever the root does travels down to the tip, later and wider. */
    const s = t - this.sweep.from, push = s < 1 ? Math.sin(s * Math.PI) * this.sweep.power * (1 - s * 0.45) : 0;
    let sx = 0.1 + low * 0.12 - sit * 0.2 + wander(t * 0.5 + p, 3) * 0.03 + this.tall.speed * 0.12, sy = this.sideways * (0.2 + sit * 0.12) + push * 0.16 + wander(t * 0.62 + p, 4) * 0.07 - this.turning * 0.08 - this.stride * 0.05;
    this.links.forEach((link, i) => {
      const k = i / (TAIL - 1);
      sx = link.x.to(sx, dt);
      sy = link.y.to(sy, dt);
      const curl = i === 0 ? -0.1 + sit * 0.25 : mix(0.12, 0.34, ramp(0.1, 0.65, k)) - ramp(0.75, 1, k) * 0.62;
      this.tail[i]!.rotation.set(curl * (1 - sit * 0.75) + sx * (0.5 + k), sy * (i < 5 ? 1 : 0.55 - k * 0.5) + push * k * 0.05, 0);
    });

    /* Arms: two joints worked out from where the hands want to be. */
    const step0 = this.stride * moving, sc = t - this.scratch, itch = sc < 1.6 ? Math.sin(ramp(0, 1.6, sc) * Math.PI) : 0, show = own ? 1 : sit * 0.8;
    const aims: V3[] = [
      [mix(-0.215, -0.17, moving) + low * 0.05 + itch * 0.03, mix(0.175, 0.03, moving) - low * 0.16 + breath * 0.006 + itch * 0.26 + this.perk * 0.05, mix(0.15, 0.1, moving) + step0 * 0.16 + low * 0.1 + wander(t * 0.5 + p, 9) * 0.01 - itch * 0.06],
      [mix(0.3, 0.2, moving) - show * 0.02, mix(0.115, 0.06, moving) + show * 0.055 - low * 0.04 + breath * 0.006 + wander(t * 0.43 + p, 6) * 0.008, mix(0.12, 0.15, moving) - step0 * 0.05 + show * 0.03 + low * 0.04],
    ];
    this.arms.forEach((arm, i) => {
      const r = this.reach[i]!, target = v1.set(r[0].to(aims[i]![0], dt), r[1].to(aims[i]![1], dt) + (i ? 0 : Math.sin(t * 24) * 0.012 * itch), r[2].to(aims[i]![2], dt));
      this.bones(v2.set(arm.side * SHOULDER[0], SHOULDER[1] + breath * 0.004, SHOULDER[2]), target, UPPER, FORE, v3.set(arm.side * 0.75, -0.55, -0.5), arm.upper, arm.fore);
      arm.hand.copy(target);
    });
    // The twirl: back a little, around, and a small swing until it rests.
    const q = t - this.spin.from, long = 0.5 + 0.38 * this.spin.turns, wind = q < 0.22 ? ramp(0, 0.22, q) * 0.4 : 0, way = q < 0.22 ? 0 : ramp(0.22, 0.22 + long, q);
    if (q >= 0.22 + long && q - dt < 0.22 + long) this.spinner.speed = -4.5;
    const there = ramp(0.6, 0.95, this.here), rest = mix(0.42, -2.5, Math.max(moving * 0.5, low * 0.4));
    this.tool.position.copy(this.arms[0]!.hand).add(v1.set(-0.004, -0.004, 0.034));
    this.tool.rotation.set(-0.12, 0.1, rest + this.spinner.to(wind - this.reach[0]![0].speed * 0.5, dt) - (way < 1 ? way * Math.PI * 2 * this.spin.turns : 0), 'ZYX');
    this.tool.scale.setScalar(Math.max(0.001, there));
    this.device.position.copy(this.arms[1]!.hand).add(v1.set(0.002, 0.044, 0.022));
    this.device.rotation.set(-pitch + show * 0.12, 0, -this.hips.rotation.z);
    this.device.scale.setScalar(Math.max(0.001, there));
    for (const m of this.solid) m.visible = there > 0.01;
    this.scarfEnd.rotation.set(this.cloth[0]!.to(-0.1 - pitch + this.tall.speed * 0.35 - moving * 0.35, dt), 0, this.cloth[1]!.to(0.1 - this.stride * 0.15 - this.turning * 0.12 + wander(t * 0.7 + p, 1) * 0.05, dt));

    /* Where he stands on the page */
    const k = this.scale, up = this.lift.value + jump + (ask.y ?? 0), body = this.body3;
    body.scale.setScalar(k);
    body.position.set(this.spot.x + this.at.x * k, this.floor + up * k, this.at.z * k);
    body.rotation.set(0, face, 0);
    this.hips.updateMatrix();
    for (const leg of this.legs) this.stand(leg, up, sit);
    body.updateMatrixWorld(true);
    this.look.uPull.value.set(-this.velocity.x * 0.03 - this.lean.speed * 0.006, -this.tall.speed * 0.018, 0);
    this.look.uFluff.value = 1 + this.perk * 0.12;

    this.hologram.root.position.copy(v1.setFromMatrixPosition(this.device.matrixWorld).sub(body.position).divideScalar(k).applyAxisAngle(UP, -face));
    this.hologram.root.rotation.y = -face;
    this.hologram.update(0.012, t, dt, ramp(0.75, 1, this.here), own || sit > 0.5 ? 1 : 0, this.look, k);

    this.shadow.position.set(body.position.x, this.floor, body.position.z);
    this.shadow.rotation.set(-Math.PI / 2, 0, 0);
    this.shadow.scale.set(k * 0.42, k * 0.3, 1);
    this.shadow.material.uniforms.uPower!.value = 0.7 * this.here * clamp(1 - up * 3) * this.grounding(view);
    this.end();
  }

  /** Places two bones between a joint and a goal. `pole` is where the middle joint points. */
  private bones(from: Vector3, to: Vector3, a: number, b: number, pole: Vector3, first: Group, second: Group) {
    const way = v4.subVectors(to, from), long = clamp(way.length(), 0.02, a + b - 0.002);
    way.normalize();
    const bend = (a * a + long * long - b * b) / (2 * a * long), out = Math.sqrt(Math.max(0, 1 - bend * bend)) * a;
    v5.copy(pole).addScaledVector(way, -pole.dot(way)).normalize();
    const joint = v6.copy(from).addScaledVector(way, bend * a).addScaledVector(v5, out), end = v7.copy(from).addScaledVector(way, long);
    this.aim(first, from, joint);
    this.aim(second, joint, end);
    to.copy(end);
  }
  /** Turns a limb so that it hangs from one point to another, its front toward the front of the body. */
  private aim(g: Group, from: Vector3, to: Vector3) {
    y3.subVectors(from, to).normalize();
    z3.set(0, 0, 1).addScaledVector(y3, -y3.z);
    if (z3.lengthSq() < 0.02) z3.set(0, 1, 0).addScaledVector(y3, -y3.y);
    z3.normalize();
    g.position.copy(from);
    g.quaternion.setFromRotationMatrix(m4.makeBasis(x3.crossVectors(y3, z3), y3, z3));
  }
  private stand(leg: Leg, up: number, sit: number) {
    const c = Math.cos(this.at.yaw), s = Math.sin(this.at.yaw), k = leg.step, spot = v1.copy(leg.planted);
    if (k >= 0) { spot.lerpVectors(leg.from, leg.to, ramp(0, 1, k)); spot.y = Math.sin(Math.PI * k ** 0.85) * (0.035 + this.velocity.length() * 0.05); }
    const x = spot.x - this.at.x, z = spot.z - this.at.z;
    // In the air the feet hang down a little.
    const ankle = v8.set(x * c - z * s, spot.y + ANKLE - clamp(up * 0.35, 0, 0.03), x * s + z * c), hip = v9.set(leg.side * HIP[0], HIP[1], HIP[2]).applyMatrix4(this.hips.matrix);
    this.bones(hip, ankle, THIGH, SHIN, v3.set(leg.side * (0.22 + this.low.value * 0.5 + sit * 0.35), 0.1 + sit * 0.6, 1), leg.thigh, leg.shin);
    leg.foot.position.copy(ankle);
    leg.foot.rotation.set(sit * -0.75 + (k >= 0 ? Math.sin(Math.PI * k) * 0.5 : 0) + clamp(up * 3, 0, 0.5), leg.side * 0.2, 0);
  }
}
const UP = new Vector3(0, 1, 0), m4 = new Matrix4();
const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3(), v5 = new Vector3(), v6 = new Vector3(), v7 = new Vector3(), v8 = new Vector3(), v9 = new Vector3(), x3 = new Vector3(), y3 = new Vector3(), z3 = new Vector3();
