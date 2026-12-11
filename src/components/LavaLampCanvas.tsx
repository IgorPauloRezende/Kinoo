import {useEffect, useRef, useState} from 'react';

const BLOB_COUNT = 28;

const VERTEX_SHADER = `#version 300 es
precision highp float;

const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);

void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerActive;
uniform vec4 uBlobs[${BLOB_COUNT}];     // x, y, radius, stretch
uniform vec4 uBlobsMeta[${BLOB_COUNT}]; // dirX, dirY, heat, smoothK

out vec4 fragColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Organic fluid domain warp for liquid wax undulation
vec2 fluidWarp(vec2 p, float t) {
  float w1 = sin(p.y * 2.7 + t * 0.42) * cos(p.x * 2.1 - t * 0.31);
  float w2 = cos(p.x * 3.9 - t * 0.37) * sin(p.y * 3.4 + t * 0.29);
  float w3 = sin((p.x + p.y) * 5.2 + t * 0.55);
  return vec2(
    w1 * 0.016 + w2 * 0.008 + w3 * 0.003,
    w2 * 0.016 - w1 * 0.008 + cos((p.x - p.y) * 4.7 - t * 0.48) * 0.003
  );
}

// Analytical SDF + exact gradient of an anisotropic stretched metaball
void blobSDF(vec2 p, vec4 blob, vec4 meta, out float dist, out vec2 grad) {
  vec2 rel = p - blob.xy;
  vec2 dir = meta.xy;
  float lenDir = length(dir);
  vec2 fwd = lenDir > 0.0001 ? dir / lenDir : vec2(0.0, 1.0);
  vec2 side = vec2(-fwd.y, fwd.x);

  float stretch = blob.w; // >= 1.0 elongates along fwd
  float invStretch = 1.0 / stretch;

  // Project onto local velocity frame
  float u = dot(rel, fwd);
  float v = dot(rel, side);

  // Subtle teardrop asymmetry along movement direction
  float asym = 1.0 + clamp(u / max(blob.z * 2.2, 0.05), -0.22, 0.22) * (stretch - 1.0) * 0.85;
  vec2 scaled = vec2(u * invStretch, v * sqrt(stretch) * asym);

  float r = length(scaled);
  float safeR = max(r, 0.00001);
  dist = (r - blob.z) * 0.92;

  // Approximate local gradient in world space
  vec2 localGrad = scaled / safeR;
  grad = fwd * (localGrad.x * invStretch) + side * (localGrad.y * sqrt(stretch));
  float gLen = length(grad);
  grad = gLen > 0.00001 ? grad / gLen : vec2(0.0, 1.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
  // Scale so vertical range fits [-1.0, 1.0] nicely on 16:9 screens
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / (0.5 * uResolution.y);

  // Subtle interactive pointer ripple near cursor
  vec2 pointerDelta = p - uPointer;
  float pDist = length(pointerDelta);
  vec2 pointerWarp = vec2(0.0);
  if (uPointerActive > 0.01 && pDist < 0.65) {
    float falloff = smoothstep(0.65, 0.0, pDist);
    pointerWarp = normalize(pointerDelta + vec2(0.0001)) * falloff * falloff * 0.025 * uPointerActive;
  }

  vec2 q = p + fluidWarp(p, uTime) + pointerWarp;

  float d = 1e5;
  vec2 grad = vec2(0.0, 1.0);
  float weightedHeat = 0.0;
  float weightSum = 0.0001;

  for (int i = 0; i < ${BLOB_COUNT}; i++) {
    vec4 b = uBlobs[i];
    if (b.z <= 0.001) continue;

    vec4 m = uBlobsMeta[i];
    float di;
    vec2 gi;
    blobSDF(q, b, m, di, gi);

    // Local influence weight for thermal color blending
    float inf = exp(-max(di, 0.0) * 6.5) * (0.4 + b.z * 2.0);
    weightedHeat += m.z * inf;
    weightSum += inf;

    if (i == 0) {
      d = di;
      grad = gi;
    } else {
      float k = m.w;
      float h = max(k - abs(d - di), 0.0) / k;
      float w = 0.5 * h * h;
      if (d < di) {
        d = d - w * h * (k / 3.0);
        grad = mix(grad, gi, w);
      } else {
        d = di - w * h * (k / 3.0);
        grad = mix(gi, grad, w);
      }
    }
  }

  float gNorm = length(grad);
  vec2 n2 = gNorm > 0.0001 ? grad / gNorm : vec2(0.0, 1.0);
  float localHeat = weightedHeat / weightSum;

  // Pixel-accurate anti-aliasing width
  float aa = 2.2 / uResolution.y;

  // Inside/outside mask
  float inside = 1.0 - smoothstep(-aa, aa, d);

  // Depth inside the lava mass (0 at boundary, increasing toward core)
  float depth = max(-d, 0.0);

  // Sculptural 3D normal profile along the bevel rim
  float bevelWidth = 0.165;
  float tBevel = clamp(depth / bevelWidth, 0.0, 1.0);
  float domeZ = sqrt(max(0.0, 1.0 - pow(1.0 - tBevel, 2.15)));
  vec3 N = normalize(vec3(n2 * (1.0 - tBevel * 0.88), domeZ * 0.92 + 0.08));

  // Subsurface crimson rim absorption (Beer-Lambert optical thickness)
  float fresnel = pow(clamp(1.0 - N.z, 0.0, 1.0), 1.45);
  float rimDecay = exp(-depth * 17.5);
  float softGlowDecay = exp(-depth * 7.2);

  // Directional studio rim lights matching the dramatic sculptural highlights
  vec3 L1 = normalize(vec3(0.55, 0.72, 0.42));
  vec3 L2 = normalize(vec3(-0.68, 0.35, 0.55));
  vec3 L3 = normalize(vec3(0.15, -0.82, 0.45));

  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  float diff3 = max(dot(N, L3), 0.0);

  // Subtle internal thermal wave shimmering inside the glowing subsurface layer
  float internalWave = 0.5 + 0.5 * sin(q.x * 4.5 - q.y * 3.8 + uTime * 0.65 + localHeat * 3.0);

  // Combine rim intensity: vibrant glowing boundary fading into obsidian core
  float rimIntensity =
    rimDecay * (0.72 + 0.35 * fresnel) +
    softGlowDecay * (0.16 * diff1 + 0.12 * diff2 + 0.09 * diff3) +
    rimDecay * 0.14 * localHeat +
    rimDecay * 0.06 * internalWave;

  // Soft outer anti-aliased edge feather right at the very outermost 1.5px
  float edgeFeather = smoothstep(0.0, 0.0085, depth);
  rimIntensity *= mix(0.65, 1.0, edgeFeather);

  // Color ramp: deep obsidian core -> dark blood ruby -> Netflix crimson -> bright scarlet highlight
  vec3 cCore = vec3(0.008, 0.000, 0.000);
  vec3 cDeep = vec3(0.24, 0.003, 0.006);
  vec3 cCrimson = vec3(0.78, 0.018, 0.032);
  vec3 cScarlet = vec3(0.98, 0.075, 0.085);

  float r1 = smoothstep(0.02, 0.36, rimIntensity);
  float r2 = smoothstep(0.32, 0.78, rimIntensity);
  float r3 = smoothstep(0.75, 1.25, rimIntensity);

  vec3 innerColor = mix(cCore, cDeep, r1);
  innerColor = mix(innerColor, cCrimson, r2);
  innerColor = mix(innerColor, cScarlet, r3);

  // Subtle outer crimson bloom around the silhouette
  float outerDist = max(d, 0.0);
  float outerBloom = exp(-outerDist * 34.0) * 0.15 + exp(-outerDist * 11.0) * 0.025;
  vec3 outerColor = vec3(0.75, 0.015, 0.025) * outerBloom;

  // Subtle vignette very softly darkening extreme corners only slightly without killing edge blobs
  float radial = length(uv * vec2(0.55, 0.75));
  float vignette = 1.0 - smoothstep(0.85, 1.65, radial) * 0.15;

  vec3 finalColor = mix(outerColor, innerColor, inside) * vignette;

  // Triangular blue-ish pseudo-dither to eliminate 8-bit dark gradient banding
  float dither = (hash12(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5) / 255.0;
  finalColor = clamp(finalColor + dither, 0.0, 1.0);

  // Keep slight lift if aspect < 1 on portrait mobile so composition stays centered
  if (aspect < 0.75) {
    finalColor *= 0.96;
  }

  fragColor = vec4(finalColor, 1.0);
}
`;

