/** The machine above Ayam's device: a turning wireframe of a gear motor, and the beam it stands in. It belongs to the device only. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Sphere } from 'three';
import type { Surroundings } from '../robots/materials';
import { follow } from '../robots/motion';

/** Places along the shaft and the radius there. */
const PROFILE: [number, number][] = [[-0.98, 0.07], [-0.66, 0.07], [-0.66, 0.36], [-0.52, 0.36], [-0.52, 0.2], [-0.34, 0.26], [-0.34, 0.4], [0.02, 0.4], [0.02, 0.45], [0.24, 0.45], [0.46, 0.45], [0.68, 0.45], [0.68, 0.5], [0.86, 0.46], [0.97, 0.22]];

function wires() {
  const out: number[] = [], line = (...p: number[]) => out.push(...p), N = 22;
  for (const [x, r] of PROFILE) for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832; line(x, Math.cos(a) * r, Math.sin(a) * r, x, Math.cos(b) * r, Math.sin(b) * r); }
  for (let i = 0; i < N; i += 2) for (let k = 0; k < PROFILE.length - 1; k++) { const a = (i / N) * 6.2832, [x, r] = PROFILE[k]!, [u, s] = PROFILE[k + 1]!; line(x, Math.cos(a) * r, Math.sin(a) * r, u, Math.cos(a) * s, Math.sin(a) * s); }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    for (const y of [y0, y1]) line(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0);
    for (const x of [x0, x1]) for (const z of [z0, z1]) line(x, y0, z, x, y1, z);
  };
  box(0.2, 0.56, 0.44, 0.66, -0.2, 0.2);
  box(-0.3, -0.02, -0.68, -0.36, -0.42, 0.42);
  box(0.4, 0.66, -0.68, -0.42, -0.42, 0.42);
  // Each wire is a thin ribbon that faces the visitor. Plain lines flash when they point straight at the eye.
  const g = new BufferGeometry(), count = out.length / 6, at = new Float32Array(count * 12), to = new Float32Array(count * 12), side = new Float32Array(count * 4), index: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = out.slice(i * 6, i * 6 + 3), b = out.slice(i * 6 + 3, i * 6 + 6);
    at.set([...a, ...a, ...b, ...b], i * 12);
    to.set([...b, ...b, ...a, ...a], i * 12);
    side.set([1, -1, -1, 1], i * 4);
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  }
  g.setAttribute('position', new BufferAttribute(at, 3));
  g.setAttribute('aTo', new BufferAttribute(to, 3));
  g.setAttribute('aSide', new BufferAttribute(side, 1));
  g.setIndex(index);
  g.boundingSphere = new Sphere();
  return g;
}

export class Hologram {
  readonly root = new Group();
  private light = { uOn: { value: 0 }, uTime: { value: 0 }, uMirror: { value: 0 }, uShow: { value: 1 }, uThick: { value: 1 } };
  private model: Mesh;
  private beam: Mesh;
  private angle = 0.6;
  private rate = 0.55;
  private bright = 1;

  constructor() {
    const make = (blending: typeof AdditiveBlending | typeof NormalBlending, vertexShader: string, fragmentShader: string) => new ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false, blending, uniforms: this.light, vertexShader, fragmentShader });
    this.model = new Mesh(wires(), make(NormalBlending,
      `attribute vec3 aTo; attribute float aSide; uniform float uThick; varying float vNear, vLow;
       void main() {
         vLow = position.y;
         vec4 v = modelViewMatrix * vec4(position, 1.0), o = modelViewMatrix * vec4(aTo, 1.0), m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         vNear = (v.z - m.z) / length(modelViewMatrix[0].xyz);
         // One unit is one pixel of the page, so the width can be given in pixels.
         vec2 d = o.xy - v.xy; float l = length(d);
         v.xy += (l > 0.01 ? vec2(-d.y, d.x) / l : vec2(0.0)) * aSide * uThick * 0.5;
         gl_Position = projectionMatrix * v;
       }`,
      `varying float vNear, vLow; uniform float uOn, uTime, uMirror, uShow;
       void main() {
         // A slow band of light climbs through it. Lines at the back are fainter.
         float band = exp(-pow((vLow - (fract(uTime * 0.13) * 2.4 - 1.2)) / 0.1, 2.0)), rise = smoothstep(-0.1, 0.1, uOn * 1.6 - 0.75 - vLow * 0.6);
         float a = min(1.0, (0.34 + 0.45 * smoothstep(-0.6, 0.7, vNear) + band * 0.3) * uShow) * rise * (1.0 - uMirror * 0.75);
         gl_FragColor = vec4(mix(vec3(0.0252, 0.7231, 0.5972), vec3(0.5, 1.0, 0.92), band * 0.5) * 1.02 * a, a);
       }`));
    this.beam = new Mesh(new PlaneGeometry(1, 1), make(AdditiveBlending,
      'varying vec2 vP; void main() { vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      `varying vec2 vP; uniform float uOn, uTime, uMirror, uShow;
       void main() {
         float wide = mix(0.17, 0.5, vP.y), x = abs(vP.x - 0.5) / wide, a = smoothstep(1.0, 0.35, x) * pow(clamp(1.0 - vP.y, 0.0, 1.0), 1.6) * (0.9 + 0.1 * sin(uTime * 2.3 + sin(uTime * 0.7) * 2.0));
         a += exp(-pow(vP.y / 0.07, 2.0)) * smoothstep(1.0, 0.0, x) * 0.5;
         a *= uOn * 0.42 * uShow * (1.0 - uMirror * 0.75);
         gl_FragColor = vec4(vec3(0.0252, 0.7231, 0.5972) * 1.1 * a, a);
       }`));
    for (const o of [this.beam, this.model]) { o.frustumCulled = false; o.renderOrder = 3; this.root.add(o); }
  }

  /** `y` is the top of the device in metres, `on` how far the light has come up. */
  update(y: number, time: number, dt: number, on: number, attention: number, around: Surroundings, unit: number) {
    this.light.uOn.value = on;
    this.light.uTime.value = time;
    this.light.uThick.value = Math.max(1.05, unit * 0.0028);
    this.light.uMirror = around.uMirror;
    for (const o of [this.beam, this.model]) (o.material as ShaderMaterial).uniforms.uMirror = around.uMirror;
    // It turns faster while he looks at it, never at quite the same pace.
    this.rate += (0.42 + 0.16 * Math.sin(time * 0.31) + attention * 1.1 - this.rate) * follow(1.4, dt);
    this.angle += this.rate * dt;
    this.bright += (1 + attention * 0.35 - this.bright) * follow(2, dt);
    this.light.uShow.value = this.bright;
    const size = 0.088;
    this.model.scale.setScalar(size);
    this.model.position.set(0, y + 0.135 + Math.sin(time * 0.9) * 0.004, 0.02);
    this.model.rotation.set(0.2, this.angle, 0.1);
    this.beam.scale.set(0.22, 0.15, 1);
    this.beam.position.set(0, y + 0.073, 0.01);
    this.root.visible = on > 0.001;
  }
}
