// Lens blur (depth of field) with a bokeh-style disc gather, plus optional film grain.
// Part of the viral-reels "ricks" style (MIT).
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { Uniform } from "three";
const frag = (
  /* glsl */
  `
uniform float focus;
uniform float cInf;
uniform float nearScale;
uniform float maxCoC;
#define GOLDEN 2.39996323

float cocAt(float d, float s) {
  float c = cInf * s * (1.0 - focus / max(d, 1e-3));
  if (c < 0.0) c *= nearScale;
  return clamp(c, -maxCoC * s, maxCoC * s);
}
float distAt(vec2 uv) { return -getViewZ(readDepth(uv)); }

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (cInf < 0.25) { outputColor = inputColor; return; }
  float s = resolution.y / 1920.0;
  float d0 = -getViewZ(depth);
  float r0 = abs(cocAt(d0, s));
  float R = r0 * SPREAD;
  vec3 acc = inputColor.rgb; float wsum = 1.0;
  if (R > 0.5) {
    for (int i = 0; i < TAPS; i++) {
      float rr = sqrt((float(i) + 0.5) / float(TAPS)) * R;
      float a = float(i) * GOLDEN + ROT;
      vec2 suv = uv + vec2(cos(a), sin(a)) * rr * texelSize;
      float ds = distAt(suv);
      float rs = abs(cocAt(ds, s)) * SPREAD;
      if (ds > d0) rs = min(rs, R);
      float w = clamp(rs - rr + 0.5, 0.0, 1.0);
      acc += texture2D(inputBuffer, suv).rgb * w; wsum += w;
    }
  }
  vec3 col = acc / wsum;
#if NEAR_TAPS > 0
  float M = maxCoC * s;
  vec3 fg = vec3(0.0); float fw = 0.0, cov = 0.0;
  for (int i = 0; i < NEAR_TAPS; i++) {
    float rr = sqrt((float(i) + 0.5) / float(NEAR_TAPS)) * M;
    if (rr <= R) continue;
    float a = float(i) * GOLDEN + 1.0;
    vec2 suv = uv + vec2(cos(a), sin(a)) * rr * texelSize;
    float ds = distAt(suv);
    if (ds >= d0 * 0.97) continue;
    float rs = abs(cocAt(ds, s));
    float w = clamp(rs - rr + 0.5, 0.0, 1.0);
    fg += texture2D(inputBuffer, suv).rgb * w; fw += w;
    cov += w * (M * M) / max(rs * rs, 1.0);
  }
  if (fw > 0.0) col = mix(col, fg / fw, clamp(cov / float(NEAR_TAPS), 0.0, 1.0));
#endif
  outputColor = vec4(col, inputColor.a);
}`
);
const PRE = { taps: 16, spread: 0.287, nearTaps: 0, rot: 0.61 };
const MAIN = { taps: 64, spread: 0.958, nearTaps: 32, rot: 0 };
class LensBlurEffect extends Effect {
  constructor({ maxCoC = 24, nearScale = 1.2, stage = MAIN } = {}) {
    super("LensBlurEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      defines: /* @__PURE__ */ new Map([
        ["TAPS", String(stage.taps)],
        ["SPREAD", stage.spread.toFixed(4)],
        ["NEAR_TAPS", String(stage.nearTaps)],
        ["ROT", stage.rot.toFixed(4)]
      ]),
      uniforms: /* @__PURE__ */ new Map([
        ["focus", new Uniform(10)],
        ["cInf", new Uniform(0)],
        ["nearScale", new Uniform(nearScale)],
        ["maxCoC", new Uniform(maxCoC)]
      ])
    });
  }
  set focus(v) {
    this.uniforms.get("focus").value = v;
  }
  get focus() {
    return this.uniforms.get("focus").value;
  }
  set cInf(v) {
    this.uniforms.get("cInf").value = v;
  }
  get cInf() {
    return this.uniforms.get("cInf").value;
  }
}
class LensBlur {
  constructor({ maxCoC = 24, nearScale = 1.2 } = {}) {
    __publicField(this, "pre");
    __publicField(this, "main");
    this.pre = new LensBlurEffect({ maxCoC, nearScale, stage: PRE });
    this.main = new LensBlurEffect({ maxCoC, nearScale, stage: MAIN });
  }
  set focus(v) {
    this.pre.focus = v;
    this.main.focus = v;
  }
  set cInf(v) {
    this.pre.cInf = v;
    this.main.cInf = v;
  }
  dispose() {
    this.pre.dispose();
    this.main.dispose();
  }
}
const grainFrag = (
  /* glsl */
  `
uniform float seed;
uniform float amount;
uniform float cellPx;
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float h3(ivec2 c, uint k) { return float(pcg(uint(c.x) + pcg(uint(c.y) + pcg(k)))) * (1.0 / 4294967295.0) - 0.5; }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 p = uv * resolution / (cellPx * resolution.y / 1920.0);
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  uint k = uint(seed + 0.5) * 2654435761u + 1013904223u;
  float n = mix(mix(h3(i, k), h3(i + ivec2(1, 0), k), f.x), mix(h3(i + ivec2(0, 1), k), h3(i + ivec2(1, 1), k), f.x), f.y);
  vec3 g = pow(max(inputColor.rgb, 0.0), vec3(1.0 / 2.2));
  float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
  float w = 0.25 + 0.75 * clamp(4.0 * l * (1.0 - l), 0.0, 1.0);
  g = max(g + n * (amount / 0.2145) * w, 0.0);
  outputColor = vec4(pow(g, vec3(2.2)), inputColor.a);
}`
);
class GrainEffect extends Effect {
  constructor({ amount = 0.025, cellPx = 1.5 } = {}) {
    super("GrainEffect", grainFrag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: /* @__PURE__ */ new Map([["seed", new Uniform(0)], ["amount", new Uniform(amount)], ["cellPx", new Uniform(cellPx)]])
    });
  }
  set seed(v) {
    this.uniforms.get("seed").value = v;
  }
  set amount(v) {
    this.uniforms.get("amount").value = v;
  }
}
export {
  GrainEffect,
  LensBlur,
  LensBlurEffect
};