interface LavaBlob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  radius: number;
  heat: number;
  phase: number;
  freq: number;
  smoothK: number;
  kind: 'anchor' | 'convection' | 'droplet';
  anchorX?: number;
  anchorY?: number;
  orbitRadius?: number;
  orbitSpeed?: number;
  stretch: number;
  dirX: number;
  dirY: number;
}

function createInitialBlobs(aspect: number): LavaBlob[] {
  const safeAspect = Math.max(aspect, 0.8);
  const blobs: LavaBlob[] = [];

  // 1. Anchor & Reservoir Lava Masses (inspired by the dramatic framing in the reference)
  const anchors: Array<{
    ax: number;
    ay: number;
    r: number;
    k: number;
    orbit: number;
    speed: number;
    phase: number;
    heat: number;
  }> = [
    // Top-left sweeping reservoir
    {ax: -0.96 * safeAspect, ay: 0.72, r: 0.56, k: 0.24, orbit: 0.12, speed: 0.22, phase: 0.2, heat: 0.55},
    {ax: -0.58 * safeAspect, ay: 0.98, r: 0.42, k: 0.24, orbit: 0.14, speed: 0.28, phase: 1.4, heat: 0.65},
    // Top-center-right descending pendulum hook
    {ax: 0.12 * safeAspect, ay: 0.92, r: 0.46, k: 0.26, orbit: 0.16, speed: 0.24, phase: 2.1, heat: 0.72},
    {ax: -0.06 * safeAspect, ay: 0.34, r: 0.34, k: 0.24, orbit: 0.22, speed: 0.31, phase: 3.3, heat: 0.68},
    // Top-right corner tongue
    {ax: 0.92 * safeAspect, ay: 0.94, r: 0.32, k: 0.20, orbit: 0.11, speed: 0.35, phase: 4.1, heat: 0.60},
    // Bottom-right surging lava crest
    {ax: 0.88 * safeAspect, ay: -0.45, r: 0.58, k: 0.25, orbit: 0.14, speed: 0.21, phase: 0.9, heat: 0.82},
    {ax: 0.52 * safeAspect, ay: -0.78, r: 0.44, k: 0.24, orbit: 0.18, speed: 0.27, phase: 2.7, heat: 0.76},
    // Bottom-center arch pool
    {ax: -0.08 * safeAspect, ay: -1.04, r: 0.34, k: 0.22, orbit: 0.18, speed: 0.29, phase: 5.0, heat: 0.90},
  ];

  anchors.forEach((a, idx) => {
    blobs.push({
      x: a.ax,
      y: a.ay,
      vx: 0,
      vy: 0,
      baseRadius: a.r,
      radius: a.r,
      heat: a.heat,
      phase: a.phase,
      freq: 0.32 + idx * 0.04,
      smoothK: a.k,
      kind: 'anchor',
      anchorX: a.ax,
      anchorY: a.ay,
      orbitRadius: a.orbit,
      orbitSpeed: a.speed,
      stretch: 1.06,
      dirX: 0,
      dirY: 1,
    });
  });

  // 2. Dynamic Convection Blobs (rising & sinking freely across the viewport)
  const convPresets = [
    {x: -0.18, y: 0.02, r: 0.19, heat: 0.82},
    {x: 0.22, y: 0.42, r: 0.16, heat: 0.38},
    {x: -0.52, y: -0.22, r: 0.15, heat: 0.76},
    {x: 0.38, y: -0.12, r: 0.14, heat: 0.64},
    {x: -0.24, y: -0.72, r: 0.17, heat: 0.92},
    {x: 0.06, y: -0.35, r: 0.12, heat: 0.78},
    {x: -0.78, y: -0.58, r: 0.18, heat: 0.85},
    {x: 0.65, y: 0.24, r: 0.15, heat: 0.28},
    {x: -0.34, y: 0.56, r: 0.13, heat: 0.32},
  ];

  convPresets.forEach((c, idx) => {
    const angle = idx * 1.37;
    blobs.push({
      x: c.x * safeAspect,
      y: c.y,
      vx: Math.cos(angle) * 0.04,
      vy: Math.sin(angle) * 0.06,
      baseRadius: c.r,
      radius: c.r,
      heat: c.heat,
      phase: idx * 0.95,
      freq: 0.45 + (idx % 4) * 0.11,
      smoothK: 0.21,
      kind: 'convection',
      stretch: 1.08,
      dirX: Math.cos(angle),
      dirY: Math.sin(angle),
    });
  });

  // 3. Satellite Micro-Droplets (orbiting, necking, and fusing like the reference bubbles)
  const dropletCount = BLOB_COUNT - blobs.length;
  const dropletStarts = [
    {x: -0.21, y: -0.52, r: 0.062},
    {x: 0.62, y: -0.18, r: 0.046},
    {x: 0.54, y: -0.04, r: 0.022},
    {x: 0.71, y: -0.28, r: 0.036},
    {x: -0.82, y: -0.82, r: 0.032},
    {x: -0.05, y: 0.62, r: 0.054},
    {x: 0.26, y: 0.08, r: 0.048},
    {x: -0.45, y: 0.22, r: 0.039},
    {x: 0.14, y: -0.68, r: 0.045},
    {x: 0.44, y: 0.66, r: 0.034},
    {x: -0.64, y: -0.08, r: 0.029},
  ];

  for (let i = 0; i < dropletCount; i++) {
    const d = dropletStarts[i % dropletStarts.length];
    const angle = i * 2.1;
    blobs.push({
      x: d.x * safeAspect,
      y: d.y,
      vx: Math.cos(angle) * 0.08,
      vy: Math.sin(angle) * 0.09,
      baseRadius: d.r,
      radius: d.r,
      heat: (i % 2 === 0 ? 0.78 : 0.34),
      phase: i * 1.43,
      freq: 0.7 + (i % 5) * 0.15,
      smoothK: 0.14,
      kind: 'droplet',
      stretch: 1.05,
      dirX: Math.cos(angle),
      dirY: Math.sin(angle),
    });
  }

  return blobs;
}

