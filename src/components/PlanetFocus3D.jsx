import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { PLANET_FOCUS_DATA } from './PlanetFocusData';
import { stepSpring } from '../lib/spring';

// ============================================================================
// SHARED HIGH-ANISOTROPY TEXTURE LOADER CACHE (ZERO RE-DOWNLOADS / ZERO FLICKER)
// ============================================================================
const textureLoader = new THREE.TextureLoader();
const textureCache = new Map();

function createDummyTexture(r = 128, g = 128, b = 255) {
  const data = new Uint8Array([r, g, b, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

const DUMMY_COLOR = createDummyTexture(0, 0, 0);
const DUMMY_NORMAL = createDummyTexture(128, 128, 255);

function loadCachedTexture(url, maxAniso, isRing = false, onReady) {
  if (!url) return null;
  const existing = textureCache.get(url);
  if (existing) {
    if (existing.loaded) onReady?.(existing.texture);
    else existing.callbacks.push(onReady);
    return existing.texture;
  }

  const entry = { loaded: false, texture: null, callbacks: onReady ? [onReady] : [] };
  const tex = textureLoader.load(url, (loadedTex) => {
    loadedTex.anisotropy = Math.min(16, maxAniso || 8);
    loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
    loadedTex.magFilter = THREE.LinearFilter;
    loadedTex.wrapS = isRing ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    loadedTex.wrapT = THREE.ClampToEdgeWrapping;
    loadedTex.generateMipmaps = true;
    loadedTex.needsUpdate = true;
    entry.loaded = true;
    for (let i = 0; i < entry.callbacks.length; i++) {
      entry.callbacks[i]?.(loadedTex);
    }
    entry.callbacks.length = 0;
  });
  entry.texture = tex;
  textureCache.set(url, entry);
  return tex;
}

// ============================================================================
// SHARED VERTEX SHADER WITH EXACT ANALYTIC SPHERICAL TANGENT BASIS (ZERO ARTIFACTS)
// ============================================================================
const FOCUS_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldTangent;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vObjPos = normalize(position);

  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;

  mat3 m3 = mat3(modelMatrix);
  vWorldNormal = normalize(m3 * normal);

  // Exact tangent along increasing longitude (u) on Three.js SphereGeometry
  vec2 horiz = vec2(position.z, -position.x);
  vec3 objT = length(horiz) > 0.0001
    ? normalize(vec3(horiz.x, 0.0, horiz.y))
    : vec3(1.0, 0.0, 0.0);
  vWorldTangent = normalize(m3 * objT);

  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

// ============================================================================
// MUSEUM-GRADE 4K/2K PHOTOREALISTIC PLANET SURFACE SHADER
// - Linear-space PBR lighting + ACES Filmic tone mapping + sRGB gamma encode
// - Earth: 4K NASA Blue Marble + 2K topographic normal map + 2K ocean specular
//   + real directional cloud shadows cast on oceans/land + Rayleigh twilight
//   + 4K Black Marble night city lights!
// - Rocky planets & Moon: 2K NASA surface map + analytic tangent-space Sobel
//   crater/canyon normal relief + subtle micro-sharpening!
// - Sun: 2K photosphere + animated convective shimmer + Eddington limb darkening!
// - Saturn: 2K bands + real-time curved shadow cast by Saturn's rings!
// ============================================================================
const FULL_VIEW_PLANET_FRAGMENT = /* glsl */ `
uniform int uPlanetType;     // -1=Sun, 0..7=Mercury..Neptune, 8=Moon
uniform float uTime;
uniform float uCloudDrift;
uniform vec3 uLightDir;
uniform vec3 uAtmoColor;
uniform float uAtmoStrength;
uniform float uRingInner;
uniform float uRingOuter;
uniform vec3 uPlanetCenter;
uniform vec3 uRingNormal;

uniform sampler2D uMap;
uniform sampler2D uNightMap;
uniform sampler2D uCloudMap;
uniform sampler2D uNormalMap;
uniform sampler2D uSpecMap;
uniform float uHasMap;
uniform float uHasNight;
uniform float uHasCloud;
uniform float uHasNormal;
uniform float uHasSpec;

varying vec2 vUv;
varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldTangent;
varying vec3 vViewDir;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float valueNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

vec3 srgbToLinear(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(2.2));
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 linearToSrgb(vec3 c) {
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}

// Optical unsharp-mask sampling for razor-sharp coastlines, craters & cloud belts
vec3 sampleSharpAlbedo(sampler2D tex, vec2 uv, vec2 texel, float amount) {
  vec3 c  = srgbToLinear(texture2D(tex, uv).rgb);
  vec3 c1 = srgbToLinear(texture2D(tex, uv + vec2(texel.x, 0.0)).rgb);
  vec3 c2 = srgbToLinear(texture2D(tex, uv - vec2(texel.x, 0.0)).rgb);
  vec3 c3 = srgbToLinear(texture2D(tex, uv + vec2(0.0, texel.y)).rgb);
  vec3 c4 = srgbToLinear(texture2D(tex, uv - vec2(0.0, texel.y)).rgb);
  vec3 blur = (c1 + c2 + c3 + c4) * 0.25;
  return max(c + (c - blur) * amount, vec3(0.0));
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 T = normalize(vWorldTangent - N * dot(vWorldTangent, N));
  vec3 B = normalize(cross(N, T));
  vec3 V = normalize(vViewDir);
  vec3 L = normalize(uLightDir);

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float rawDot = dot(N, L);

  // ==========================================================================
  // THE SUN: 2K Solar Photosphere + Live Boiling Convection + Limb Darkening
  // ==========================================================================
  if (uPlanetType < 0) {
    vec2 sunUv = vUv;
    float t = uTime * 0.035;
    // Gentle convective advection shimmer across the photosphere
    float n1 = valueNoise(vObjPos * 14.0 + vec3(t * 2.2, -t * 1.4, t * 1.8));
    float n2 = valueNoise(vObjPos * 32.0 - vec3(t * 3.1, t * 2.1, -t * 1.6));
    vec2 warp = vec2(n1 - 0.5, n2 - 0.5) * 0.0045;

    vec3 baseCol = uHasMap > 0.5
      ? sampleSharpAlbedo(uMap, sunUv + warp, vec2(1.0 / 2048.0, 1.0 / 1024.0), 0.45)
      : vec3(1.0, 0.55, 0.08);

    // Subtle shimmering granulation highlight
    float granBoost = 0.90 + 0.24 * (n1 * 0.6 + n2 * 0.4);
    vec3 col = baseCol * granBoost * 1.65;

    // Astrophysical Eddington limb darkening + incandescent golden rim
    float limb = pow(ndv, 0.46);
    float rim = pow(1.0 - ndv, 3.6);
    col = col * (0.42 + 0.72 * limb) + vec3(1.4, 0.52, 0.08) * rim * 0.85;

    gl_FragColor = vec4(linearToSrgb(acesToneMap(col)), 1.0);
    return;
  }

  // ==========================================================================
  // PLANETS & MOONS: REAL 4K/2K MAPS + TANGENT-SPACE RELIEF + PBR LIGHTING
  // ==========================================================================
  vec2 texel = uPlanetType == 2
    ? vec2(1.0 / 4096.0, 1.0 / 2048.0)
    : vec2(1.0 / 2048.0, 1.0 / 1024.0);

  float sharpAmt = (uPlanetType == 2) ? 0.32
                 : (uPlanetType == 0 || uPlanetType == 3 || uPlanetType == 8) ? 0.42
                 : (uPlanetType == 4 || uPlanetType == 7) ? 0.30
                 : 0.16;

  vec3 albedo = uHasMap > 0.5
    ? sampleSharpAlbedo(uMap, vUv, texel, sharpAmt)
    : vec3(0.28, 0.36, 0.48);

  vec3 Nsurf = N;
  float specMask = 0.0;
  float specPower = 48.0;
  float specStrength = 0.0;
  float cloudShadow = 1.0;
  vec3 nightEmissive = vec3(0.0);
  vec3 twilightGlow = vec3(0.0);
  float ringShadow = 1.0;

  if (uPlanetType == 2) {
    // EARTH: Real 2K ocean specular + 2K topographic normal map + 4K cloud shadow + 4K night lights!
    float oceanMask = uHasSpec > 0.5
      ? smoothstep(0.18, 0.62, texture2D(uSpecMap, vUv).r)
      : 0.0;

    // 1. Tangent-space topographic mountain relief from 2K normal map (attenuated on ocean)
    if (uHasNormal > 0.5) {
      vec3 mapN = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
      float landRelief = (1.0 - oceanMask * 0.95) * 2.85;
      Nsurf = normalize(N + T * (mapN.x * landRelief) + B * (mapN.y * landRelief));
    }

    // 2. Subtle ocean wave micro-normal & realistic dual-lobe solar glint
    if (oceanMask > 0.02) {
      float w1 = valueNoise(vObjPos * 220.0 + vec3(uTime * 0.08, 0.0, 0.0));
      float w2 = valueNoise(vObjPos * 420.0 - vec3(0.0, uTime * 0.06, 0.0));
      vec2 wavePerturb = (vec2(w1, w2) - 0.5) * 0.045 * oceanMask;
      Nsurf = normalize(Nsurf + T * wavePerturb.x + B * wavePerturb.y);
      specMask = oceanMask;
      specPower = 84.0;
      specStrength = 0.92;
    }

    // 3. Real cloud shadows cast onto Earth's oceans & continents along solar vector!
    if (uHasCloud > 0.5) {
      vec2 sunProjUv = vec2(dot(L, T), dot(L, B)) * (0.0028 / max(rawDot, 0.34));
      vec2 shadowUv = vec2(fract(vUv.x - uCloudDrift + sunProjUv.x), clamp(vUv.y + sunProjUv.y, 0.001, 0.999));
      float cShadowSample = smoothstep(0.16, 0.85, texture2D(uCloudMap, shadowUv).r);
      cloudShadow = 1.0 - cShadowSample * 0.58 * smoothstep(0.0, 0.35, rawDot);
    }

    // 4. Subtle Rayleigh twilight amber-rose scatter right along the dawn/dusk terminator
    float termBand = exp(-pow((rawDot - 0.01) / 0.085, 2.0));
    twilightGlow = vec3(1.0, 0.36, 0.14) * termBand * (0.028 + 0.055 * pow(1.0 - ndv, 2.5));

    // 5. 4K NASA Black Marble night city lights glowing across dark continents
    if (uHasNight > 0.5) {
      float nightMask = smoothstep(0.12, -0.22, rawDot);
      vec3 cityRaw = srgbToLinear(texture2D(uNightMap, vUv).rgb);
      float localCloud = uHasCloud > 0.5
        ? smoothstep(0.22, 0.88, texture2D(uCloudMap, vec2(fract(vUv.x - uCloudDrift), vUv.y)).r)
        : 0.0;
      // Warm golden urban glow, naturally dimmed slightly under heavy cloud banks
      nightEmissive = cityRaw * vec3(1.35, 1.05, 0.72) * nightMask * (1.0 - localCloud * 0.55) * 1.45;
    }
  } else if (uPlanetType == 0 || uPlanetType == 3 || uPlanetType == 8) {
    // MERCURY, MARS, MOON: Analytic tangent-space Sobel normal relief from 2K NASA albedo
    if (uHasMap > 0.5) {
      vec2 stepUv = vec2(1.0 / 1600.0, 1.0 / 800.0);
      float hL = luma(texture2D(uMap, vUv - vec2(stepUv.x, 0.0)).rgb);
      float hR = luma(texture2D(uMap, vUv + vec2(stepUv.x, 0.0)).rgb);
      float hD = luma(texture2D(uMap, vUv - vec2(0.0, stepUv.y)).rgb);
      float hU = luma(texture2D(uMap, vUv + vec2(0.0, stepUv.y)).rgb);
      float bumpAmt = uPlanetType == 3 ? 2.2 : 2.8;
      Nsurf = normalize(N + T * ((hL - hR) * bumpAmt) + B * ((hD - hU) * bumpAmt));
    }
    specMask = 0.04;
    specPower = 18.0;
    specStrength = 0.08;
  } else if (uPlanetType == 4 || uPlanetType == 5 || uPlanetType == 1) {
    // JUPITER, SATURN, VENUS: Subtle cloud-top relief for crisp turbulent belt definition
    if (uHasMap > 0.5) {
      vec2 stepUv = vec2(1.0 / 1400.0, 1.0 / 700.0);
      float hL = luma(texture2D(uMap, vUv - vec2(stepUv.x, 0.0)).rgb);
      float hR = luma(texture2D(uMap, vUv + vec2(stepUv.x, 0.0)).rgb);
      float hD = luma(texture2D(uMap, vUv - vec2(0.0, stepUv.y)).rgb);
      float hU = luma(texture2D(uMap, vUv + vec2(0.0, stepUv.y)).rgb);
      Nsurf = normalize(N + T * ((hL - hR) * 0.65) + B * ((hD - hU) * 0.65));
    }
    specMask = 0.12;
    specPower = 24.0;
    specStrength = 0.14;

    // Saturn: Real-time shadow cast by the rings onto Saturn's golden cloud deck!
    if (uPlanetType == 5 && uRingOuter > 0.01) {
      vec3 rn = normalize(uRingNormal);
      float denom = dot(L, rn);
      if (abs(denom) > 0.001) {
        float tHit = dot(uPlanetCenter - vWorldPos, rn) / denom;
        if (tHit > 0.0) {
          vec3 hitPos = vWorldPos + L * tHit;
          float rDist = length(hitPos - uPlanetCenter);
          if (rDist > uRingInner && rDist < uRingOuter) {
            float rt = (rDist - uRingInner) / (uRingOuter - uRingInner);
            // Cassini gap lets sunlight cleanly slip through onto Saturn!
            float gap = smoothstep(0.56, 0.59, rt) * (1.0 - smoothstep(0.63, 0.66, rt));
            float density = smoothstep(0.0, 0.18, rt) * (1.0 - smoothstep(0.88, 1.0, rt)) * (1.0 - gap * 0.9);
            ringShadow = 1.0 - density * 0.68;
          }
        }
      }
    }
  } else {
    // URANUS & NEPTUNE: Crisp methane ice-giant shading
    specMask = 0.18;
    specPower = 30.0;
    specStrength = 0.18;
  }

  // Physically-motivated crisp solar illumination + very gentle starlight bounce so night side has real depth
  float diffN = dot(Nsurf, L);
  float keyDiff = max(diffN, 0.0);
  // Subtle wrap near terminator for atmospheric planets, razor-sharp shadows on airless worlds
  float atmoWrap = (uPlanetType == 0 || uPlanetType == 8) ? 0.0 : 0.06;
  float sunlitFactor = smoothstep(-atmoWrap, 0.08 + atmoWrap, rawDot) * (keyDiff * 0.96 + max(rawDot, 0.0) * 0.04);

  // Subtle ambient starlight (very low on Earth so nightside city lights pop with photographic contrast!)
  float ambientLvl = (uPlanetType == 2) ? 0.014 : (uPlanetType == 0 || uPlanetType == 8) ? 0.018 : 0.032;
  vec3 ambient = albedo * vec3(0.55, 0.68, 1.0) * ambientLvl;
  vec3 directLight = albedo * sunlitFactor * cloudShadow * ringShadow * vec3(1.42, 1.38, 1.32);

  // Specular solar glint (ocean glint on Earth + subtle broad sheen)
  vec3 H = normalize(L + V);
  float ndh = max(dot(Nsurf, H), 0.0);
  float specTight = pow(ndh, specPower) * specMask * specStrength;
  float specBroad = (uPlanetType == 2) ? pow(ndh, 16.0) * specMask * 0.16 : 0.0;
  float specGate = smoothstep(0.0, 0.28, rawDot) * cloudShadow * ringShadow;
  vec3 specColor = vec3(1.18, 1.12, 1.00) * (specTight + specBroad) * specGate;

  // Rayleigh Fresnel atmospheric horizon scattering on the sunlit limb
  float fresnel = pow(1.0 - ndv, 3.2);
  float dayRim = smoothstep(-0.22, 0.55, rawDot);
  vec3 atmoLinear = srgbToLinear(uAtmoColor);
  vec3 atmoLimb = atmoLinear * fresnel * uAtmoStrength * (0.08 + 0.95 * dayRim) * 0.85;

  // Subtle aerial perspective veil on Earth's outer grazing edge
  vec3 aerialHaze = (uPlanetType == 2)
    ? atmoLinear * pow(1.0 - ndv, 2.4) * smoothstep(-0.08, 0.5, rawDot) * 0.22
    : vec3(0.0);

  vec3 linearCol = ambient + directLight + specColor + atmoLimb + aerialHaze + twilightGlow + nightEmissive;
  vec3 finalSrgb = linearToSrgb(acesToneMap(linearCol));

  gl_FragColor = vec4(finalSrgb, 1.0);
}
`;

// ============================================================================
// 4K EARTH DRIFTING VOLUMETRIC CLOUD DECK SHADER
// ============================================================================
const EARTH_CLOUD_LAYER_FRAGMENT = /* glsl */ `
uniform sampler2D uCloudMap;
uniform float uHasCloud;
uniform float uCloudDrift;
uniform vec3 uLightDir;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  if (uHasCloud < 0.5) discard;
  vec2 uv = vec2(fract(vUv.x - uCloudDrift), vUv.y);
  vec2 texel = vec2(1.0 / 4096.0, 1.0 / 2048.0);

  // Subtle optical sharpening on 4K cloud spirals & trade-wind wisps
  float c  = texture2D(uCloudMap, uv).r;
  float c1 = texture2D(uCloudMap, uv + vec2(texel.x, 0.0)).r;
  float c2 = texture2D(uCloudMap, uv - vec2(texel.x, 0.0)).r;
  float c3 = texture2D(uCloudMap, uv + vec2(0.0, texel.y)).r;
  float c4 = texture2D(uCloudMap, uv - vec2(0.0, texel.y)).r;
  float sharpC = clamp(c + (c - (c1 + c2 + c3 + c4) * 0.25) * 0.35, 0.0, 1.0);

  float alpha = smoothstep(0.09, 0.88, sharpC) * 0.90;
  if (alpha < 0.01) discard;

  vec3 N = normalize(vWorldNormal);
  vec3 L = normalize(uLightDir);
  float rawDot = dot(N, L);
  float diff = smoothstep(-0.12, 0.78, rawDot);

  // Crisp sunlit ivory clouds -> warm sunset amber along the terminator -> faint deep indigo at night
  vec3 dayCol = vec3(1.26, 1.24, 1.22);
  vec3 nightCol = vec3(0.015, 0.022, 0.045);
  float sunset = exp(-pow((rawDot - 0.005) / 0.095, 2.0));
  vec3 sunsetTint = vec3(1.05, 0.44, 0.20) * sunset * 0.20;

  vec3 col = mix(nightCol, dayCol, diff) + sunsetTint;
  vec3 srgb = pow(acesToneMap(col), vec3(1.0 / 2.2));

  // Keep nightside clouds subtly transparent so 4K city lights sparkle cleanly through clear breaks
  float nightAlphaBoost = mix(0.45, 1.0, smoothstep(-0.25, 0.18, rawDot));
  gl_FragColor = vec4(srgb, alpha * nightAlphaBoost);
}
`;

// ============================================================================
// VOLUMETRIC RAYLEIGH ATMOSPHERE HALO & SOLAR CORONA SHADER (FEATHERED RIM)
// ============================================================================
const FOCUS_ATMO_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uLightDir;
uniform float uIntensity;
uniform float uIsSun;
uniform float uTime;

varying vec3 vObjPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);

  if (uIsSun > 0.5) {
    float softGlow = pow(ndv, 3.8);
    float flare = 0.84 + 0.28 * vnoise(vObjPos * 5.0 + vec3(uTime * 0.22, -uTime * 0.14, uTime * 0.1));
    gl_FragColor = vec4(uColor, clamp(softGlow * flare * uIntensity, 0.0, 0.90));
    return;
  }

  vec3 L = normalize(uLightDir);
  // Tight, crisp photographic atmospheric scattering hugging the planet horizon
  float softHalo = pow(ndv, 4.8);
  float sunSide = smoothstep(-0.28, 0.72, dot(-N, L));
  float alpha = softHalo * (0.10 + 0.92 * sunSide) * uIntensity;
  gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.85));
}
`;

// ============================================================================
// ULTRA-SHARP SHADOWED PLANETARY RINGS SHADER (REAL SATURN RING MAP + MICRO-RINGLETS)
// ============================================================================
const FOCUS_RING_VERTEX = /* glsl */ `
varying vec3 vLocalPos;
varying vec3 vWorldPos;
void main() {
  vLocalPos = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FOCUS_RING_FRAGMENT = /* glsl */ `
uniform float uInner;
uniform float uOuter;
uniform float uPlanetRadius;
uniform vec3 uPlanetCenter;
uniform vec3 uLightDir;
uniform int uVariant;
uniform sampler2D uRingMap;
uniform float uHasRingMap;

varying vec3 vLocalPos;
varying vec3 vWorldPos;

void main() {
  float r = length(vLocalPos.xy);
  float t = (r - uInner) / (uOuter - uInner);
  if (t < 0.0 || t > 1.0) discard;

  vec3 col = vec3(0.92, 0.84, 0.68);
  float alpha = 0.0;

  if (uVariant == 0) {
    // High-frequency radial ringlets layered cleanly with NASA Cassini ring texture
    float micro = 0.86 + 0.14 * sin(t * 260.0) * cos(t * 96.0);
    if (uHasRingMap > 0.5) {
      vec4 texSample = texture2D(uRingMap, vec2(t, 0.5));
      col = texSample.rgb * vec3(1.14, 1.06, 0.90) * (0.94 + 0.12 * micro);
      alpha = texSample.a * (0.92 + 0.08 * micro);
    } else {
      if (t < 0.18) {
        col = vec3(0.64, 0.56, 0.46);
        alpha = smoothstep(0.0, 0.16, t) * 0.36;
      } else if (t < 0.57) {
        float b = (t - 0.18) / 0.39;
        col = mix(vec3(0.86, 0.74, 0.54), vec3(1.00, 0.94, 0.78), sin(b * 3.14159));
        alpha = (0.78 + 0.20 * sin(b * 20.0)) * micro;
      } else if (t < 0.645) {
        col = vec3(0.18, 0.15, 0.14);
        alpha = 0.04;
      } else if (t < 0.87) {
        col = vec3(0.88, 0.79, 0.64);
        alpha = 0.74 * micro;
      } else if (t < 0.895) {
        col = vec3(0.18, 0.16, 0.15);
        alpha = 0.06;
      } else {
        col = vec3(0.85, 0.78, 0.65);
        alpha = (1.0 - smoothstep(0.895, 1.0, t)) * 0.58 * micro;
      }
    }
  } else if (uVariant == 1) {
    float band = sin(t * 48.0) * 0.5 + 0.5;
    col = vec3(0.74, 0.96, 1.0);
    alpha = smoothstep(0.0, 0.28, t) * (1.0 - smoothstep(0.72, 1.0, t)) * (0.28 + 0.26 * band);
  } else {
    float band = sin(t * 36.0) * 0.5 + 0.5;
    col = vec3(0.58, 0.80, 1.0);
    alpha = smoothstep(0.0, 0.24, t) * (1.0 - smoothstep(0.76, 1.0, t)) * (0.26 + 0.28 * band);
  }

  if (alpha < 0.01) discard;

  // Real-time curved eclipse shadow cast by the planet sphere onto its rings
  vec3 L = normalize(uLightDir);
  vec3 oc = vWorldPos - uPlanetCenter;
  float proj = dot(oc, L);
  float shadow = 1.0;
  if (proj < 0.0) {
    vec3 closest = oc - L * proj;
    shadow = smoothstep(uPlanetRadius * 0.96, uPlanetRadius * 1.05, length(closest));
  }
  gl_FragColor = vec4(col * (0.12 + 0.96 * shadow), alpha);
}
`;

const _planetCenter = new THREE.Vector3();
const _ringNormal = new THREE.Vector3();
const _ringQuat = new THREE.Quaternion();

// ============================================================================
// FULL-VIEW ULTRA-HD 4K/2K 3D PLANET STAGE (DEAD-CENTER, ZERO CLUTTER!)
// ============================================================================
export const PlanetFocus3D = ({
  planetId,
  transitionMetaRef,
  focusOrbitRef,
  focusZoomRef,
  focusLightRef,
  autoSpinRef,
}) => {
  const { gl } = useThree();
  const data = PLANET_FOCUS_DATA[planetId] || PLANET_FOCUS_DATA.earth;
  // Monumental yet comfortably framed full-view radius (clears top & bottom HUD cleanly!)
  const radius = data.ring ? 1.42 : 1.92;

  const rootRef = useRef();
  const spinGroupRef = useRef();
  const tiltGroupRef = useRef();
  const sphereRef = useRef();
  const cloudRef = useRef();
  const moonPivotRef = useRef();
  const planetMatRef = useRef();
  const cloudMatRef = useRef();
  const atmoMatRef = useRef();
  const outerCoronaMatRef = useRef();
  const ringMatRef = useRef();
  const moonMatRef = useRef();
  const loadedTexRef = useRef({
    map: null,
    nightMap: null,
    cloudMap: null,
    normalMap: null,
    specularMap: null,
    ringMap: null,
    moonMap: null,
  });

  // Critically-damped continuous-time springs (zero GC, frame-rate independent)
  const springsRef = useRef({
    posX: { x: 0, v: 0 },
    posY: { x: 0, v: 0 },
    posZ: { x: -3.2, v: 0 },
    scale: { x: 0.24, v: 0 },
    yaw: { x: -2.15, v: 0 },
    pitch: { x: 0.24, v: 0 },
    zoom: { x: 1.0, v: 0 },
    fov: { x: 46, v: 0 },
    lx: { x: 0.82, v: 0 },
    ly: { x: 0.34, v: 0 },
    lz: { x: 0.78, v: 0 },
    omegaPos: 9.0,
    omegaRot: 10.5,
  });

  // Trigger smooth directional arrival whenever the selected planet changes
  useEffect(() => {
    const meta = transitionMetaRef?.current || { fromOrder: 3, toOrder: data.orderIndex, fromHero: true };
    const delta = meta.toOrder - meta.fromOrder;
    const distMag = Math.abs(delta);
    const dir = delta === 0 ? 1 : Math.sign(delta);

    const sp = springsRef.current;
    sp.omegaPos = meta.fromHero ? 8.6 : Math.max(6.8, 10.4 - distMag * 0.45);
    sp.omegaRot = 10.4;

    if (meta.fromHero) {
      sp.posX.x = 1.1;
      sp.posX.v = -2.2;
      sp.posY.x = -0.15;
      sp.posY.v = 0.4;
      sp.posZ.x = -3.4;
      sp.posZ.v = 6.8;
      sp.scale.x = 0.24;
      sp.scale.v = 1.9;
      sp.fov.x = 46;
      sp.fov.v = -4.0;
    } else {
      const lateralSweep = Math.min(3.6, 1.45 + distMag * 0.36);
      sp.posX.x = dir * lateralSweep;
      sp.posX.v = -dir * (3.2 + distMag * 0.45);
      sp.posY.x = 0.14 * (distMag % 2 === 0 ? 1 : -1);
      sp.posY.v = 0;
      sp.posZ.x = -(1.5 + distMag * 0.3);
      sp.posZ.v = 4.4 + distMag * 0.45;
      sp.scale.x = 0.56;
      sp.scale.v = 1.25;
      sp.fov.x = 45 + Math.min(5.0, 1.8 + distMag * 0.5);
      sp.fov.v = -3.5;
    }

    const initYaw = data.initialYaw ?? -0.45;
    const initPitch = data.initialPitch ?? 0.14;
    const initZoom = data.defaultZoom ?? 1.05;

    if (focusOrbitRef?.current) {
      focusOrbitRef.current.yaw = initYaw;
      focusOrbitRef.current.pitch = initPitch;
    }
    if (focusZoomRef) {
      focusZoomRef.current = initZoom;
    }
    if (focusLightRef?.current) {
      focusLightRef.current.x = 0.82;
      focusLightRef.current.y = 0.34;
      focusLightRef.current.z = 0.78;
    }
    sp.yaw.x = initYaw - dir * 0.62;
    sp.yaw.v = dir * 1.2;
    sp.pitch.x = initPitch + 0.1;
    sp.pitch.v = 0;
    sp.zoom.x = Math.max(0.82, initZoom - 0.16);
    sp.zoom.v = 0.55;
  }, [planetId, data, transitionMetaRef, focusOrbitRef, focusZoomRef, focusLightRef]);

  const lightDir = useMemo(() => new THREE.Vector3(0.82, 0.34, 0.78).normalize(), []);

  const planetUniforms = useMemo(
    () => ({
      uPlanetType: { value: data.planetType },
      uTime: { value: 0 },
      uCloudDrift: { value: 0 },
      uLightDir: { value: lightDir.clone() },
      uAtmoColor: { value: new THREE.Color(data.atmoColor) },
      uAtmoStrength: { value: data.atmoStrength },
      uRingInner: { value: data.ring ? radius * data.ring.inner : 0 },
      uRingOuter: { value: data.ring ? radius * data.ring.outer : 0 },
      uPlanetCenter: { value: new THREE.Vector3() },
      uRingNormal: { value: new THREE.Vector3(0, 1, 0) },
      uMap: { value: DUMMY_COLOR },
      uNightMap: { value: DUMMY_COLOR },
      uCloudMap: { value: DUMMY_COLOR },
      uNormalMap: { value: DUMMY_NORMAL },
      uSpecMap: { value: DUMMY_COLOR },
      uHasMap: { value: 0 },
      uHasNight: { value: 0 },
      uHasCloud: { value: 0 },
      uHasNormal: { value: 0 },
      uHasSpec: { value: 0 },
    }),
    [data, radius, lightDir]
  );

  const cloudUniforms = useMemo(
    () => ({
      uCloudMap: { value: DUMMY_COLOR },
      uHasCloud: { value: 0 },
      uCloudDrift: { value: 0 },
      uLightDir: { value: lightDir.clone() },
    }),
    [lightDir]
  );

  const atmoUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(data.id === 'sun' ? '#FFD24C' : data.atmoColor) },
      uLightDir: { value: lightDir.clone() },
      uIntensity: { value: data.id === 'sun' ? 0.92 : data.atmoStrength * 1.05 },
      uIsSun: { value: data.id === 'sun' ? 1.0 : 0.0 },
      uTime: { value: 0 },
    }),
    [data, lightDir]
  );

  const outerSunCoronaUniforms = useMemo(
    () =>
      data.id === 'sun'
        ? {
            uColor: { value: new THREE.Color('#FF7A36') },
            uLightDir: { value: lightDir.clone() },
            uIntensity: { value: 0.42 },
            uIsSun: { value: 1.0 },
            uTime: { value: 0 },
          }
        : null,
    [data.id, lightDir]
  );

  const ringUniforms = useMemo(
    () =>
      data.ring
        ? {
            uInner: { value: radius * data.ring.inner },
            uOuter: { value: radius * data.ring.outer },
            uPlanetRadius: { value: radius },
            uPlanetCenter: { value: new THREE.Vector3() },
            uLightDir: { value: lightDir.clone() },
            uVariant: {
              value: data.ring.variant === 'saturn' ? 0 : data.ring.variant === 'uranus' ? 1 : 2,
            },
            uRingMap: { value: DUMMY_COLOR },
            uHasRingMap: { value: 0 },
          }
        : null,
    [data.ring, radius, lightDir]
  );

  const moonUniforms = useMemo(
    () =>
      data.moon
        ? {
            uPlanetType: { value: 8 },
            uTime: { value: 0 },
            uCloudDrift: { value: 0 },
            uLightDir: { value: lightDir.clone() },
            uAtmoColor: { value: new THREE.Color('#DDE6F5') },
            uAtmoStrength: { value: 0.04 },
            uRingInner: { value: 0 },
            uRingOuter: { value: 0 },
            uPlanetCenter: { value: new THREE.Vector3() },
            uRingNormal: { value: new THREE.Vector3(0, 1, 0) },
            uMap: { value: DUMMY_COLOR },
            uNightMap: { value: DUMMY_COLOR },
            uCloudMap: { value: DUMMY_COLOR },
            uNormalMap: { value: DUMMY_NORMAL },
            uSpecMap: { value: DUMMY_COLOR },
            uHasMap: { value: 0 },
            uHasNight: { value: 0 },
            uHasCloud: { value: 0 },
            uHasNormal: { value: 0 },
            uHasSpec: { value: 0 },
          }
        : null,
    [data.moon, lightDir]
  );

  // Stream & bind high-anisotropy 4K/2K NASA textures directly onto cloned ShaderMaterial uniforms!
  useEffect(() => {
    let alive = true;
    const maxAniso = gl?.capabilities?.getMaxAnisotropy?.() || 8;
    const t = data.textures || {};
    const store = loadedTexRef.current;
    store.map = null;
    store.nightMap = null;
    store.cloudMap = null;
    store.normalMap = null;
    store.specularMap = null;
    store.ringMap = null;
    store.moonMap = null;

    if (t.map) {
      loadCachedTexture(t.map, maxAniso, false, (tex) => {
        if (!alive) return;
        store.map = tex;
        if (planetMatRef.current) {
          planetMatRef.current.uniforms.uMap.value = tex;
          planetMatRef.current.uniforms.uHasMap.value = 1;
        }
      });
    }
    if (t.nightMap) {
      loadCachedTexture(t.nightMap, maxAniso, false, (tex) => {
        if (!alive) return;
        store.nightMap = tex;
        if (planetMatRef.current) {
          planetMatRef.current.uniforms.uNightMap.value = tex;
          planetMatRef.current.uniforms.uHasNight.value = 1;
        }
      });
    }
    if (t.cloudMap) {
      loadCachedTexture(t.cloudMap, maxAniso, false, (tex) => {
        if (!alive) return;
        store.cloudMap = tex;
        if (planetMatRef.current) {
          planetMatRef.current.uniforms.uCloudMap.value = tex;
          planetMatRef.current.uniforms.uHasCloud.value = 1;
        }
        if (cloudMatRef.current) {
          cloudMatRef.current.uniforms.uCloudMap.value = tex;
          cloudMatRef.current.uniforms.uHasCloud.value = 1;
        }
      });
    }
    if (t.normalMap) {
      loadCachedTexture(t.normalMap, maxAniso, false, (tex) => {
        if (!alive) return;
        store.normalMap = tex;
        if (planetMatRef.current) {
          planetMatRef.current.uniforms.uNormalMap.value = tex;
          planetMatRef.current.uniforms.uHasNormal.value = 1;
        }
      });
    }
    if (t.specularMap) {
      loadCachedTexture(t.specularMap, maxAniso, false, (tex) => {
        if (!alive) return;
        store.specularMap = tex;
        if (planetMatRef.current) {
          planetMatRef.current.uniforms.uSpecMap.value = tex;
          planetMatRef.current.uniforms.uHasSpec.value = 1;
        }
      });
    }
    if (t.ringMap) {
      loadCachedTexture(t.ringMap, maxAniso, true, (tex) => {
        if (!alive) return;
        store.ringMap = tex;
        if (ringMatRef.current) {
          ringMatRef.current.uniforms.uRingMap.value = tex;
          ringMatRef.current.uniforms.uHasRingMap.value = 1;
        }
      });
    }
    if (t.moonMap) {
      loadCachedTexture(t.moonMap, maxAniso, false, (tex) => {
        if (!alive) return;
        store.moonMap = tex;
        if (moonMatRef.current) {
          moonMatRef.current.uniforms.uMap.value = tex;
          moonMatRef.current.uniforms.uHasMap.value = 1;
        }
      });
    }

    return () => {
      alive = false;
    };
  }, [data, gl]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(Math.max(rawDelta, 0.0005), 0.05);
    const elapsed = state.clock.elapsedTime;
    const sp = springsRef.current;

    // 1. Dead-center unobstructed full-viewport framing (responsive for both desktop & narrow portrait!)
    const aspect = state.size.width / Math.max(1, state.size.height);
    const responsiveScale = aspect < 1 ? Math.max(0.62, aspect * 0.92) : 1.0;

    const targetZoom = focusZoomRef ? focusZoomRef.current : (data.defaultZoom ?? 1.05);
    const zoomNow = stepSpring(sp.zoom, targetZoom, 9.2, dt);

    // Combine gentle Z approach with true telephoto FOV narrowing (43° -> 22°) for distortion-free close-up clarity!
    const zoomNorm = THREE.MathUtils.clamp((zoomNow - 0.72) / (3.2 - 0.72), 0, 1);
    const targetZ = THREE.MathUtils.lerp(-0.95, 2.25, zoomNorm);
    const targetFov = THREE.MathUtils.lerp(44.5, 22.5, zoomNorm);

    const px = stepSpring(sp.posX, 0.0, sp.omegaPos, dt);
    const py = stepSpring(sp.posY, 0.05, sp.omegaPos, dt);
    const pz = stepSpring(sp.posZ, targetZ, sp.omegaPos, dt);
    const sc = stepSpring(sp.scale, responsiveScale, sp.omegaPos * 1.05, dt);

    if (rootRef.current) {
      rootRef.current.position.set(px, py + Math.sin(elapsed * 0.85) * 0.022, pz);
      rootRef.current.scale.setScalar(sc);
    }

    const nextFov = stepSpring(sp.fov, targetFov, sp.omegaPos * 0.95, dt);
    if (Math.abs(state.camera.fov - nextFov) > 0.015) {
      state.camera.fov = nextFov;
      state.camera.updateProjectionMatrix();
    }

    // 2. Critically-damped 360° interactive user orbit + tranquil axial spin
    if (focusOrbitRef?.current) {
      if (autoSpinRef?.current) {
        focusOrbitRef.current.yaw += dt * data.spinSpeed;
      }
      const nextYaw = stepSpring(sp.yaw, focusOrbitRef.current.yaw, sp.omegaRot, dt);
      const nextPitch = stepSpring(sp.pitch, focusOrbitRef.current.pitch, sp.omegaRot, dt);
      if (spinGroupRef.current) {
        spinGroupRef.current.rotation.y = nextYaw;
        spinGroupRef.current.rotation.x = nextPitch;
      }
    }

    // 3. Independent gentle atmospheric cloud drift & orbiting moon
    const cloudDrift = (elapsed * 0.0045) % 1;
    if (moonPivotRef.current && data.moon) {
      moonPivotRef.current.rotation.y += dt * data.moon.speed;
    }

    // 4. Critically-damped solar illumination direction (Daylight / Terminator / Nightside)
    const tLx = focusLightRef?.current ? focusLightRef.current.x : 0.82;
    const tLy = focusLightRef?.current ? focusLightRef.current.y : 0.34;
    const tLz = focusLightRef?.current ? focusLightRef.current.z : 0.78;
    const curLx = stepSpring(sp.lx, tLx, 7.2, dt);
    const curLy = stepSpring(sp.ly, tLy, 7.2, dt);
    const curLz = stepSpring(sp.lz, tLz, 7.2, dt);
    lightDir.set(curLx, curLy, curLz).normalize();

    if (rootRef.current) {
      rootRef.current.getWorldPosition(_planetCenter);
    }
    if (tiltGroupRef.current) {
      tiltGroupRef.current.getWorldQuaternion(_ringQuat);
      _ringNormal.set(0, 1, 0).applyQuaternion(_ringQuat).normalize();
    }

    const store = loadedTexRef.current;

    if (planetMatRef.current) {
      const pu = planetMatRef.current.uniforms;
      if (store.map && pu.uHasMap.value < 0.5) { pu.uMap.value = store.map; pu.uHasMap.value = 1; }
      if (store.nightMap && pu.uHasNight.value < 0.5) { pu.uNightMap.value = store.nightMap; pu.uHasNight.value = 1; }
      if (store.cloudMap && pu.uHasCloud.value < 0.5) { pu.uCloudMap.value = store.cloudMap; pu.uHasCloud.value = 1; }
      if (store.normalMap && pu.uHasNormal.value < 0.5) { pu.uNormalMap.value = store.normalMap; pu.uHasNormal.value = 1; }
      if (store.specularMap && pu.uHasSpec.value < 0.5) { pu.uSpecMap.value = store.specularMap; pu.uHasSpec.value = 1; }
      pu.uTime.value = elapsed;
      pu.uCloudDrift.value = cloudDrift;
      pu.uLightDir.value.copy(lightDir);
      pu.uPlanetCenter.value.copy(_planetCenter);
      pu.uRingNormal.value.copy(_ringNormal);
      if (data.ring) {
        pu.uRingInner.value = radius * data.ring.inner * sc;
        pu.uRingOuter.value = radius * data.ring.outer * sc;
      }
    }
    if (cloudMatRef.current) {
      const cu = cloudMatRef.current.uniforms;
      if (store.cloudMap && cu.uHasCloud.value < 0.5) { cu.uCloudMap.value = store.cloudMap; cu.uHasCloud.value = 1; }
      cu.uCloudDrift.value = cloudDrift;
      cu.uLightDir.value.copy(lightDir);
    }
    if (atmoMatRef.current) {
      atmoMatRef.current.uniforms.uTime.value = elapsed;
      atmoMatRef.current.uniforms.uLightDir.value.copy(lightDir);
    }
    if (outerCoronaMatRef.current) {
      outerCoronaMatRef.current.uniforms.uTime.value = elapsed * 0.8;
    }
    if (moonMatRef.current) {
      const mu = moonMatRef.current.uniforms;
      if (store.moonMap && mu.uHasMap.value < 0.5) { mu.uMap.value = store.moonMap; mu.uHasMap.value = 1; }
      mu.uTime.value = elapsed;
      mu.uLightDir.value.copy(lightDir);
    }
    if (ringMatRef.current) {
      const ru = ringMatRef.current.uniforms;
      if (store.ringMap && ru.uHasRingMap.value < 0.5) { ru.uRingMap.value = store.ringMap; ru.uHasRingMap.value = 1; }
      ru.uPlanetRadius.value = radius * sc;
      ru.uPlanetCenter.value.copy(_planetCenter);
      ru.uLightDir.value.copy(lightDir);
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={spinGroupRef}>
        <group ref={tiltGroupRef} rotation={data.axialTilt}>
          {/* ULTRA-HD 128x128 SILKY SPHERE — ZERO SILHOUETTE FACETS EVEN AT 3.2× ZOOM */}
          <mesh ref={sphereRef}>
            <sphereGeometry args={[radius, 128, 128]} />
            <shaderMaterial
              ref={planetMatRef}
              vertexShader={FOCUS_VERTEX}
              fragmentShader={FULL_VIEW_PLANET_FRAGMENT}
              uniforms={planetUniforms}
            />
          </mesh>

          {/* INDEPENDENT 4K VOLUMETRIC CLOUD DECK (EARTH) */}
          {data.hasClouds && (
            <mesh ref={cloudRef} scale={1.0085}>
              <sphereGeometry args={[radius, 96, 96]} />
              <shaderMaterial
                ref={cloudMatRef}
                vertexShader={FOCUS_VERTEX}
                fragmentShader={EARTH_CLOUD_LAYER_FRAGMENT}
                uniforms={cloudUniforms}
                transparent
                depthWrite={false}
              />
            </mesh>
          )}

          {/* VOLUMETRIC RAYLEIGH ATMOSPHERE HALO / SOLAR INNER CORONA */}
          {data.atmoStrength > 0.05 && (
            <mesh scale={data.id === 'sun' ? 1.38 : 1.115}>
              <sphereGeometry args={[radius, 64, 64]} />
              <shaderMaterial
                ref={atmoMatRef}
                vertexShader={FOCUS_VERTEX}
                fragmentShader={FOCUS_ATMO_FRAGMENT}
                uniforms={atmoUniforms}
                transparent
                side={THREE.BackSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* OUTER SOLAR CORONA BLOOM (SUN ONLY) */}
          {outerSunCoronaUniforms && (
            <mesh scale={1.85}>
              <sphereGeometry args={[radius, 48, 48]} />
              <shaderMaterial
                ref={outerCoronaMatRef}
                vertexShader={FOCUS_VERTEX}
                fragmentShader={FOCUS_ATMO_FRAGMENT}
                uniforms={outerSunCoronaUniforms}
                transparent
                side={THREE.BackSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* ULTRA-SHARP SHADOWED MULTI-BAND PLANETARY RINGS (SATURN, URANUS, NEPTUNE) */}
          {data.ring && ringUniforms && (
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[radius * data.ring.inner, radius * data.ring.outer, 192, 1]} />
              <shaderMaterial
                ref={ringMatRef}
                vertexShader={FOCUS_RING_VERTEX}
                fragmentShader={FOCUS_RING_FRAGMENT}
                uniforms={ringUniforms}
                transparent
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>

        {/* ORBITING NATURAL MOON (2K REAL LUNAR TEXTURE + CRATER RELIEF!) */}
        {data.moon && moonUniforms && (
          <group ref={moonPivotRef} rotation={[0.14, 0.72, 0.08]}>
            <mesh position={[radius * data.moon.distance, 0, 0]}>
              <sphereGeometry args={[data.moon.radius, 56, 56]} />
              <shaderMaterial
                ref={moonMatRef}
                vertexShader={FOCUS_VERTEX}
                fragmentShader={FULL_VIEW_PLANET_FRAGMENT}
                uniforms={moonUniforms}
              />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};
