import React, { useEffect, useRef } from 'react';
import type { BackgroundAnimationId } from '../../types';

interface WebGLBackgroundCanvasProps {
  animation: BackgroundAnimationId;
  isRunning: boolean;
  baseColor: string;
  progress?: number;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Shared GLSL utilities: HSV/HSL harmonic palette derivation, 2D Simplex noise, FBM, and smoothstep helpers
const GLSL_COMMON = `
  precision highp float;
  varying vec2 v_uv;

  uniform float u_time;
  uniform float u_progress;
  uniform vec2 u_resolution;
  uniform vec3 u_baseColor;
  uniform vec3 u_analog1;
  uniform vec3 u_analog2;
  uniform vec3 u_accent;
  uniform vec3 u_deep;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
      -0.577350269189626,
      0.024390243902439
    );
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      value += amp * snoise(p);
      p = rot * p * 1.9;
      amp *= 0.5;
    }
    return value;
  }

  vec2 aspectUV(vec2 uv) {
    vec2 p = uv - 0.5;
    p.x *= u_resolution.x / max(u_resolution.y, 1.0);
    return p;
  }

  // Subtle filmic grain to prevent gradient banding on 8-bit displays
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec3 applySoftVignetteAndDither(vec3 col, vec2 uv) {
    float dist = length(uv - 0.5);
    col *= mix(1.04, 0.72, smoothstep(0.25, 0.88, dist));
    float dither = (hash12(gl_FragCoord.xy) - 0.5) / 140.0;
    return clamp(col + dither, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADERS: Record<string, string> = {
  // 1. BREATHING GLOW: Ultra-slow meditative concentric light halos & warm ambient bloom
  breathing: `
    ${GLSL_COMMON}
    void main() {
      vec2 p = aspectUV(v_uv);
      float t = u_time * 0.18;

      // Calm ~11s breathing cadence
      float breath = 0.5 + 0.5 * sin(u_time * 0.55);
      float breath2 = 0.5 + 0.5 * sin(u_time * 0.55 - 1.1);

      // Gentle organic warp so halos feel like diffused light, never rigid circles
      vec2 warp = vec2(
        snoise(p * 1.1 + vec2(t, -t * 0.6)),
        snoise(p * 1.1 + vec2(-t * 0.7, t * 0.8) + 4.2)
      ) * 0.12;

      float d = length(p + warp);

      // Deep tranquil base
      vec3 col = mix(u_deep, u_baseColor, 0.62);

      // Wide outer atmospheric wash
      float outerHalo = exp(-d * d * mix(2.2, 1.35, breath));
      col = mix(col, u_analog1, outerHalo * 0.55);

      // Mid resonant breathing wave
      float ringRadius = mix(0.22, 0.42, breath2);
      float softRing = exp(-pow((d - ringRadius) * 4.2, 2.0));
      col += u_accent * softRing * 0.24;

      // Soft luminous center core behind timer
      float core = exp(-d * d * mix(5.5, 3.2, breath));
      col = mix(col, mix(u_analog2, vec3(1.0), 0.28), core * 0.48);

      // Corner soft color balance
      float corner = smoothstep(1.1, 0.0, length(p - vec2(0.45 * sin(t * 0.7), 0.3 * cos(t * 0.5))));
      col = mix(col, u_analog2, corner * 0.25);

      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,

  // 2. BLURRED BOKEH: Out-of-focus Gaussian luminous color orbs drifting organically
  orbs: `
    ${GLSL_COMMON}
    void main() {
      vec2 p = aspectUV(v_uv);
      float t = u_time * 0.12;

      vec3 col = mix(u_deep, u_baseColor, 0.58);

      // 7 ultra-soft Gaussian bokeh light fields with smooth Lissajous paths (no hard bounces)
      for (int i = 0; i < 7; i++) {
        float fi = float(i);
        float phase = fi * 1.6180339;
        vec2 center = vec2(
          sin(t * (0.45 + mod(fi, 3.0) * 0.14) + phase) * 0.58,
          cos(t * (0.38 + mod(fi + 1.0, 3.0) * 0.13) + phase * 1.3) * 0.42
        );

        float radius = 0.24 + mod(fi, 3.0) * 0.09 + 0.03 * sin(t * 0.9 + fi);
        float dist = length(p - center);
        // Ultra-soft Gaussian optical blur falloff
        float glow = exp(-(dist * dist) / (radius * radius));

        vec3 orbColor = u_analog1;
        if (i == 1 || i == 4) orbColor = u_analog2;
        else if (i == 2 || i == 5) orbColor = u_accent;
        else if (i == 6) orbColor = mix(u_baseColor, vec3(1.0), 0.35);

        col += orbColor * glow * 0.34;
      }

      // Soften highlights for dreamy atmospheric bloom
      col = col / (1.0 + col * 0.22);
      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,

  // 3. SILK AURORA: Domain-warped silky curtains flowing in slow harmonic waves
  aurora: `
    ${GLSL_COMMON}
    void main() {
      vec2 p = aspectUV(v_uv);
      float t = u_time * 0.09;

      // Double domain-warped FBM for silky fluid folds
      vec2 q = vec2(
        fbm(p * 1.3 + vec2(t * 0.8, t * 0.4)),
        fbm(p * 1.3 + vec2(-t * 0.5, t * 0.7) + vec2(5.2, 1.3))
      );

      vec2 r = vec2(
        fbm(p * 1.6 + 1.4 * q + vec2(1.7, 9.2) + t * 0.4),
        fbm(p * 1.6 + 1.4 * q + vec2(8.3, 2.8) - t * 0.35)
      );

      float f = fbm(p * 1.2 + 1.5 * r);
      float ribbon = smoothstep(-0.55, 0.75, f);
      float sheen = smoothstep(0.05, 0.85, length(q));

      vec3 col = mix(u_deep, u_baseColor, 0.55);
      col = mix(col, u_analog1, ribbon * 0.75);
      col = mix(col, u_analog2, smoothstep(0.2, 0.9, r.x * 0.5 + 0.5) * 0.55);
      col = mix(col, u_accent, sheen * 0.32);

      // Gentle vertical atmospheric mist veil
      float mist = smoothstep(0.0, 0.9, 1.0 - abs(v_uv.y - 0.5) * 1.4);
      col += mix(u_baseColor, vec3(1.0), 0.25) * mist * 0.08;

      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,

  // 4. LIQUID MESH: Apple / Stripe-style ultra-smooth living mesh gradient
  liquid: `
    ${GLSL_COMMON}
    void main() {
      vec2 p = aspectUV(v_uv);
      float t = u_time * 0.1;

      // Smooth flowing coordinate distortion
      vec2 uv = p;
      uv.x += 0.22 * sin(p.y * 1.8 + t * 1.2) + 0.14 * cos(p.x * 1.4 - t * 0.9);
      uv.y += 0.22 * cos(p.x * 1.7 - t * 1.1) + 0.14 * sin(p.y * 1.5 + t * 0.8);

      // 4 soft drifting mesh control points
      vec2 c1 = vec2(-0.45, 0.30) + 0.22 * vec2(sin(t * 0.9), cos(t * 0.7));
      vec2 c2 = vec2( 0.45, 0.25) + 0.22 * vec2(cos(t * 0.8), sin(t * 0.6));
      vec2 c3 = vec2(-0.35,-0.35) + 0.22 * vec2(cos(t * 0.7), -sin(t * 0.85));
      vec2 c4 = vec2( 0.40,-0.30) + 0.22 * vec2(-sin(t * 0.75), cos(t * 0.9));

      float w1 = exp(-dot(uv - c1, uv - c1) * 1.8);
      float w2 = exp(-dot(uv - c2, uv - c2) * 1.7);
      float w3 = exp(-dot(uv - c3, uv - c3) * 1.8);
      float w4 = exp(-dot(uv - c4, uv - c4) * 1.9);
      float wBase = 0.55;

      float total = wBase + w1 + w2 + w3 + w4;
      vec3 col = (
        u_baseColor * wBase +
        u_analog1 * w1 +
        u_accent * w2 +
        u_deep * w3 +
        u_analog2 * w4
      ) / total;

      // Subtle glossy highlight wave
      float gloss = smoothstep(0.35, 0.95, 0.5 + 0.5 * snoise(uv * 1.5 + t * 0.5));
      col += vec3(1.0) * gloss * 0.08;

      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,

  // 5. NEBULA MIST: Deep dreamy blurred nebula clouds with delicate slow-breathing starlight
  stars: `
    ${GLSL_COMMON}
    float starLayer(vec2 uv, float scale, float t) {
      vec2 gv = fract(uv * scale) - 0.5;
      vec2 id = floor(uv * scale);
      float n = hash12(id);
      if (n < 0.72) return 0.0;
      vec2 offset = (vec2(hash12(id + 13.7), hash12(id + 47.3)) - 0.5) * 0.65;
      float d = length(gv - offset);
      float twinkle = 0.45 + 0.55 * sin(t * (0.7 + n * 1.2) + n * 6.2831);
      // Softly blurred star halo (no harsh pixels)
      float core = exp(-d * d * 95.0);
      float halo = exp(-d * d * 18.0) * 0.35;
      return (core + halo) * twinkle * smoothstep(0.72, 1.0, n);
    }

    void main() {
      vec2 p = aspectUV(v_uv);
      float t = u_time * 0.07;

      // Soft multi-layered nebula clouds
      float n1 = fbm(p * 1.5 + vec2(t * 0.6, -t * 0.4));
      float n2 = fbm(p * 2.2 - vec2(t * 0.4, t * 0.5) + 3.7);

      vec3 col = mix(u_deep * 0.85, u_baseColor * 0.85, smoothstep(-0.6, 0.7, n1));
      col = mix(col, u_analog1, smoothstep(-0.1, 0.85, n2) * 0.55);
      col = mix(col, u_accent, smoothstep(0.25, 0.95, n1 * n2 * 2.2 + 0.35) * 0.35);

      // Two slow drifting soft-blurred star layers
      float s1 = starLayer(p + vec2(t * 0.06, t * 0.03), 7.5, u_time * 0.6);
      float s2 = starLayer(p - vec2(t * 0.04, -t * 0.05) + 11.3, 12.0, u_time * 0.5);

      col += mix(vec3(1.0), u_analog2, 0.25) * s1 * 0.75;
      col += mix(vec3(1.0), u_accent, 0.3) * s2 * 0.45;

      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,

  // 6. GENTLE FILL (horizon_fill): Soft rising liquid wave tracking exact interval progress
  horizon_fill: `
    ${GLSL_COMMON}
    void main() {
      vec2 p = v_uv;
      float t = u_time * 0.35;

      // Soft ambient backdrop above the rising horizon
      vec3 bg = mix(u_deep * 0.65, u_baseColor * 0.45, p.y);
      bg = mix(bg, u_analog2 * 0.55, smoothstep(0.3, 1.0, p.y) * 0.3);

      // Gentle undulating wave crest positioned at u_progress
      float wave = 0.018 * sin(p.x * 5.2 + t) + 0.012 * cos(p.x * 3.1 - t * 0.7);
      float fillLevel = clamp(u_progress, 0.0, 1.0) + wave;
      float mask = smoothstep(fillLevel + 0.045, fillLevel - 0.025, p.y);

      // Rich filled liquid gradient anchored on baseColor
      vec3 fillCol = mix(u_deep, u_baseColor, smoothstep(0.0, max(fillLevel, 0.05), p.y));
      fillCol = mix(fillCol, u_analog1, smoothstep(fillLevel - 0.25, fillLevel, p.y) * 0.5);

      // Soft glowing crest highlight
      float crest = exp(-pow((p.y - fillLevel) * 18.0, 2.0));
      vec3 col = mix(bg, fillCol, mask);
      col += mix(u_accent, vec3(1.0), 0.35) * crest * 0.32;

      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,

  // 7. METALLIC SHEEN: Slow diagonal specular light sweep across satin surface
  metallic_sheen: `
    ${GLSL_COMMON}
    void main() {
      vec2 p = aspectUV(v_uv);
      float t = u_time * 0.22;

      vec3 col = mix(u_deep, u_baseColor, smoothstep(-0.7, 0.7, p.x * 0.6 + p.y * 0.4));
      col = mix(col, u_analog1, smoothstep(-0.5, 0.8, p.y) * 0.38);

      // Subtle diagonal satin shimmer bands
      float diag = p.x * 0.75 + p.y * 0.65;
      float sweepPos = mod(t * 0.55, 2.6) - 1.3;
      float mainBand = exp(-pow((diag - sweepPos) * 4.2, 2.0));
      float sideBand = exp(-pow((diag - (sweepPos - 0.38)) * 7.0, 2.0));

      float grain = snoise(p * 3.0 + t * 0.2) * 0.06;
      col += mix(u_analog2, vec3(1.0), 0.45) * (mainBand * 0.36 + sideBand * 0.14);
      col += u_accent * max(0.0, mainBand * 0.18 + grain);

      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,

  // 8. TUNNEL: Calm forward drift through soft concentric depth rings
  tunnel: `
    ${GLSL_COMMON}
    void main() {
      vec2 p = aspectUV(v_uv);
      float t = u_time * 0.32;

      // Gentle camera sway
      p += vec2(sin(t * 0.45), cos(t * 0.35)) * 0.04;
      float r = max(length(p), 0.04);
      float a = atan(p.y, p.x);

      // Log-depth concentric rings drifting smoothly toward viewer
      float depth = 0.55 / r + t * 0.85;
      float rings = 0.5 + 0.5 * sin(depth * 5.0);
      float softRings = pow(rings, 2.2);

      // Soft spiral shading so depth feels silky, not harsh
      float spiral = 0.5 + 0.5 * sin(a * 4.0 + depth * 1.1 - t * 0.5);

      vec3 col = mix(u_deep, u_baseColor, smoothstep(0.0, 0.9, r * 1.2));
      col = mix(col, u_analog1, softRings * smoothstep(0.05, 0.65, r) * 0.62);
      col = mix(col, u_analog2, spiral * smoothstep(0.1, 0.8, r) * 0.35);

      // Warm central vanishing glow
      float glow = exp(-r * r * 14.0);
      col += mix(u_accent, vec3(1.0), 0.25) * glow * 0.4;

      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,

  // 9. TRIPPY: Vivid, smooth domain-warped psychedelic color swirls
  trippy: `
    ${GLSL_COMMON}
    void main() {
      vec2 p = aspectUV(v_uv);
      float t = u_time * 0.25;

      vec2 q = p;
      for (int i = 1; i <= 3; i++) {
        float fi = float(i);
        q.x += 0.28 / fi * sin(fi * q.y * 2.2 + t * 1.1 + fi);
        q.y += 0.28 / fi * cos(fi * q.x * 2.1 - t * 0.9 + fi * 1.4);
      }

      float swirl = 0.5 + 0.5 * sin(q.x * 2.8 + q.y * 2.4 + t * 0.7);
      float wave2 = 0.5 + 0.5 * cos(length(q) * 3.8 - t * 1.2);

      // Vivid cosine palette blended with active theme color anchor
      vec3 spectrum = 0.5 + 0.5 * cos(6.2831 * (swirl * 0.85 + vec3(0.0, 0.33, 0.67)) + t * 0.35);
      vec3 themeMix = mix(u_analog1, u_accent, wave2);
      vec3 col = mix(u_baseColor, mix(themeMix, spectrum, 0.52), 0.85);
      col = mix(u_deep, col, 0.78 + 0.22 * wave2);

      gl_FragColor = vec4(applySoftVignetteAndDither(col, v_uv), 1.0);
    }
  `,
};

// Parse #RRGGBB into [r, g, b] in 0..1
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.57, 0.14, 0.65];
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [0.57, 0.14, 0.65];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 1) + 1) % 1;
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [hue2rgb(hue + 1 / 3), hue2rgb(hue), hue2rgb(hue - 1 / 3)];
}

// Derive a cohesive, colorful harmonic palette anchored on the active interval color
function deriveHarmonicColors(baseHex: string) {
  const base = hexToRgb(baseHex);
  const [h, s, l] = rgbToHsl(base[0], base[1], base[2]);

  // Keep neutral grey breaks elegant and serene (subtle cool/warm mist instead of harsh neon)
  const isNeutral = s < 0.16;
  const satBoost = isNeutral ? 0.24 : Math.min(0.95, s * 1.12 + 0.08);

  const analog1 = hslToRgb(h + (isNeutral ? 0.06 : 0.085), satBoost, Math.min(0.68, Math.max(0.42, l + 0.08)));
  const analog2 = hslToRgb(h - (isNeutral ? 0.05 : 0.09), satBoost, Math.min(0.64, Math.max(0.38, l + 0.04)));
  const accent = hslToRgb(
    isNeutral ? 0.94 : h + 0.16,
    isNeutral ? 0.35 : Math.min(0.96, s * 1.15 + 0.12),
    Math.min(0.7, Math.max(0.48, l + 0.12))
  );
  const deep = hslToRgb(h - 0.03, Math.min(0.85, s * 0.95), Math.max(0.14, l * 0.45));

  return { base, analog1, analog2, accent, deep };
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('WebGL shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const WebGLBackgroundCanvas: React.FC<WebGLBackgroundCanvasProps> = ({
  animation,
  isRunning,
  baseColor,
  progress = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isRunningRef = useRef(isRunning);
  const progressRef = useRef(progress);
  const targetColorsRef = useRef(deriveHarmonicColors(baseColor));

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    targetColorsRef.current = deriveHarmonicColors(baseColor);
  }, [baseColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const shaderKey = FRAGMENT_SHADERS[animation] ? animation : 'aurora';
    const fragmentSource = FRAGMENT_SHADERS[shaderKey];
    if (!canvas || !fragmentSource) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });

    if (!gl) return;

    const vertShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertShader || !fragShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('WebGL program link error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Full-screen quad
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'u_time');
    const uProgress = gl.getUniformLocation(program, 'u_progress');
    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uBase = gl.getUniformLocation(program, 'u_baseColor');
    const uAnalog1 = gl.getUniformLocation(program, 'u_analog1');
    const uAnalog2 = gl.getUniformLocation(program, 'u_analog2');
    const uAccent = gl.getUniformLocation(program, 'u_accent');
    const uDeep = gl.getUniformLocation(program, 'u_deep');

    // Intentional soft DPR cap (1.25) keeps blurred shaders silky & battery-friendly
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const w = Math.max(1, Math.floor((canvas.clientWidth || window.innerWidth) * dpr));
      const h = Math.max(1, Math.floor((canvas.clientHeight || window.innerHeight) * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    // Smoothly interpolated current colors
    const cur = {
      base: [...targetColorsRef.current.base] as [number, number, number],
      analog1: [...targetColorsRef.current.analog1] as [number, number, number],
      analog2: [...targetColorsRef.current.analog2] as [number, number, number],
      accent: [...targetColorsRef.current.accent] as [number, number, number],
      deep: [...targetColorsRef.current.deep] as [number, number, number],
    };

    const lerpVec3 = (
      a: [number, number, number],
      b: [number, number, number],
      factor: number
    ) => {
      a[0] += (b[0] - a[0]) * factor;
      a[1] += (b[1] - a[1]) * factor;
      a[2] += (b[2] - a[2]) * factor;
    };

    let elapsed = 0;
    let curProgress = progressRef.current;
    let speedFactor = isRunningRef.current ? 1 : 0;
    let lastNow = performance.now();
    let rafId = 0;
    let contextLost = false;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(rafId);
    };

    const handleContextRestored = () => {
      contextLost = false;
      lastNow = performance.now();
      rafId = requestAnimationFrame(render);
    };

    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    const render = (now: number) => {
      if (contextLost) return;
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      // Gracefully ease motion speed to 0 when paused instead of snapping abruptly
      const targetSpeed = isRunningRef.current ? 1 : 0;
      speedFactor += (targetSpeed - speedFactor) * Math.min(1, dt * 3.5);
      elapsed += dt * speedFactor;
      curProgress += (progressRef.current - curProgress) * Math.min(1, dt * 4.0);

      // Smoothly melt palette colors when switching between Focus and Break
      const target = targetColorsRef.current;
      const colorFactor = Math.min(1, dt * 2.5);
      lerpVec3(cur.base, target.base, colorFactor);
      lerpVec3(cur.analog1, target.analog1, colorFactor);
      lerpVec3(cur.analog2, target.analog2, colorFactor);
      lerpVec3(cur.accent, target.accent, colorFactor);
      lerpVec3(cur.deep, target.deep, colorFactor);

      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uProgress, curProgress);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform3fv(uBase, cur.base);
      gl.uniform3fv(uAnalog1, cur.analog1);
      gl.uniform3fv(uAnalog2, cur.analog2);
      gl.uniform3fv(uAccent, cur.accent);
      gl.uniform3fv(uDeep, cur.deep);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      cancelAnimationFrame(rafId);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
    };
  }, [animation]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block"
      aria-hidden="true"
    />
  );
};