function stepPhysics(
  blobs: LavaBlob[],
  dt: number,
  elapsed: number,
  aspect: number,
  pointerX: number,
  pointerY: number,
  pointerActive: number,
) {
  const safeAspect = Math.max(aspect, 0.8);
  const clampedDt = Math.min(dt, 0.04);

  // First pass: update anchor reservoirs along rich Lissajous + curl orbits
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    if (b.kind === 'anchor' && b.anchorX !== undefined && b.anchorY !== undefined) {
      const sp = (b.orbitSpeed ?? 0.25) * elapsed + b.phase;
      const orb = b.orbitRadius ?? 0.14;
      const targetX =
        b.anchorX +
        Math.sin(sp) * orb * safeAspect * 0.85 +
        Math.cos(sp * 0.61 + b.phase) * orb * 0.45;
      const targetY =
        b.anchorY +
        Math.cos(sp * 0.83) * orb * 1.05 +
        Math.sin(sp * 0.47 - b.phase) * orb * 0.45;

      const prevX = b.x;
      const prevY = b.y;
      b.x += (targetX - b.x) * Math.min(1, clampedDt * 2.2);
      b.y += (targetY - b.y) * Math.min(1, clampedDt * 2.2);
      b.vx = (b.x - prevX) / Math.max(clampedDt, 0.001);
      b.vy = (b.y - prevY) / Math.max(clampedDt, 0.001);

      // Slow organic breathing volume
      b.radius =
        b.baseRadius *
        (1.0 + 0.09 * Math.sin(elapsed * b.freq + b.phase) + 0.04 * Math.cos(elapsed * 0.23 - b.phase));
      b.heat = 0.55 + 0.35 * Math.sin(elapsed * 0.28 + b.phase);
    }
  }

  // Second pass: thermal convection, curl turbulence, capillary attraction & soft core separation
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    if (b.kind === 'anchor') continue;

    // 1. Thermal heating near bottom & cooling near top
    if (b.y < -0.55) {
      b.heat = Math.min(1.0, b.heat + clampedDt * 0.36);
    } else if (b.y > 0.58) {
      b.heat = Math.max(0.0, b.heat - clampedDt * 0.32);
    } else {
      // Gentle thermal drift toward equilibrium oscillation
      b.heat += Math.sin(elapsed * 0.19 + b.phase) * clampedDt * 0.05;
      b.heat = Math.max(0.05, Math.min(0.95, b.heat));
    }

    // 2. Buoyancy force
    const buoyancy = (b.heat - 0.48) * (b.kind === 'droplet' ? 0.32 : 0.24);

    // 3. Multi-octave divergence-free curl flow for meandering organic trajectories
    const s1 = 1.65;
    const s2 = 3.1;
    const tFlow = elapsed * 0.34;
    const curlX =
      Math.cos(b.y * s1 + tFlow + b.phase * 0.2) * 0.16 +
      Math.sin((b.y - b.x) * s2 - tFlow * 1.3) * 0.075;
    const curlY =
      -Math.sin(b.x * s1 - tFlow * 0.9 + b.phase * 0.3) * 0.13 +
      Math.cos((b.x + b.y) * s2 + tFlow * 1.15) * 0.065;

    let ax = curlX;
    let ay = buoyancy + curlY;

    // 4. Pairwise capillary surface tension (attraction at medium range, soft core repulsion when overlapping)
    for (let j = 0; j < blobs.length; j++) {
      if (i === j) continue;
      const o = blobs[j];
      const dx = o.x - b.x;
      const dy = o.y - b.y;
      const distSq = dx * dx + dy * dy;
      const sumR = b.radius + o.radius;
      const maxRange = sumR * 2.25;

      if (distSq > 0.0001 && distSq < maxRange * maxRange) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;

        if (dist < sumR * 0.62) {
          // Soft internal pressure prevents collapse into a single point
          const push = (sumR * 0.62 - dist) / (sumR * 0.62);
          const strength = o.kind === 'anchor' ? 0.42 : 0.28;
          ax -= nx * push * strength;
          ay -= ny * push * strength;
        } else if (dist < sumR * 1.65) {
          // Capillary attraction pulls passing droplets into kissing liquid necks
          const pull = Math.sin(((dist - sumR * 0.62) / (sumR * 1.03)) * Math.PI);
          const attractStrength = b.kind === 'droplet' ? 0.14 : 0.075;
          ax += nx * pull * attractStrength;
          ay += ny * pull * attractStrength;
        }
      }
    }

    // 5. Interactive pointer gravitational swirl
    if (pointerActive > 0.02) {
      const pdx = pointerX - b.x;
      const pdy = pointerY - b.y;
      const pDistSq = pdx * pdx + pdy * pdy;
      if (pDistSq > 0.0004 && pDistSq < 0.85) {
        const pDist = Math.sqrt(pDistSq);
        const falloff = (1.0 - pDist / 0.92) * pointerActive;
        // Tangential swirl + gentle attraction
        const tx = -pdy / pDist;
        const ty = pdx / pDist;
        ax += (tx * 0.36 + (pdx / pDist) * 0.16) * falloff;
        ay += (ty * 0.36 + (pdy / pDist) * 0.16) * falloff;
      }
    }

    // 6. Gentle containment inside viewport so blobs never vanish forever
    const boundX = safeAspect * 1.02;
    const boundY = 1.04;
    if (b.x > boundX) ax -= (b.x - boundX) * 0.9;
    if (b.x < -boundX) ax -= (b.x + boundX) * 0.9;
    if (b.y > boundY) ay -= (b.y - boundY) * 0.95;
    if (b.y < -boundY) ay -= (b.y + boundY) * 0.95;

    // 7. Integrate with smooth viscous damping
    const drag = b.kind === 'droplet' ? 0.985 : 0.978;
    b.vx = (b.vx + ax * clampedDt) * drag;
    b.vy = (b.vy + ay * clampedDt) * drag;

    // Clamp max velocity for hypnotic viscous feel
    const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    const maxSpeed = b.kind === 'droplet' ? 0.42 : 0.28;
    if (speed > maxSpeed) {
      b.vx = (b.vx / speed) * maxSpeed;
      b.vy = (b.vy / speed) * maxSpeed;
    }

    b.x += b.vx * clampedDt;
    b.y += b.vy * clampedDt;

    // Breathing size modulation
    b.radius = b.baseRadius * (1.0 + 0.12 * Math.sin(elapsed * b.freq + b.phase));
  }

  // Third pass: smooth velocity-aligned viscoelastic stretch & orientation
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    const targetStretch = 1.0 + Math.min(speed * 1.35, 0.36);
    b.stretch += (targetStretch - b.stretch) * Math.min(1, clampedDt * 4.0);

    if (speed > 0.008) {
      const tx = b.vx / speed;
      const ty = b.vy / speed;
      b.dirX += (tx - b.dirX) * Math.min(1, clampedDt * 3.5);
      b.dirY += (ty - b.dirY) * Math.min(1, clampedDt * 3.5);
      const dLen = Math.sqrt(b.dirX * b.dirX + b.dirY * b.dirY);
      if (dLen > 0.0001) {
        b.dirX /= dLen;
        b.dirY /= dLen;
      }
    }
  }
}

export function LavaLampCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let rafId = 0;
    let isContextLost = false;

    const compileShader = (type: number, source: string): WebGLShader | null => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Shader compile error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const initGL = (): boolean => {
      const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vs || !fs) return false;

      const prog = gl.createProgram();
      if (!prog) return false;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('Program link error:', gl.getProgramInfoLog(prog));
        gl.deleteProgram(prog);
        return false;
      }

      program = prog;
      vao = gl.createVertexArray();
      return true;
    };

    if (!initGL()) {
      setWebglFailed(true);
      return;
    }

    const uResolutionLoc = () => (program ? gl.getUniformLocation(program, 'uResolution') : null);
    const uTimeLoc = () => (program ? gl.getUniformLocation(program, 'uTime') : null);
    const uPointerLoc = () => (program ? gl.getUniformLocation(program, 'uPointer') : null);
    const uPointerActiveLoc = () => (program ? gl.getUniformLocation(program, 'uPointerActive') : null);
    const uBlobsLoc = () => (program ? gl.getUniformLocation(program, 'uBlobs') : null);
    const uBlobsMetaLoc = () => (program ? gl.getUniformLocation(program, 'uBlobsMeta') : null);

    let locs = {
      res: uResolutionLoc(),
      time: uTimeLoc(),
      pointer: uPointerLoc(),
      pointerActive: uPointerActiveLoc(),
      blobs: uBlobsLoc(),
      meta: uBlobsMetaLoc(),
    };

    const refreshLocs = () => {
      locs = {
        res: uResolutionLoc(),
        time: uTimeLoc(),
        pointer: uPointerLoc(),
        pointerActive: uPointerActiveLoc(),
        blobs: uBlobsLoc(),
        meta: uBlobsMetaLoc(),
      };
    };

    const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
    let cachedRect: {left: number; top: number; width: number; height: number} | null = null;
    let resizeRafId = 0;

    const updateCachedRect = () => {
      const r = canvas.getBoundingClientRect();
      cachedRect = {left: r.left, top: r.top, width: r.width, height: r.height};
    };

    const resize = () => {
      const isMobile = coarsePointerQuery.matches || window.innerWidth < 768;
      // Preserve sharp desktop DPR up to 2; cap mobile DPR at 1.0 so 28-blob shader holds 60fps
      const dpr = isMobile
        ? Math.min(window.devicePixelRatio || 1, 1)
        : Math.min(window.devicePixelRatio || 1, 2);
      const clientW = canvas.clientWidth;
      const clientH = canvas.clientHeight;
      const width = Math.max(1, Math.floor(clientW * dpr));
      const height = Math.max(1, Math.floor(clientH * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      updateCachedRect();
    };

    const scheduleResize = () => {
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        resize();
      });
    };

    resize();
    const resizeObserver = new ResizeObserver(scheduleResize);
    resizeObserver.observe(canvas);

    const initialAspect = canvas.width / Math.max(canvas.height, 1);
    const blobs = createInitialBlobs(initialAspect);
    const blobData = new Float32Array(BLOB_COUNT * 4);
    const metaData = new Float32Array(BLOB_COUNT * 4);

    // Warm up simulation slightly so organic necks & droplets are already in motion on frame 1
    for (let w = 0; w < 18; w++) {
      stepPhysics(blobs, 0.03, w * 0.03, initialAspect, 0, 0, 0);
    }

    const pointer = {x: 0, y: 0, targetX: 0, targetY: 0, active: 0, targetActive: 0};

    const onScrollInvalidate = () => {
      cachedRect = null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (!cachedRect) updateCachedRect();
      const rect = cachedRect;
      if (!rect || rect.height <= 0) return;
      const px = (e.clientX - rect.left - 0.5 * rect.width) / (0.5 * rect.height);
      const py = -(e.clientY - rect.top - 0.5 * rect.height) / (0.5 * rect.height);
      pointer.targetX = px;
      pointer.targetY = py;
      pointer.targetActive = 1;
    };

    const onPointerLeave = () => {
      pointer.targetActive = 0;
    };

    window.addEventListener('pointermove', onPointerMove, {passive: true});
    window.addEventListener('pointerleave', onPointerLeave, {passive: true});
    window.addEventListener('scroll', onScrollInvalidate, {passive: true});

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lastTime = performance.now();
    let elapsed = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;

    const resumeRender = () => {
      if (!rafId && !isContextLost && program && isVisible && isTabVisible) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(render);
      }
    };

    const pauseRender = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      pauseRender();
    };

    const handleContextRestored = () => {
      isContextLost = false;
      if (initGL()) {
        refreshLocs();
        resize();
        resumeRender();
      }
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const render = (now: number) => {
      if (isContextLost || !program || !isVisible || !isTabVisible) {
        rafId = 0;
        return;
      }

      const rawDt = Math.max(0.001, (now - lastTime) * 0.001);
      lastTime = now;

      const motionScale = prefersReducedMotion.matches ? 0.08 : 1.0;
      const dt = rawDt * motionScale;
      elapsed += dt;

      const aspect = canvas.width / Math.max(canvas.height, 1);

      pointer.x += (pointer.targetX - pointer.x) * Math.min(1, rawDt * 6.0);
      pointer.y += (pointer.targetY - pointer.y) * Math.min(1, rawDt * 6.0);
      pointer.active += (pointer.targetActive - pointer.active) * Math.min(1, rawDt * 2.8);

      stepPhysics(blobs, dt, elapsed, aspect, pointer.x, pointer.y, pointer.active);

      for (let i = 0; i < BLOB_COUNT; i++) {
        const b = blobs[i];
        const idx = i * 4;
        blobData[idx] = b.x;
        blobData[idx + 1] = b.y;
        blobData[idx + 2] = b.radius;
        blobData[idx + 3] = b.stretch;

        metaData[idx] = b.dirX;
        metaData[idx + 1] = b.dirY;
        metaData[idx + 2] = b.heat;
        metaData[idx + 3] = b.smoothK;
      }

      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.uniform2f(locs.res, canvas.width, canvas.height);
      gl.uniform1f(locs.time, elapsed);
      gl.uniform2f(locs.pointer, pointer.x, pointer.y);
      gl.uniform1f(locs.pointerActive, pointer.active);
      gl.uniform4fv(locs.blobs, blobData);
      gl.uniform4fv(locs.meta, metaData);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      rafId = requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        resumeRender();
      } else {
        pauseRender();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nextVisible = entry.isIntersecting;
        if (nextVisible && !isVisible) {
          isVisible = true;
          resumeRender();
        } else if (!nextVisible && isVisible) {
          isVisible = false;
          pauseRender();
        }
      },
      {threshold: 0},
    );
    visibilityObserver.observe(canvas);

    resumeRender();

    return () => {
      pauseRender();
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScrollInvalidate);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      if (vao) gl.deleteVertexArray(vao);
      if (program) gl.deleteProgram(program);
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black"
        style={{
          backgroundImage:
            'radial-gradient(circle at 8% 12%, rgba(229,9,20,0.45) 0%, rgba(20,0,0,0.9) 28%, transparent 55%), radial-gradient(circle at 82% 80%, rgba(229,9,20,0.5) 0%, rgba(16,0,0,0.95) 30%, transparent 60%)',
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full block pointer-events-none select-none bg-black transform-gpu"
    />
  );
}
