import React, { useRef, useMemo, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';
import { PlanetFocus3D } from './PlanetFocus3D';
import { PLANET_FOCUS_DATA } from './PlanetFocusData';
import { stepSpring } from '../lib/spring';

// ============================================================================
// GLSL 3D SIMPLEX NOISE + PHOTOREALISTIC PLANETARY & SOLAR SHADERS (0ms CPU!)
// ============================================================================
const GLSL_NOISE_3D = /* glsl */ `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

float snoise(vec3 v){
  const vec2  C = vec2(1.0/6.0, 1.0/3.0);
  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3  ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float fbm(vec3 p) {
  float value = 0.0;
  float amp = 0.5;
  float freq = 1.0;
  for (int i = 0; i < 5; i++) {
    value += amp * snoise(p * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value * 0.5 + 0.5;
}

float fbm4(vec3 p) {
  float value = 0.0;
  float amp = 0.5;
  float freq = 1.0;
  for (int i = 0; i < 4; i++) {
    value += amp * snoise(p * freq);
    freq *= 2.08;
    amp *= 0.5;
  }
  return value * 0.5 + 0.5;
}
`;

const COMMON_VERTEX = /* glsl */ `
varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  vObjPos = normalize(position);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

// 1. PHOTOREALISTIC BOILING SUN SHADER (convection plasma + sunspots + limb darkening)
const SUN_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec3 vObjPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
${GLSL_NOISE_3D}

void main() {
  vec3 p = vObjPos * 3.8;
  float t = uTime * 0.14;

  // Domain-warped convective boiling plasma
  vec3 warp = vec3(
    snoise(p + vec3(t, 0.0, t * 0.7)),
    snoise(p + vec3(0.0, -t * 0.8, 4.2)),
    snoise(p + vec3(7.1, t * 0.6, -t))
  );
  float gran = fbm(p * 1.45 + warp * 0.65);
  float fine = fbm4(p * 4.2 - warp * 0.4 + vec3(t * 1.1));
  float spotNoise = snoise(vObjPos * 2.9 + vec3(t * 0.15, 0.0, 0.0));

  float heat = clamp(gran * 0.68 + fine * 0.32, 0.0, 1.0);

  // Candy-golden realistic solar palette (deep solar crimson-orange -> blazing candy gold -> incandescent white)
  vec3 cUmbra = vec3(0.42, 0.08, 0.02);
  vec3 cDeep  = vec3(0.86, 0.24, 0.03);
  vec3 cMid   = vec3(1.00, 0.58, 0.10);
  vec3 cGold  = vec3(1.00, 0.84, 0.30);
  vec3 cHot   = vec3(1.00, 0.98, 0.86);

  vec3 col = mix(cDeep, cMid, smoothstep(0.18, 0.48, heat));
  col = mix(col, cGold, smoothstep(0.45, 0.74, heat));
  col = mix(col, cHot, smoothstep(0.72, 0.95, heat));

  // Sunspot clusters near equatorial belt
  float eqMask = 1.0 - smoothstep(0.18, 0.62, abs(vObjPos.y));
  float spot = smoothstep(-0.56, -0.78, spotNoise) * eqMask;
  col = mix(col, cUmbra, spot * 0.85);

  // Realistic astrophysical limb darkening + fiery corona rim
  float ndv = clamp(dot(normalize(vWorldNormal), normalize(vViewDir)), 0.0, 1.0);
  float limb = pow(ndv, 0.42);
  float rim = pow(1.0 - ndv, 3.2);
  col = col * (0.58 + 0.58 * limb) + vec3(1.0, 0.62, 0.18) * rim * 0.85;

  gl_FragColor = vec4(col, 1.0);
}
`;

// Volumetric Solar Corona Glow Halo Shader (soft rayed radial aura, zero hard edge)
const CORONA_VERTEX = /* glsl */ `
varying vec3 vNormalDir;
varying vec3 vViewDir;
varying vec3 vObjPos;
void main() {
  vObjPos = normalize(position);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vNormalDir = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const CORONA_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uColorInner;
uniform vec3 uColorOuter;
uniform float uIntensity;
varying vec3 vNormalDir;
varying vec3 vViewDir;
varying vec3 vObjPos;
${GLSL_NOISE_3D}

void main() {
  // On a BackSide sphere, abs(dot(N, V)) is 1.0 at center and smoothly 0.0 at outer rim -> zero hard bubble edge!
  float ndv = clamp(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 0.0, 1.0);
  float softGlow = pow(ndv, 3.6);
  float flare = 0.80 + 0.30 * snoise(vObjPos * 4.2 + vec3(uTime * 0.25, -uTime * 0.18, uTime * 0.12));
  vec3 col = mix(uColorOuter, uColorInner, pow(ndv, 1.4));
  float alpha = clamp(softGlow * flare * uIntensity, 0.0, 0.92);
  gl_FragColor = vec4(col, alpha);
}
`;

// 2. UNIVERSAL PHOTOREALISTIC PLANET SHADER
// uPlanetType: 0=Mercury, 1=Venus, 2=Earth, 3=Mars, 4=Jupiter, 5=Saturn, 6=Uranus, 7=Neptune, 8=Moon
const PLANET_FRAGMENT = /* glsl */ `
uniform int uPlanetType;
uniform float uTime;
uniform vec3 uLightPos;
uniform int uPointLight; // 1 = illuminate from uLightPos (hero solar system), 0 = directional uLightPos
uniform vec3 uAtmoColor;
uniform float uAtmoStrength;

varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
${GLSL_NOISE_3D}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  vec3 L = uPointLight == 1 ? normalize(uLightPos - vWorldPos) : normalize(uLightPos);

  float rawDot = dot(N, L);
  float diff = smoothstep(-0.14, 0.92, rawDot);
  float nightMask = smoothstep(0.08, -0.26, rawDot);
  float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
  float lat = abs(vObjPos.y);

  vec3 albedo = vec3(0.5);
  float specPower = 18.0;
  float specMask = 0.0;
  float bumpGrad = 0.0;
  vec3 emissiveNight = vec3(0.0);

  if (uPlanetType == 0) {
    // MERCURY — cratered warm silicate slate
    float h = fbm(vObjPos * 3.8);
    float craters = abs(snoise(vObjPos * 10.5));
    float ridge = smoothstep(0.08, 0.22, craters);
    float combined = clamp(h * 0.7 + ridge * 0.3, 0.0, 1.0);
    albedo = mix(vec3(0.32, 0.30, 0.29), vec3(0.74, 0.70, 0.65), combined);
    bumpGrad = (combined - 0.5) * 0.35;
  } else if (uPlanetType == 1) {
    // VENUS — thick swirling golden-cream sulfuric cloud chevrons
    float swirl = snoise(vObjPos * 2.6 + vec3(uTime * 0.02, 0.0, 0.0)) * 0.22;
    float bands = sin((vObjPos.y + swirl) * 14.0 + snoise(vObjPos * 4.5) * 1.4) * 0.5 + 0.5;
    float clouds = fbm4(vObjPos * 3.4 + vec3(uTime * 0.015, 0.0, 0.0));
    float t = mix(bands, clouds, 0.55);
    albedo = mix(vec3(0.72, 0.50, 0.24), vec3(0.98, 0.87, 0.62), t);
    specMask = 0.08;
  } else if (uPlanetType == 2) {
    // EARTH — deep bathymetric oceans + continents + deserts + snow peaks + polar ice + NIGHT CITY LIGHTS
    float cont = fbm(vObjPos * 2.35 + vec3(1.4, -0.7, 2.2));
    float detail = fbm4(vObjPos * 8.5 + vec3(-2.1, 3.3, 0.8));
    float moisture = fbm4(vObjPos * 3.1 + vec3(5.2, 1.1, -3.4));
    float iceLat = lat + (detail - 0.5) * 0.14;

    if (iceLat > 0.855) {
      // Polar ice sheets
      albedo = mix(vec3(0.80, 0.90, 0.97), vec3(0.97, 0.99, 1.0), (iceLat - 0.855) / 0.145);
      specMask = 0.18;
    } else if (cont < 0.505) {
      // Deep & coastal oceans with realistic sun specular glint
      float depth = cont / 0.505;
      albedo = mix(vec3(0.025, 0.10, 0.32), vec3(0.06, 0.28, 0.58), smoothstep(0.35, 0.92, depth));
      albedo = mix(albedo, vec3(0.10, 0.52, 0.72), smoothstep(0.91, 1.0, depth));
      specMask = 0.88;
      specPower = 44.0;
    } else {
      // Landmasses: verdant forests, golden deserts, alpine rock & snow
      float lh = (cont - 0.505) / 0.495;
      vec3 forest = mix(vec3(0.09, 0.30, 0.14), vec3(0.28, 0.48, 0.20), detail);
      vec3 desert = mix(vec3(0.68, 0.54, 0.34), vec3(0.84, 0.70, 0.48), detail);
      vec3 land = mix(forest, desert, smoothstep(0.42, 0.62, moisture) * (1.0 - smoothstep(0.35, 0.72, lat)));
      if (lh > 0.56) {
        vec3 mtn = mix(vec3(0.40, 0.37, 0.34), vec3(0.92, 0.94, 0.97), smoothstep(0.56, 0.85, lh));
        land = mix(land, mtn, smoothstep(0.56, 0.74, lh));
      }
      albedo = land;
      bumpGrad = lh * 0.42;

      // Candy-gold city light clusters glowing on Earth's dark night hemisphere!
      float urbanCluster = snoise(vObjPos * 16.0) * snoise(vObjPos * 34.0 + vec3(3.0));
      float coastBias = smoothstep(0.45, 0.04, lh) * (1.0 - smoothstep(0.52, 0.75, lat));
      float lights = smoothstep(0.19, 0.44, urbanCluster) * coastBias;
      emissiveNight = vec3(1.0, 0.82, 0.34) * lights * nightMask * 1.45;
    }
  } else if (uPlanetType == 3) {
    // MARS — rusty iron-oxide plateaus, basalt basins, craters, polar ice caps
    float h = fbm(vObjPos * 2.85 + vec3(2.1, 0.4, -1.7));
    float dust = fbm4(vObjPos * 7.8);
    float canyon = abs(snoise(vObjPos * 4.4 + vec3(0.0, 1.8, 0.0)));
    float craterMask = smoothstep(0.10, 0.22, abs(snoise(vObjPos * 11.5)));
    float elev = clamp(h * 0.72 + dust * 0.28 - (1.0 - canyon) * 0.14, 0.0, 1.0);
    float iceCap = lat + (dust - 0.5) * 0.08;

    if (iceCap > 0.90) {
      albedo = mix(vec3(0.84, 0.78, 0.74), vec3(0.97, 0.95, 0.93), (iceCap - 0.90) / 0.10);
    } else {
      vec3 basalt = vec3(0.34, 0.12, 0.07);
      vec3 rust   = vec3(0.76, 0.30, 0.14);
      vec3 ochre  = vec3(0.92, 0.54, 0.30);
      albedo = mix(basalt, rust, smoothstep(0.24, 0.58, elev));
      albedo = mix(albedo, ochre, smoothstep(0.55, 0.88, elev));
      albedo *= 0.86 + 0.18 * craterMask;
    }
    bumpGrad = (elev - 0.5) * 0.48;
  } else if (uPlanetType == 4) {
    // JUPITER — turbulent zonal jet streams + iconic Great Red Spot
    float turb = snoise(vec3(vObjPos.x * 3.8 + uTime * 0.02, vObjPos.y * 12.0, vObjPos.z * 3.8)) * 0.085;
    float y = vObjPos.y + turb;
    float fine = fbm4(vec3(vObjPos.x * 7.5, y * 20.0, vObjPos.z * 7.5));

    float b1 = sin(y * 22.0) * 0.5 + 0.5;
    float b2 = cos(y * 11.0 + 0.8) * 0.5 + 0.5;
    float b3 = sin(y * 38.0 - 0.4) * 0.5 + 0.5;

    vec3 cream = vec3(0.94, 0.88, 0.78);
    vec3 ochre = vec3(0.84, 0.58, 0.36);
    vec3 sienna = vec3(0.62, 0.30, 0.17);
    vec3 polar = vec3(0.52, 0.47, 0.44);

    albedo = mix(sienna, cream, b1);
    albedo = mix(albedo, ochre, b2 * 0.55);
    albedo = mix(albedo, cream, b3 * 0.25 * fine);
    albedo = mix(albedo, polar, smoothstep(0.70, 0.96, lat));

    // Great Red Spot positioned on front-facing southern hemisphere
    vec3 spotCenter = normalize(vec3(0.45, -0.34, 0.82));
    vec3 d = vObjPos - spotCenter;
    float distSpot = length(vec3(d.x * 1.15, d.y * 2.1, d.z * 1.15));
    if (distSpot < 0.32) {
      float sw = sin(distSpot * 26.0 - fine * 4.5) * 0.5 + 0.5;
      vec3 grs = mix(vec3(0.76, 0.23, 0.13), vec3(0.95, 0.48, 0.28), sw);
      albedo = mix(albedo, grs, smoothstep(0.32, 0.09, distSpot) * 0.92);
    }
    specMask = 0.06;
  } else if (uPlanetType == 5) {
    // SATURN — silky golden-champagne bands + hexagonal polar shadow
    float turb = snoise(vec3(vObjPos.x * 3.0, vObjPos.y * 10.0, vObjPos.z * 3.0)) * 0.032;
    float y = vObjPos.y + turb;
    float wave = sin(y * 18.0) * 0.42 + cos(y * 34.0) * 0.22 + sin(y * 8.0) * 0.36;
    float t = wave * 0.5 + 0.5;

    vec3 deepGold  = vec3(0.66, 0.52, 0.32);
    vec3 warmGold  = vec3(0.89, 0.76, 0.49);
    vec3 champagne = vec3(0.98, 0.92, 0.74);
    vec3 polarTint = vec3(0.46, 0.46, 0.42);

    albedo = mix(deepGold, warmGold, smoothstep(0.15, 0.55, t));
    albedo = mix(albedo, champagne, smoothstep(0.52, 0.92, t));
    albedo = mix(albedo, polarTint, smoothstep(0.76, 0.98, lat));
    specMask = 0.08;
  } else if (uPlanetType == 6) {
    // URANUS — smooth aquamarine-mint methane atmosphere
    float band = sin((vObjPos.y + snoise(vObjPos * 2.5) * 0.05) * 9.0) * 0.5 + 0.5;
    albedo = mix(vec3(0.38, 0.80, 0.88), vec3(0.72, 0.96, 0.98), band * 0.45 + lat * 0.45);
    specMask = 0.14;
  } else if (uPlanetType == 7) {
    // NEPTUNE — vivid sapphire-cobalt bands + bright high-altitude methane cirrus + Great Dark Spot
    float turb = snoise(vec3(vObjPos.x * 3.5, vObjPos.y * 10.0, vObjPos.z * 3.5)) * 0.06;
    float band = sin((vObjPos.y + turb) * 14.0) * 0.5 + 0.5;
    float wisps = fbm4(vec3(vObjPos.x * 5.0 + uTime * 0.025, vObjPos.y * 18.0, vObjPos.z * 5.0));

    vec3 deepBlue = vec3(0.08, 0.20, 0.64);
    vec3 electric = vec3(0.24, 0.48, 0.95);
    albedo = mix(deepBlue, electric, band * 0.68 + (1.0 - lat) * 0.32);

    // High-altitude bright ice-cyan streaks
    float streak = smoothstep(0.66, 0.84, wisps);
    albedo = mix(albedo, vec3(0.76, 0.92, 1.0), streak * 0.72);

    // Great Dark Spot
    vec3 dSpot = vObjPos - normalize(vec3(0.38, -0.22, 0.88));
    float dDist = length(vec3(dSpot.x * 1.25, dSpot.y * 2.0, dSpot.z * 1.25));
    albedo = mix(albedo, vec3(0.04, 0.10, 0.40), smoothstep(0.24, 0.04, dDist) * 0.82);
    specMask = 0.18;
  } else {
    // MOON — heavily cratered lunar maria & highlands
    float maria = fbm(vObjPos * 2.6);
    float micro = fbm4(vObjPos * 10.0);
    float craters = smoothstep(0.08, 0.22, abs(snoise(vObjPos * 13.0)));
    float g = clamp(0.28 + maria * 0.48 + micro * 0.18 + craters * 0.14, 0.18, 0.92);
    albedo = vec3(g, g * 0.985, g * 0.96);
    bumpGrad = (g - 0.5) * 0.45;
  }

  // Subtle surface relief shading perturbation
  float relief = clamp(diff + bumpGrad * 0.28 * diff, 0.0, 1.15);

  // Subtle ambient cosmic bounce fill so transiting planets maintain realistic crescent volume
  vec3 ambient = albedo * vec3(0.14, 0.125, 0.19);
  vec3 sunlit = albedo * relief * vec3(1.06, 1.01, 0.94);

  // Specular glint (strong on Earth's oceans)
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), specPower) * specMask * smoothstep(0.02, 0.35, rawDot);
  vec3 specColor = vec3(1.0, 0.94, 0.78) * spec * 0.75;

  // Rayleigh Fresnel atmospheric scattering (brightest on sunlit horizon limb)
  float dayRim = smoothstep(-0.35, 0.65, rawDot);
  vec3 atmo = uAtmoColor * fresnel * uAtmoStrength * (0.28 + 0.95 * dayRim);

  vec3 finalColor = ambient + sunlit + specColor + atmo + emissiveNight;
  gl_FragColor = vec4(finalColor, 1.0);
}
`;

// 3. EARTH DRIFTING VOLUMETRIC CLOUD LAYER SHADER
const EARTH_CLOUDS_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uLightPos;
uniform int uPointLight;
varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
${GLSL_NOISE_3D}

void main() {
  vec3 p = vObjPos * 3.4 + vec3(uTime * 0.018, 0.0, -uTime * 0.01);
  float swirl = snoise(p * 1.2) * 0.35;
  float n = fbm(p + vec3(swirl, swirl * 0.5, -swirl));
  float alpha = smoothstep(0.52, 0.80, n) * 0.84;
  if (alpha < 0.01) discard;

  vec3 N = normalize(vWorldNormal);
  vec3 L = uPointLight == 1 ? normalize(uLightPos - vWorldPos) : normalize(uLightPos);
  float diff = smoothstep(-0.18, 0.85, dot(N, L));
  vec3 col = mix(vec3(0.08, 0.10, 0.18), vec3(0.99, 0.98, 0.96), diff);
  gl_FragColor = vec4(col, alpha);
}
`;

// 4. REALISTIC PLANETARY RINGS SHADER WITH LIVE PLANET SHADOW CASTING!
const RING_VERTEX = /* glsl */ `
varying vec3 vLocalPos;
varying vec3 vWorldPos;
void main() {
  vLocalPos = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const RING_FRAGMENT = /* glsl */ `
uniform float uInner;
uniform float uOuter;
uniform float uPlanetRadius;
uniform vec3 uPlanetCenter;
uniform vec3 uLightPos;
uniform int uPointLight;
uniform int uVariant; // 0 = Saturn, 1 = Uranus, 2 = Neptune
varying vec3 vLocalPos;
varying vec3 vWorldPos;

void main() {
  float r = length(vLocalPos.xy);
  float t = (r - uInner) / (uOuter - uInner);
  if (t < 0.0 || t > 1.0) discard;

  vec3 col = vec3(0.92, 0.84, 0.68);
  float alpha = 0.0;

  if (uVariant == 0) {
    // SATURN: C-Ring -> B-Ring -> Cassini Division -> A-Ring -> Encke Gap -> F-Ring
    float micro = 0.84 + 0.16 * sin(t * 195.0) * cos(t * 72.0);
    if (t < 0.18) {
      // Translucent dusty C-ring
      col = vec3(0.62, 0.54, 0.44);
      alpha = smoothstep(0.0, 0.16, t) * 0.34;
    } else if (t < 0.57) {
      // Dense golden-champagne B-ring
      float b = (t - 0.18) / 0.39;
      col = mix(vec3(0.84, 0.72, 0.52), vec3(0.99, 0.92, 0.74), sin(b * 3.14159));
      alpha = (0.76 + 0.20 * sin(b * 18.0)) * micro;
    } else if (t < 0.645) {
      // Cassini Division (crisp dark gap)
      col = vec3(0.18, 0.15, 0.14);
      alpha = 0.06;
    } else if (t < 0.87) {
      // A-ring
      col = vec3(0.85, 0.76, 0.61);
      alpha = 0.68 * micro;
    } else if (t < 0.895) {
      // Encke Gap
      col = vec3(0.18, 0.16, 0.15);
      alpha = 0.09;
    } else {
      // Outer A/F edge taper
      col = vec3(0.82, 0.75, 0.62);
      alpha = (1.0 - smoothstep(0.895, 1.0, t)) * 0.56 * micro;
    }
  } else if (uVariant == 1) {
    // URANUS: thin ice-aqua ring arcs
    float band = sin(t * 36.0) * 0.5 + 0.5;
    col = vec3(0.68, 0.94, 0.98);
    alpha = smoothstep(0.0, 0.3, t) * (1.0 - smoothstep(0.7, 1.0, t)) * (0.24 + 0.22 * band);
  } else {
    // NEPTUNE: delicate sapphire-silver Adams ring
    float band = sin(t * 28.0) * 0.5 + 0.5;
    col = vec3(0.55, 0.76, 1.0);
    alpha = smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.75, 1.0, t)) * (0.22 + 0.26 * band);
  }

  // Real-time curved shadow cast by the planet sphere onto its rings!
  vec3 L = uPointLight == 1 ? normalize(uLightPos - vWorldPos) : normalize(uLightPos);
  vec3 oc = vWorldPos - uPlanetCenter;
  float proj = dot(oc, L);
  float shadow = 1.0;
  if (proj < 0.0) {
    vec3 closest = oc - L * proj;
    float dist = length(closest);
    shadow = smoothstep(uPlanetRadius * 0.95, uPlanetRadius * 1.06, dist);
  }

  vec3 litCol = col * (0.14 + 0.92 * shadow);
  gl_FragColor = vec4(litCol, alpha);
}
`;

// 5. PLANETARY ATMOSPHERE FRESNEL RIM HALO SHADER (feathered outer falloff, zero hard bubble outline)
const ATMO_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uLightPos;
uniform int uPointLight;
uniform float uIntensity;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  vec3 L = uPointLight == 1 ? normalize(uLightPos - vWorldPos) : normalize(uLightPos);

  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  // Peaks just outside planet horizon and fades smoothly to 0.0 at outer halo sphere edge
  float softHalo = pow(ndv, 4.2);
  float sunSide = smoothstep(-0.35, 0.85, dot(-N, L));
  float alpha = softHalo * (0.20 + 0.80 * sunSide) * uIntensity;
  gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.78));
}
`;

// 6. PRECISION 3D BEVELED METALLIC/GLASS CUBE SHADER (Candy Gold + Aqua + Obsidian Facets)
const CUBE_ASSEMBLY_VERTEX = /* glsl */ `
attribute float aFlash;
attribute float aTint;
varying vec3 vLocalPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying float vFlash;
varying float vTint;

void main() {
  vLocalPos = position;
  vFlash = aFlash;
  vTint = aTint;
  mat4 instMat = modelMatrix * instanceMatrix;
  vec4 wp = instMat * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(instMat) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const CUBE_ASSEMBLY_FRAGMENT = /* glsl */ `
uniform vec3 uLightPos;
uniform float uTime;

varying vec3 vLocalPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying float vFlash;
varying float vTint;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  vec3 R = reflect(-V, N);

  vec3 Lvec = uLightPos - vWorldPos;
  float dist = length(Lvec);
  vec3 L = Lvec / max(dist, 0.0001);

  // Exact analytical distance to the 12 sharp beveled edges of the unit cube [-0.5, 0.5]
  vec3 ap = abs(vLocalPos);
  float max1 = max(ap.x, max(ap.y, ap.z));
  float min1 = min(ap.x, min(ap.y, ap.z));
  float mid1 = ap.x + ap.y + ap.z - max1 - min1; // 2nd largest coordinate -> 0.5 along every cube edge!
  float edgeBevel = smoothstep(0.36, 0.475, mid1);
  float outerRim  = smoothstep(0.445, 0.495, mid1);

  // Studio 3-point specular & directional lighting across crisp flat 3D cube faces
  vec3 keyDir  = normalize(vec3(-0.42, 0.72, 0.65));
  vec3 fillDir = normalize(vec3(0.75, -0.20, 0.58));

  float keyDiff  = max(dot(N, keyDir), 0.0);
  float fillDiff = max(dot(N, fillDir), 0.0);
  float lampDiff = max(dot(N, L), 0.0);
  float atten    = 1.0 / (1.0 + 0.42 * dist * dist);

  float keySpec  = pow(max(dot(R, keyDir), 0.0), 48.0);
  float lampSpec = pow(max(dot(R, L), 0.0), 64.0);
  float fresnel  = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.6);

  // Signature Blush + Rose + rare Kelly Green accent per cube
  vec3 cBlush   = vec3(0.965, 0.796, 0.831);
  vec3 cRose    = vec3(0.918, 0.537, 0.635);
  vec3 cBlushLt = vec3(1.000, 0.918, 0.933);
  vec3 cKelly   = vec3(0.176, 0.788, 0.165);

  vec3 accent = vTint < 0.52
    ? cBlush
    : vTint < 0.88
      ? cRose
      : cKelly;

  // Brushed Deep Wine metallic cube face with clear directional facet separation (so 3D depth pops!)
  vec3 faceDark = vec3(0.11, 0.015, 0.048);
  vec3 faceMid  = mix(vec3(0.29, 0.06, 0.14), accent * 0.65, 0.28);
  vec3 faceCol  = mix(faceDark, faceMid, keyDiff * 0.72 + fillDiff * 0.28);

  // Sweeping studio light catching the cube faces cleanly
  faceCol += accent * lampDiff * atten * 0.78;
  faceCol += vec3(0.98, 0.94, 0.96) * (keySpec * 0.55 + lampSpec * atten * 1.15);

  // Razor-sharp glowing metallic edge bevels defining every individual 3D cube clearly!
  vec3 bevelCol = mix(accent, vec3(1.0, 0.95, 0.96), outerRim * 0.55);
  vec3 col = mix(faceCol, bevelCol * (0.85 + 0.65 * atten + 0.35 * keyDiff), edgeBevel * 0.85);

  // Subtle metallic Fresnel sheen on angled faces
  col += accent * fresnel * 0.32;

  // Crisp lock-in & flip-crystallization energy flash
  vec3 flashHue = mix(cBlushLt, vec3(1.0, 0.98, 0.99), 0.55);
  col += flashHue * vFlash * (0.75 + edgeBevel * 0.85);

  // Clean ACES filmic highlight roll-off
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);

  gl_FragColor = vec4(col, 1.0);
}
`;

// ============================================================================
// PLANET TYPE ENUM & STATION CAMERA CHOREOGRAPHY
// ============================================================================
const PLANET_IDS = {
  mercury: 0,
  venus: 1,
  earth: 2,
  mars: 3,
  jupiter: 4,
  saturn: 5,
  uranus: 6,
  neptune: 7,
  moon: 8,
};

// 7 Stations matching App.jsx & PlanetNav.jsx
// Alternating composition: Hero (Solar right), Earth (right), Saturn (left), Mars (right), Jupiter (left), Uranus (right), Neptune (left-center)
export const UNIVERSE_STATIONS = [
  {
    id: 'home',
    progress: 0.0,
    camPos: new THREE.Vector3(-0.35, 1.65, 7.6),
    lookAt: new THREE.Vector3(0.65, -0.05, -1.0),
    pinWorld: new THREE.Vector3(1.55, 2.05, -1.0),
    pinTitle: 'SOLAR SYSTEM · 8 PLANETS',
    pinSub: 'G2V STAR · DRAG TO ORBIT',
  },
  {
    id: 'about',
    progress: 1 / 6,
    camPos: new THREE.Vector3(0.25, -9.2, 5.15),
    lookAt: new THREE.Vector3(0.35, -9.2, -0.8),
    pinWorld: new THREE.Vector3(1.95, -7.25, -0.8),
    pinTitle: 'EARTH · 1.00 AU',
    pinSub: 'Ø 12,742 KM · HABITABLE ZONE',
  },
  {
    id: 'skills',
    progress: 2 / 6,
    camPos: new THREE.Vector3(-0.25, -18.5, 5.5),
    lookAt: new THREE.Vector3(-0.45, -18.5, -0.9),
    pinWorld: new THREE.Vector3(-2.05, -16.65, -0.9),
    pinTitle: 'SATURN · 9.58 AU',
    pinSub: 'Ø 116,460 KM · CASSINI RINGS',
  },
  {
    id: 'projects',
    progress: 3 / 6,
    camPos: new THREE.Vector3(0.25, -27.8, 5.05),
    lookAt: new THREE.Vector3(0.35, -27.8, -0.8),
    pinWorld: new THREE.Vector3(1.98, -25.9, -0.8),
    pinTitle: 'MARS · 1.52 AU',
    pinSub: 'Ø 6,779 KM · RED FRONTIER',
  },
  {
    id: 'intel',
    progress: 4 / 6,
    camPos: new THREE.Vector3(-0.25, -37.2, 5.55),
    lookAt: new THREE.Vector3(-0.45, -37.2, -0.9),
    pinWorld: new THREE.Vector3(-2.1, -35.15, -0.9),
    pinTitle: 'JUPITER · 5.20 AU',
    pinSub: 'Ø 139,820 KM · GREAT RED SPOT',
  },
  {
    id: 'future-tech',
    progress: 5 / 6,
    camPos: new THREE.Vector3(0.25, -46.5, 5.25),
    lookAt: new THREE.Vector3(0.35, -46.5, -0.8),
    pinWorld: new THREE.Vector3(2.35, -44.75, -0.8),
    pinTitle: 'URANUS · 19.20 AU',
    pinSub: 'Ø 50,724 KM · FUTURE TECH',
  },
  {
    id: 'contact',
    progress: 1.0,
    camPos: new THREE.Vector3(-0.2, -55.8, 5.25),
    lookAt: new THREE.Vector3(-0.35, -55.8, -0.8),
    pinWorld: new THREE.Vector3(-1.25, -53.95, -0.8),
    pinTitle: 'NEPTUNE · 30.07 AU',
    pinSub: 'Ø 49,244 KM · FINAL ORBIT',
  },
];

// Pre-allocated scratch vectors (ZERO garbage collection inside useFrame!)
const _tmpCam = new THREE.Vector3();
const _tmpLook = new THREE.Vector3();
const _tmpSunPos = new THREE.Vector3();
const _tmpPlanetCenter = new THREE.Vector3();
const _tmpPinProj = new THREE.Vector3();
const _inspectCam = new THREE.Vector3(0, 0, 6.2);
const _inspectLook = new THREE.Vector3(0, 0, 0);
const _pickRaycaster = new THREE.Raycaster();
const _pickNdc = new THREE.Vector2();
const _pickWorldPos = new THREE.Vector3();
const _pickClosest = new THREE.Vector3();
const _pickProj = new THREE.Vector3();

// ============================================================================
// REUSABLE SHADER-DRIVEN REALISTIC PLANET MESH
// ============================================================================
const ShaderPlanet = ({
  planet,
  radius,
  segments = 56,
  spinSpeed = 0.25,
  axialTilt = [0, 0, 0.1],
  atmoColor = '#F6CBD4',
  atmoStrength = 0.45,
  ring = null,
  hasClouds = false,
  moon = null,
  pointLightRef = null,
  directionalLight = [0.82, 0.36, 0.65],
  speedRef = null,
}) => {
  const groupRef = useRef();
  const sphereRef = useRef();
  const cloudRef = useRef();
  const moonPivotRef = useRef();
  const planetMatRef = useRef();
  const cloudMatRef = useRef();
  const ringMatRef = useRef();
  const atmoMatRef = useRef();

  const planetId = PLANET_IDS[planet] ?? 0;

  const uniforms = useMemo(
    () => ({
      uPlanetType: { value: planetId },
      uTime: { value: 0 },
      uLightPos: { value: new THREE.Vector3(...directionalLight) },
      uPointLight: { value: pointLightRef ? 1 : 0 },
      uAtmoColor: { value: new THREE.Color(atmoColor) },
      uAtmoStrength: { value: atmoStrength },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [planetId, atmoColor, atmoStrength]
  );

  const cloudUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uLightPos: { value: new THREE.Vector3(...directionalLight) },
      uPointLight: { value: pointLightRef ? 1 : 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const ringUniforms = useMemo(
    () =>
      ring
        ? {
            uInner: { value: radius * ring.inner },
            uOuter: { value: radius * ring.outer },
            uPlanetRadius: { value: radius },
            uPlanetCenter: { value: new THREE.Vector3() },
            uLightPos: { value: new THREE.Vector3(...directionalLight) },
            uPointLight: { value: pointLightRef ? 1 : 0 },
            uVariant: { value: ring.variant === 'saturn' ? 0 : ring.variant === 'uranus' ? 1 : 2 },
          }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ring, radius]
  );

  const atmoUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(atmoColor) },
      uLightPos: { value: new THREE.Vector3(...directionalLight) },
      uPointLight: { value: pointLightRef ? 1 : 0 },
      uIntensity: { value: atmoStrength * 1.15 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [atmoColor, atmoStrength]
  );

  const moonUniforms = useMemo(
    () =>
      moon
        ? {
            uPlanetType: { value: PLANET_IDS.moon },
            uTime: { value: 0 },
            uLightPos: { value: new THREE.Vector3(...directionalLight) },
            uPointLight: { value: pointLightRef ? 1 : 0 },
            uAtmoColor: { value: new THREE.Color('#DDE6F5') },
            uAtmoStrength: { value: 0.08 },
          }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [moon]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05) * (speedRef ? speedRef.current : 1);
    const elapsed = state.clock.elapsedTime;

    if (sphereRef.current) sphereRef.current.rotation.y += dt * spinSpeed;
    if (cloudRef.current) cloudRef.current.rotation.y += dt * (spinSpeed * 1.32);
    if (moonPivotRef.current) moonPivotRef.current.rotation.y += dt * (moon?.speed || 0.55);

    if (planetMatRef.current) {
      planetMatRef.current.uniforms.uTime.value = elapsed;
    }
    if (cloudMatRef.current) {
      cloudMatRef.current.uniforms.uTime.value = elapsed;
    }

    // Update live Sun world position for hero solar system point lighting
    if (pointLightRef?.current) {
      pointLightRef.current.getWorldPosition(_tmpSunPos);
      if (planetMatRef.current) planetMatRef.current.uniforms.uLightPos.value.copy(_tmpSunPos);
      if (cloudMatRef.current) cloudMatRef.current.uniforms.uLightPos.value.copy(_tmpSunPos);
      if (atmoMatRef.current) atmoMatRef.current.uniforms.uLightPos.value.copy(_tmpSunPos);
      if (ringMatRef.current) ringMatRef.current.uniforms.uLightPos.value.copy(_tmpSunPos);
      if (moonUniforms) moonUniforms.uLightPos.value.copy(_tmpSunPos);
    }

    if (ringMatRef.current && groupRef.current) {
      groupRef.current.getWorldPosition(_tmpPlanetCenter);
      ringMatRef.current.uniforms.uPlanetCenter.value.copy(_tmpPlanetCenter);
    }
  });

  return (
    <group ref={groupRef}>
      <group rotation={axialTilt}>
        {/* Main Planet Sphere */}
        <mesh ref={sphereRef}>
          <sphereGeometry args={[radius, segments, segments]} />
          <shaderMaterial
            ref={planetMatRef}
            vertexShader={COMMON_VERTEX}
            fragmentShader={PLANET_FRAGMENT}
            uniforms={uniforms}
          />
        </mesh>

        {/* Separate Drifting Volumetric Cloud Deck (Earth) */}
        {hasClouds && (
          <mesh ref={cloudRef} scale={1.018}>
            <sphereGeometry args={[radius, Math.max(32, segments - 8), Math.max(32, segments - 8)]} />
            <shaderMaterial
              ref={cloudMatRef}
              vertexShader={COMMON_VERTEX}
              fragmentShader={EARTH_CLOUDS_FRAGMENT}
              uniforms={cloudUniforms}
              transparent
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Rayleigh Fresnel Outer Atmosphere Glow (feathered volumetric halo) */}
        {atmoStrength > 0.05 && (
          <mesh scale={1.16}>
            <sphereGeometry args={[radius, 36, 36]} />
            <shaderMaterial
              ref={atmoMatRef}
              vertexShader={COMMON_VERTEX}
              fragmentShader={ATMO_FRAGMENT}
              uniforms={atmoUniforms}
              transparent
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Multi-band Planetary Rings with Real-Time Planet Shadow */}
        {ring && ringUniforms && (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[radius * ring.inner, radius * ring.outer, 128, 1]} />
            <shaderMaterial
              ref={ringMatRef}
              vertexShader={RING_VERTEX}
              fragmentShader={RING_FRAGMENT}
              uniforms={ringUniforms}
              transparent
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Orbiting Natural Moon */}
      {moon && moonUniforms && (
        <group ref={moonPivotRef} rotation={[0.16, 0, 0.1]}>
          <mesh position={[radius * moon.distance, 0, 0]}>
            <sphereGeometry args={[moon.radius, 28, 28]} />
            <shaderMaterial
              vertexShader={COMMON_VERTEX}
              fragmentShader={PLANET_FRAGMENT}
              uniforms={moonUniforms}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

// ============================================================================
// ORBITING PLANET INSIDE THE HERO 3D SOLAR SYSTEM (INTERACTIVE HOVER + CLICK!)
// ============================================================================
const OrbitingHeroPlanet = ({
  planet,
  orbitRadius,
  size,
  orbitSpeed,
  spinSpeed,
  initialAngle,
  axialTilt = [0, 0, 0.12],
  atmoColor,
  atmoStrength = 0.45,
  ring = null,
  hasClouds = false,
  moon = null,
  orbitTint = '#F6CBD4',
  sunRef,
  speedRef,
  registerBody,
  hoveredPlanetRef,
}) => {
  const orbitRef = useRef();
  const anchorRef = useRef();
  const orbitMatRef = useRef();
  const reticleRef = useRef();

  useEffect(() => {
    if (orbitRef.current) {
      orbitRef.current.rotation.y = initialAngle;
    }
  }, [initialAngle]);

  useEffect(() => {
    if (!registerBody) return undefined;
    return registerBody(planet, anchorRef, size);
  }, [registerBody, planet, size]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05) * (speedRef ? speedRef.current : 1);
    if (orbitRef.current) {
      orbitRef.current.rotation.y += dt * orbitSpeed;
    }
    const isHovered = hoveredPlanetRef?.current === planet;
    if (orbitMatRef.current) {
      const targetOp = isHovered ? 0.68 : 0.22;
      orbitMatRef.current.opacity = THREE.MathUtils.lerp(orbitMatRef.current.opacity, targetOp, 0.14);
    }
    if (anchorRef.current) {
      const targetScale = isHovered ? 1.18 : 1.0;
      const nextScale = THREE.MathUtils.lerp(anchorRef.current.scale.x, targetScale, 0.16);
      anchorRef.current.scale.setScalar(nextScale);
    }
    if (reticleRef.current) {
      reticleRef.current.visible = isHovered;
      if (isHovered) {
        reticleRef.current.quaternion.copy(state.camera.quaternion);
        reticleRef.current.rotation.z += state.clock.elapsedTime * 0.9;
      }
    }
  });

  return (
    <group>
      {/* Crisp Luminous Keplerian Orbital Track */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[orbitRadius, 0.0048, 8, 140]} />
        <meshBasicMaterial
          ref={orbitMatRef}
          color={orbitTint}
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <group ref={orbitRef}>
        <group ref={anchorRef} position={[orbitRadius, 0, 0]}>
          <ShaderPlanet
            planet={planet}
            radius={size}
            segments={36}
            spinSpeed={spinSpeed}
            axialTilt={axialTilt}
            atmoColor={atmoColor}
            atmoStrength={atmoStrength}
            ring={ring}
            hasClouds={hasClouds}
            moon={moon}
            pointLightRef={sunRef}
            speedRef={speedRef}
          />
          {/* Luminous Targeting Reticle Ring shown smoothly on planet hover */}
          <mesh ref={reticleRef} visible={false}>
            <ringGeometry args={[size * 1.42, size * 1.58, 48]} />
            <meshBasicMaterial
              color="#F6CBD4"
              transparent
              opacity={0.92}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};

// ============================================================================
// INSTANCED 3D ROCKY ASTEROID BELT (REAL TUMBLING 3D ROCKS!)
// ============================================================================
const InstancedAsteroidBelt = ({ inner = 2.86, outer = 3.24, count = 420, speedRef }) => {
  const meshRef = useRef();

  useEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const r = inner + Math.random() * (outer - inner);
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 0.18;
      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const s = 0.011 + Math.pow(Math.random(), 2.2) * 0.026;
      dummy.scale.set(s * (0.8 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.5), s);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [inner, outer, count]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * (speedRef ? speedRef.current : 1);
    if (meshRef.current) {
      meshRef.current.rotation.y += dt * 0.055;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#BFA892" roughness={0.92} metalness={0.1} />
    </instancedMesh>
  );
};

// ============================================================================
// HERO-INTEGRATED REALISTIC 3D SOLAR SYSTEM (SUN + 8 PLANETS + ASTEROID BELT)
// Supports real-time 3D hover targeting + click-to-open interior cutaway!
// ============================================================================
const HeroSolarSystem = ({
  speedRef,
  heroOrbitRef,
  scrollStateRef,
  pointerNdcRef,
  inspectedPlanet,
  onSelectPlanet,
  planetClickRef,
  hoverTooltipRef,
  hoverTitleRef,
  hoverSubRef,
  heroSurfaceRef,
  isDay = false,
}) => {
  const systemRef = useRef();
  const sunMeshRef = useRef();
  const sunMatRef = useRef();
  const sunReticleRef = useRef();
  const coronaInnerRef = useRef();
  const coronaOuterRef = useRef();
  const hitBodiesRef = useRef({});
  const hoveredPlanetRef = useRef(null);
  const lastHoverIdRef = useRef(null);
  const lastClickSeqRef = useRef(0);

  const sunUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const coronaInnerUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorInner: { value: new THREE.Color('#FFF2A6') },
      uColorOuter: { value: new THREE.Color('#FFD24C') },
      uIntensity: { value: 0.92 },
    }),
    []
  );
  const coronaOuterUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorInner: { value: new THREE.Color('#FF9B42') },
      uColorOuter: { value: new THREE.Color('#FF5C8D') },
      uIntensity: { value: 0.42 },
    }),
    []
  );

  // Register the Sun as clickable alongside the 8 planets
  const registerBody = useCallback((id, ref, size) => {
    const bodies = hitBodiesRef.current;
    bodies[id] = { ref, size };
    return () => {
      delete bodies[id];
    };
  }, []);

  useEffect(() => registerBody('sun', sunMeshRef, 0.94), [registerBody]);

  // Reusable zero-GC ray-sphere picker against Sun + all 8 orbiting planets
  const pickCelestialAtNdc = (ndcX, ndcY, camera) => {
    _pickNdc.set(ndcX, ndcY);
    _pickRaycaster.setFromCamera(_pickNdc, camera);
    const ray = _pickRaycaster.ray;
    const sysScale = systemRef.current ? systemRef.current.scale.x : 0.74;

    let bestId = null;
    let bestCamDist = Infinity;
    const bodies = hitBodiesRef.current;

    for (const key in bodies) {
      const entry = bodies[key];
      if (!entry?.ref?.current) continue;
      entry.ref.current.getWorldPosition(_pickWorldPos);
      // Generous hit-sphere radius so small inner planets (Mercury/Mars) are effortless to click!
      const worldR =
        key === 'sun'
          ? entry.size * sysScale * 0.96
          : Math.max(entry.size * sysScale * 1.75, 0.25);

      ray.closestPointToPoint(_pickWorldPos, _pickClosest);
      const perpDist = _pickClosest.distanceTo(_pickWorldPos);
      if (perpDist <= worldR) {
        const camDist = camera.position.distanceTo(_pickWorldPos);
        // Prefer smaller foreground planet over Sun if both intersect closely
        const priorityBias = key === 'sun' ? 0.45 : 0;
        if (camDist + priorityBias < bestCamDist) {
          bestCamDist = camDist + priorityBias;
          bestId = key;
        }
      }
    }
    return bestId;
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const isInspecting = Boolean(inspectedPlanet);
    const baseSpeed = speedRef ? speedRef.current : 1;
    // Gently slow solar system orbits into a tranquil cosmic backdrop while inspecting a planet's core
    const effectiveSpeed = isInspecting ? 0.08 : baseSpeed;

    if (sunMatRef.current) sunMatRef.current.uniforms.uTime.value = elapsed * Math.max(0.25, effectiveSpeed);
    if (coronaInnerRef.current) coronaInnerRef.current.uniforms.uTime.value = elapsed;
    if (coronaOuterRef.current) coronaOuterRef.current.uniforms.uTime.value = elapsed * 0.8;
    if (sunMeshRef.current) sunMeshRef.current.rotation.y += dt * 0.08 * effectiveSpeed;

    // Smoothly recede & cleanly hide the Hero Solar System while inspecting a full-view planet!
    if (systemRef.current) {
      const targetPosX = isInspecting ? 2.6 : 2.05;
      const targetPosY = isInspecting ? 0.08 : 0.08;
      const targetPosZ = isInspecting ? -18.0 : -1.35;
      const targetScale = isInspecting ? 0.01 : 0.74;
      const lerpF = 1 - Math.exp(-(isInspecting ? 9.5 : 6.5) * dt);

      systemRef.current.position.x = THREE.MathUtils.lerp(systemRef.current.position.x, targetPosX, lerpF);
      systemRef.current.position.y = THREE.MathUtils.lerp(systemRef.current.position.y, targetPosY, lerpF);
      systemRef.current.position.z = THREE.MathUtils.lerp(systemRef.current.position.z, targetPosZ, lerpF);
      const nextS = THREE.MathUtils.lerp(systemRef.current.scale.x, targetScale, lerpF);
      systemRef.current.scale.setScalar(nextS);
      systemRef.current.visible = !isInspecting || nextS > 0.05;

      if (heroOrbitRef?.current) {
        const targetRotX = 0.44 + heroOrbitRef.current.pitch;
        const targetRotY = heroOrbitRef.current.yaw;
        systemRef.current.rotation.x = THREE.MathUtils.lerp(systemRef.current.rotation.x, targetRotX, 0.08);
        systemRef.current.rotation.y = THREE.MathUtils.lerp(systemRef.current.rotation.y, targetRotY, 0.08);
      }
    }

    // Real-time hover & click picking ONLY while on Hero and not already inside the cutaway inspector
    const onHero = !scrollStateRef?.current || scrollStateRef.current.current < 0.09;
    if (!isInspecting && onHero) {
      // 1. Check incoming planet click event
      if (planetClickRef?.current && planetClickRef.current.seq !== lastClickSeqRef.current) {
        lastClickSeqRef.current = planetClickRef.current.seq;
        const hit = pickCelestialAtNdc(
          planetClickRef.current.ndcX,
          planetClickRef.current.ndcY,
          state.camera
        );
        if (hit && onSelectPlanet) {
          onSelectPlanet(hit);
        }
      }

      // 2. Live hover targeting + 3D projected tooltip
      const px = pointerNdcRef?.current?.x ?? 0;
      const py = pointerNdcRef?.current?.y ?? 0;
      const hoverId = pickCelestialAtNdc(px, py, state.camera);
      hoveredPlanetRef.current = hoverId;

      if (sunReticleRef.current) {
        const sunHover = hoverId === 'sun';
        sunReticleRef.current.visible = sunHover;
        if (sunHover) {
          sunReticleRef.current.quaternion.copy(state.camera.quaternion);
        }
      }

      if (heroSurfaceRef?.current) {
        heroSurfaceRef.current.style.cursor = hoverId ? 'pointer' : '';
      }

      if (hoverTooltipRef?.current) {
        if (hoverId && hitBodiesRef.current[hoverId]?.ref?.current) {
          hitBodiesRef.current[hoverId].ref.current.getWorldPosition(_pickWorldPos);
          _pickProj.copy(_pickWorldPos).project(state.camera);
          const halfW = state.size.width * 0.5;
          const halfH = state.size.height * 0.5;
          const sx = Math.max(90, Math.min(state.size.width - 210, _pickProj.x * halfW + halfW + 18));
          const sy = Math.max(92, Math.min(state.size.height - 110, -_pickProj.y * halfH + halfH - 22));
          hoverTooltipRef.current.style.opacity = '1';
          hoverTooltipRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;

          if (lastHoverIdRef.current !== hoverId) {
            lastHoverIdRef.current = hoverId;
            const info = PLANET_FOCUS_DATA[hoverId];
            if (info) {
              if (hoverTitleRef?.current) {
                hoverTitleRef.current.textContent = `${info.name.toUpperCase()} · ${info.distanceAu}`;
              }
              if (hoverSubRef?.current) {
                hoverSubRef.current.textContent = 'CLICK FOR FULL HD VIEW';
              }
            }
          }
        } else {
          hoverTooltipRef.current.style.opacity = '0';
          lastHoverIdRef.current = null;
        }
      }
    } else {
      hoveredPlanetRef.current = null;
      if (sunReticleRef.current) sunReticleRef.current.visible = false;
      if (hoverTooltipRef?.current) hoverTooltipRef.current.style.opacity = '0';
      if (heroSurfaceRef?.current) heroSurfaceRef.current.style.cursor = '';
    }
  });

  return (
    <group ref={systemRef} position={[2.05, 0.08, -1.35]} scale={0.74} rotation={[0.44, 0, -0.11]}>
      {/* Blazing Photorealistic Sun */}
      <mesh ref={sunMeshRef}>
        <sphereGeometry args={[0.94, 64, 64]} />
        <shaderMaterial
          ref={sunMatRef}
          vertexShader={COMMON_VERTEX}
          fragmentShader={SUN_FRAGMENT}
          uniforms={sunUniforms}
        />
      </mesh>

      {/* Sun Hover Targeting Reticle */}
      <mesh ref={sunReticleRef} visible={false}>
        <ringGeometry args={[1.08, 1.15, 64]} />
        <meshBasicMaterial
          color="#FFEAEE"
          transparent
          opacity={0.85}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Inner Candy-Gold Solar Corona (feathered volumetric bloom) */}
      <mesh scale={1.48}>
        <sphereGeometry args={[0.94, 48, 48]} />
        <shaderMaterial
          ref={coronaInnerRef}
          vertexShader={CORONA_VERTEX}
          fragmentShader={CORONA_FRAGMENT}
          uniforms={coronaInnerUniforms}
          transparent
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Outer Volumetric Solar Flare Aura */}
      <mesh scale={2.15}>
        <sphereGeometry args={[0.94, 36, 36]} />
        <shaderMaterial
          ref={coronaOuterRef}
          vertexShader={CORONA_VERTEX}
          fragmentShader={CORONA_FRAGMENT}
          uniforms={coronaOuterUniforms}
          transparent
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Real Point Light at Sun Core illuminating asteroid belt & planets */}
      <pointLight color="#FFF2CC" intensity={18} distance={26} decay={1.3} />

      {/* 1. Mercury */}
      <OrbitingHeroPlanet
        planet="mercury"
        orbitRadius={1.42}
        size={0.115}
        orbitSpeed={0.86}
        spinSpeed={0.28}
        initialAngle={0.9}
        atmoColor="#C4BEB4"
        atmoStrength={0.12}
        orbitTint={isDay ? '#592333' : '#F6CBD4'}
        sunRef={sunMeshRef}
        speedRef={speedRef}
        registerBody={registerBody}
        hoveredPlanetRef={hoveredPlanetRef}
      />

      {/* 2. Venus */}
      <OrbitingHeroPlanet
        planet="venus"
        orbitRadius={1.82}
        size={0.175}
        orbitSpeed={0.62}
        spinSpeed={-0.18}
        initialAngle={2.5}
        atmoColor="#FFE08C"
        atmoStrength={0.55}
        orbitTint={isDay ? '#6E1835' : '#FFEAEE'}
        sunRef={sunMeshRef}
        speedRef={speedRef}
        registerBody={registerBody}
        hoveredPlanetRef={hoveredPlanetRef}
      />

      {/* 3. Earth + Clouds + Night City Lights + Moon */}
      <OrbitingHeroPlanet
        planet="earth"
        orbitRadius={2.26}
        size={0.2}
        orbitSpeed={0.46}
        spinSpeed={0.75}
        initialAngle={4.3}
        axialTilt={[0.08, 0, 0.41]}
        atmoColor="#57B8FF"
        atmoStrength={0.65}
        hasClouds
        moon={{ radius: 0.055, distance: 2.05, speed: 1.5 }}
        orbitTint={isDay ? '#592333' : '#F1AABA'}
        sunRef={sunMeshRef}
        speedRef={speedRef}
        registerBody={registerBody}
        hoveredPlanetRef={hoveredPlanetRef}
      />

      {/* 4. Mars */}
      <OrbitingHeroPlanet
        planet="mars"
        orbitRadius={2.66}
        size={0.15}
        orbitSpeed={0.35}
        spinSpeed={0.65}
        initialAngle={5.6}
        axialTilt={[0.08, 0, 0.44]}
        atmoColor="#FF7A5A"
        atmoStrength={0.38}
        orbitTint={isDay ? '#6E1835' : '#EA89A2'}
        sunRef={sunMeshRef}
        speedRef={speedRef}
        registerBody={registerBody}
        hoveredPlanetRef={hoveredPlanetRef}
      />

      {/* 3D Instanced Rocky Asteroid Belt */}
      <InstancedAsteroidBelt inner={2.92} outer={3.26} count={380} speedRef={speedRef} />

      {/* 5. Jupiter */}
      <OrbitingHeroPlanet
        planet="jupiter"
        orbitRadius={3.78}
        size={0.45}
        orbitSpeed={0.22}
        spinSpeed={0.95}
        initialAngle={1.35}
        axialTilt={[0.04, 0, 0.05]}
        atmoColor="#FFAB73"
        atmoStrength={0.28}
        orbitTint={isDay ? '#592333' : '#F6CBD4'}
        sunRef={sunMeshRef}
        speedRef={speedRef}
        registerBody={registerBody}
        hoveredPlanetRef={hoveredPlanetRef}
      />

      {/* 6. Saturn + Real Shadowed Cassini Rings */}
      <OrbitingHeroPlanet
        planet="saturn"
        orbitRadius={4.78}
        size={0.36}
        orbitSpeed={0.155}
        spinSpeed={0.82}
        initialAngle={3.65}
        axialTilt={[0.24, 0, -0.46]}
        atmoColor="#FFE0B5"
        atmoStrength={0.32}
        ring={{ variant: 'saturn', inner: 1.32, outer: 2.34 }}
        orbitTint={isDay ? '#6E1835' : '#F1AABA'}
        sunRef={sunMeshRef}
        speedRef={speedRef}
        registerBody={registerBody}
        hoveredPlanetRef={hoveredPlanetRef}
      />

      {/* 7. Uranus (98° axial tilt + vertical ice ring) */}
      <OrbitingHeroPlanet
        planet="uranus"
        orbitRadius={5.64}
        size={0.24}
        orbitSpeed={0.11}
        spinSpeed={-0.6}
        initialAngle={5.1}
        axialTilt={[0.1, 0, 1.48]}
        atmoColor="#5CF4E0"
        atmoStrength={0.48}
        ring={{ variant: 'uranus', inner: 1.38, outer: 1.76 }}
        orbitTint={isDay ? '#592333' : '#FFEAEE'}
        sunRef={sunMeshRef}
        speedRef={speedRef}
        registerBody={registerBody}
        hoveredPlanetRef={hoveredPlanetRef}
      />

      {/* 8. Neptune + Adams Ring */}
      <OrbitingHeroPlanet
        planet="neptune"
        orbitRadius={6.34}
        size={0.235}
        orbitSpeed={0.088}
        spinSpeed={0.62}
        initialAngle={2.2}
        axialTilt={[0.12, 0, 0.48]}
        atmoColor="#769CFF"
        atmoStrength={0.58}
        ring={{ variant: 'neptune', inner: 1.4, outer: 1.74 }}
        orbitTint={isDay ? '#6E1835' : '#EA89A2'}
        sunRef={sunMeshRef}
        speedRef={speedRef}
        registerBody={registerBody}
        hoveredPlanetRef={hoveredPlanetRef}
      />
    </group>
  );
};

// ============================================================================
// CLOSE-UP STATION PLANET WITH SUBTLE ORBITAL FLOAT & TELEMETRY RING
// ============================================================================
const StationPlanet = ({
  position,
  planet,
  radius,
  axialTilt,
  atmoColor,
  atmoStrength,
  ring = null,
  hasClouds = false,
  moon = null,
  spinSpeed = 0.14,
  lightDir = [0.8, 0.35, 0.65],
  orbitalHaloColor = '#F6CBD4',
}) => {
  const floatRef = useRef();

  useFrame((state) => {
    if (floatRef.current) {
      floatRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.7 + position[1]) * 0.14;
    }
  });

  return (
    <group ref={floatRef} position={position}>
      <ShaderPlanet
        planet={planet}
        radius={radius}
        segments={64}
        spinSpeed={spinSpeed}
        axialTilt={axialTilt}
        atmoColor={atmoColor}
        atmoStrength={atmoStrength}
        ring={ring}
        hasClouds={hasClouds}
        moon={moon}
        directionalLight={lightDir}
      />

      {/* Ultra-delicate eightythree-style astronomical wireframe coordinate ring around each station planet */}
      <mesh rotation={[Math.PI / 2.25, 0.18, 0.12]}>
        <torusGeometry args={[radius * (ring ? 2.55 : 1.52), 0.004, 8, 128]} />
        <meshBasicMaterial
          color={orbitalHaloColor}
          transparent
          opacity={0.2}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

// ============================================================================
// HERO OPENING 3D BEVELED CUBE ASSEMBLY -> HOLD & GLINT -> 3D FLIP REVEAL INTO "ANAS LATHEEF"
// - Camera-view-plane-locked orthogonal voxel grid matching rendered "ANAS" & "LATHEEF"
//   down to sub-pixel precision on initial load, mouse parallax, resize, and click-replay!
// - Cubes fly in from dramatic 3D Z-depth spinning on 3 axes (270° -> 0°), locking flush
//   into a razor-sharp 3D metallic/glass cube sculpture of "ANAS LATHEEF"
// - Frame-locked left-to-right 90° 3D cube flip-dissolve reveals razor-sharp ALL CAPS text!
// ============================================================================
const MAX_CUBES = 1350;
const _bDummy = new THREE.Object3D();
const _bCamPos = new THREE.Vector3();
const _bCamRight = new THREE.Vector3();
const _bCamUp = new THREE.Vector3();
const _bCamFwd = new THREE.Vector3();
const _bLocalEuler = new THREE.Euler();
const _bLocalQuat = new THREE.Quaternion();

function createCubeIntroPool() {
  let seed = 551923;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const arr = [];
  for (let i = 0; i < MAX_CUBES; i++) {
    // Dramatic 3D perspective launch scatter in camera-relative NDC & depth offsets
    const ang = rand() * Math.PI * 2;
    const dist = 0.42 + rand() * 0.92;
    arr.push({
      sxNdc: -0.45 + Math.cos(ang) * dist * 1.05,
      syNdc: 0.06 + Math.sin(ang) * dist * 0.85,
      startDepthOff: -1.45 + rand() * 3.6,
      ndcX: 0,
      ndcY: 0,
      normX: 0,
      normY: 0,
      active: false,
      // Starting 3D tumble angles (smoothly unwind to exact 0,0,0 screen-flush lock!)
      rotX0: (rand() < 0.5 ? 1 : -1) * (Math.PI * 1.2 + rand() * Math.PI * 1.4),
      rotY0: (rand() < 0.5 ? 1 : -1) * (Math.PI * 1.4 + rand() * Math.PI * 1.4),
      rotZ0: (rand() < 0.5 ? 1 : -1) * (Math.PI * 0.6 + rand() * Math.PI * 0.9),
      jitterDelay: rand() * 0.14,
      tint: rand(),
    });
  }
  return arr;
}

const TemryshBubbleField3D = ({
  scrollStateRef,
  bubblePulseRef,
  letterTargetsRef,
  revealElRef,
  hidden = false,
}) => {
  const meshRef = useRef();
  const geoRef = useRef();
  const matRef = useRef();
  const cubesRef = useRef(null);
  const flashArrayRef = useRef(null);
  const tintArrayRef = useRef(null);
  const activeCountRef = useRef(0);
  const startClockRef = useRef(null);
  const targetsBoundVersionRef = useRef(-1);
  const lastPulseRef = useRef(0);
  const lightPosRef = useRef(new THREE.Vector3(-4.2, 1.1, 2.3));

  const cubeUniforms = useMemo(
    () => ({
      uLightPos: { value: new THREE.Vector3(-4.2, 1.1, 2.3) },
      uTime: { value: 0 },
    }),
    []
  );

  // Attach per-instance aFlash & aTint attributes cleanly once geometry mounts
  useEffect(() => {
    if (!geoRef.current) return;
    if (!cubesRef.current) cubesRef.current = createCubeIntroPool();

    const flashArr = new Float32Array(MAX_CUBES);
    const tintArr = new Float32Array(MAX_CUBES);
    for (let i = 0; i < MAX_CUBES; i++) {
      tintArr[i] = cubesRef.current[i].tint;
    }
    flashArrayRef.current = flashArr;
    tintArrayRef.current = tintArr;
    geoRef.current.setAttribute('aFlash', new THREE.InstancedBufferAttribute(flashArr, 1));
    geoRef.current.setAttribute('aTint', new THREE.InstancedBufferAttribute(tintArr, 1));
  }, []);

  useFrame((state) => {
    if (!cubesRef.current) {
      cubesRef.current = createCubeIntroPool();
    }
    const cubes = cubesRef.current;
    const now = state.clock.elapsedTime;

    // Replay full 3D cube spin-lock & flip-reveal whenever user clicks "ANAS LATHEEF"
    if (bubblePulseRef?.current && bubblePulseRef.current.count !== lastPulseRef.current) {
      lastPulseRef.current = bubblePulseRef.current.count;
      startClockRef.current = now;
      targetsBoundVersionRef.current = -1;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Bind latest screen-space NDC glyph points whenever fonts/layout update
    const targetData = letterTargetsRef?.current;
    if (targetData && targetData.points.length > 0 && targetsBoundVersionRef.current !== targetData.version) {
      targetsBoundVersionRef.current = targetData.version;
      const pts = targetData.points;
      const count = Math.min(MAX_CUBES, pts.length);
      activeCountRef.current = count;
      for (let i = 0; i < MAX_CUBES; i++) {
        const c = cubes[i];
        if (i < count) {
          const pt = pts[i];
          c.ndcX = pt.ndcX;
          c.ndcY = pt.ndcY;
          c.normX = pt.normX;
          c.normY = pt.normY;
          c.active = true;
        } else {
          c.active = false;
        }
      }
      if (startClockRef.current === null) {
        startClockRef.current = now;
      }
    }

    // Wait until glyph targets have been sampled on initial load before starting the clock
    if (hidden || prefersReduced || scrollStateRef.current.current > 0.16) {
      if (meshRef.current) meshRef.current.visible = false;
      if (revealElRef?.current) {
        revealElRef.current.style.clipPath = 'inset(-8% -8% -8% -8%)';
        revealElRef.current.style.opacity = '1';
      }
      return;
    }

    const activeCount = activeCountRef.current;
    if (activeCount === 0 || startClockRef.current === null) {
      if (meshRef.current) meshRef.current.visible = false;
      return;
    }

    const elapsed = now - startClockRef.current;
    if (elapsed > 3.15) {
      if (meshRef.current) meshRef.current.visible = false;
      if (revealElRef?.current) {
        revealElRef.current.style.clipPath = 'inset(-8% -8% -8% -8%)';
        revealElRef.current.style.opacity = '1';
      }
      return;
    }

    if (meshRef.current) meshRef.current.visible = true;

    // 2. Read live camera view-plane basis (already updated this frame by UniverseCameraRig!)
    //    Projecting directly onto a camera-parallel plane guarantees 100% sub-pixel 1:1 lock
    //    with the HTML <h1> regardless of mouse parallax, camera lookAt angle, or screen aspect!
    const cam = state.camera;
    _bCamPos.setFromMatrixPosition(cam.matrixWorld);
    _bCamRight.setFromMatrixColumn(cam.matrixWorld, 0).normalize();
    _bCamUp.setFromMatrixColumn(cam.matrixWorld, 1).normalize();
    _bCamFwd.setFromMatrixColumn(cam.matrixWorld, 2).multiplyScalar(-1).normalize();

    const depth = 4.2;
    const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov) * 0.5) * depth;
    const halfW = halfH * cam.aspect;
    const cellWorld = Math.max(
      0.018,
      Math.min(0.095, (targetData?.cellNdcH || 0.018) * halfH)
    );
    const baseSize = cellWorld * 0.94;

    // 3. Phase-locked timeline:
    //    0.00s - 1.48s : Cubes sweep from 3D space spinning (270°->0°) and snap-lock flush into "ANAS LATHEEF"
    //    1.48s - 1.92s : Heroic gleaming 3D cube sculpture hold while studio key light sweeps across the facets
    //    1.92s - 2.90s : Column-locked 90° 3D cube flip-out morphing directly into the solid crisp HTML letters!
    const flipWave = (elapsed - 1.92) / 0.84;
    const clipRevealPct = Math.max(0, Math.min(1, flipWave - 0.04));

    if (revealElRef?.current) {
      if (clipRevealPct <= 0.001) {
        revealElRef.current.style.opacity = '0';
        revealElRef.current.style.clipPath = 'inset(-8% 100% -8% -8%)';
      } else if (clipRevealPct >= 0.999) {
        revealElRef.current.style.opacity = '1';
        revealElRef.current.style.clipPath = 'inset(-8% -8% -8% -8%)';
      } else {
        revealElRef.current.style.opacity = '1';
        const rightInset = ((1 - clipRevealPct) * 100).toFixed(2);
        revealElRef.current.style.clipPath = `inset(-8% ${rightInset}% -8% -8%)`;
      }
    }

    // Sweeping studio light locked across the actual h1 NDC span in front of the cube plane
    const sweepT = Math.max(0, Math.min(1, (elapsed - 0.3) / 2.35));
    const smoothSweep = sweepT * sweepT * (3 - 2 * sweepT);
    const lightNdcX = THREE.MathUtils.lerp(
      (targetData?.minNdcX ?? -0.92) - 0.08,
      (targetData?.maxNdcX ?? -0.25) + 0.08,
      smoothSweep
    );
    const lightNdcY = (targetData?.centerNdcY ?? 0.1) + Math.sin(smoothSweep * Math.PI) * 0.14;
    const lightDepth = depth - 0.85;
    lightPosRef.current.set(
      _bCamPos.x + _bCamFwd.x * lightDepth + _bCamRight.x * (lightNdcX * halfW) + _bCamUp.x * (lightNdcY * halfH),
      _bCamPos.y + _bCamFwd.y * lightDepth + _bCamRight.y * (lightNdcX * halfW) + _bCamUp.y * (lightNdcY * halfH),
      _bCamPos.z + _bCamFwd.z * lightDepth + _bCamRight.z * (lightNdcX * halfW) + _bCamUp.z * (lightNdcY * halfH)
    );

    if (matRef.current) {
      matRef.current.uniforms.uLightPos.value.copy(lightPosRef.current);
      matRef.current.uniforms.uTime.value = now;
    }

    // 4. Update every active 3D cube matrix in exact camera-parallel screen space
    const mesh = meshRef.current;
    const flashArr = flashArrayRef.current;
    if (!mesh) return;

    const basePlaneX = _bCamPos.x + _bCamFwd.x * depth;
    const basePlaneY = _bCamPos.y + _bCamFwd.y * depth;
    const basePlaneZ = _bCamPos.z + _bCamFwd.z * depth;

    for (let i = 0; i < MAX_CUBES; i++) {
      const c = cubes[i];
      if (!c.active) {
        _bDummy.position.set(0, 0, -50);
        _bDummy.scale.setScalar(0);
        _bDummy.updateMatrix();
        mesh.setMatrixAt(i, _bDummy.matrix);
        continue;
      }

      // Diagonal left-to-right staggered arrival (0.0s .. 1.44s)
      const arriveDelay = c.normX * 0.32 + c.normY * 0.08 + c.jitterDelay;
      const arriveT = Math.max(0, Math.min(1, (elapsed - arriveDelay) / 1.0));
      const easeIn = 1 - Math.pow(1 - arriveT, 4);

      const curNdcX = THREE.MathUtils.lerp(c.sxNdc, c.ndcX, easeIn);
      const curNdcY = THREE.MathUtils.lerp(c.syNdc, c.ndcY, easeIn);
      let depthOffset = c.startDepthOff * (1 - easeIn);

      // Smooth 3D rotation unwinding to exact (0, 0, 0) screen-flush alignment
      let rx = c.rotX0 * (1 - easeIn);
      let ry = c.rotY0 * (1 - easeIn);
      const rz = c.rotZ0 * (1 - easeIn);

      let flashVal =
        arriveT > 0.82 && arriveT < 1.0 ? Math.sin(((arriveT - 0.82) / 0.18) * Math.PI) * 0.65 : 0;

      // Subtle breathing depth ripple along camera forward axis during sculpture hold
      if (arriveT >= 1.0 && flipWave < 0.02) {
        depthOffset -= Math.sin(elapsed * 5.0 - c.normX * 6.5) * 0.015;
      }

      let sxScale = baseSize * (0.45 + 0.55 * easeIn);
      let syScale = sxScale;
      let szScale = baseSize * (1.2 - 0.32 * easeIn);

      // Column-locked 90° Y-flip wave synchronized to the HTML clip-path edge
      const waveDist = flipWave - c.normX;
      if (waveDist > -0.07) {
        if (waveDist < 0.0) {
          const pre = (waveDist + 0.07) / 0.07;
          flashVal = Math.max(flashVal, pre * 1.1);
          depthOffset -= pre * 0.045;
        } else {
          const flipT = Math.min(1, waveDist / 0.12);
          const smoothFlip = flipT * flipT * (3 - 2 * flipT);
          ry += smoothFlip * (Math.PI * 0.58);
          rx += smoothFlip * 0.22;
          depthOffset -= Math.sin(smoothFlip * Math.PI) * 0.07;
          const shrink = Math.max(0, 1 - smoothFlip);
          sxScale *= shrink;
          syScale *= shrink;
          szScale *= shrink;
          flashVal = Math.max(0, (1 - flipT) * 1.15);
        }
      }

      if (flashArr) flashArr[i] = flashVal;

      const rxOff = curNdcX * halfW;
      const ryOff = curNdcY * halfH;
      _bDummy.position.set(
        basePlaneX + _bCamRight.x * rxOff + _bCamUp.x * ryOff + _bCamFwd.x * depthOffset,
        basePlaneY + _bCamRight.y * rxOff + _bCamUp.y * ryOff + _bCamFwd.y * depthOffset,
        basePlaneZ + _bCamRight.z * rxOff + _bCamUp.z * ryOff + _bCamFwd.z * depthOffset
      );
      _bLocalEuler.set(rx, ry, rz);
      _bLocalQuat.setFromEuler(_bLocalEuler);
      _bDummy.quaternion.copy(cam.quaternion).multiply(_bLocalQuat);
      _bDummy.scale.set(sxScale, syScale, szScale);
      _bDummy.updateMatrix();
      mesh.setMatrixAt(i, _bDummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (geoRef.current?.attributes?.aFlash) {
      geoRef.current.attributes.aFlash.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Precision 3D Beveled Metallic/Glass Cubes assembling into ANAS LATHEEF & flipping cleanly into crisp typography */}
      <instancedMesh ref={meshRef} args={[null, null, MAX_CUBES]} frustumCulled={false}>
        <boxGeometry ref={geoRef} args={[1, 1, 1]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={CUBE_ASSEMBLY_VERTEX}
          fragmentShader={CUBE_ASSEMBLY_FRAGMENT}
          uniforms={cubeUniforms}
        />
      </instancedMesh>
    </group>
  );
};

// ============================================================================
// PRIORITY-FIRST CAMERA CHOREOGRAPHY & 3D CALLOUT PIN RIG
// Mounted FIRST inside ElementalUniverse so state.camera & matrixWorld are 100%
// up-to-date before HeroSolarSystem, TemryshBubbleField3D, and PlanetFocus3D run!
// ============================================================================
const UniverseCameraRig = ({
  scrollStateRef,
  pointerNdcRef,
  pinElementRef,
  pinTitleRef,
  pinSubRef,
  inspectedPlanet,
  starfieldRef,
  candyDustRef,
  isDay = false,
}) => {
  const lastPinIdxRef = useRef(-1);
  const inspectSpringRef = useRef({ x: 0, v: 0 });
  const fovReturnSpringRef = useRef({ x: 46, v: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (starfieldRef?.current) starfieldRef.current.rotation.y += dt * 0.012;
    if (candyDustRef?.current) {
      candyDustRef.current.rotation.y -= dt * 0.008;
      candyDustRef.current.visible = !inspectedPlanet && !isDay;
    }

    const ss = scrollStateRef.current;
    const prev = ss.current;
    const ease = 1 - Math.exp(-7.2 * dt);
    ss.current += (ss.target - ss.current) * ease;
    if (Math.abs(ss.target - ss.current) < 0.00005) ss.current = ss.target;

    const rawVel = Math.abs(ss.current - prev) / Math.max(dt, 0.008);
    ss.velocity = THREE.MathUtils.lerp(ss.velocity, Math.min(1, rawVel * 2.2), 0.14);

    const totalSegs = UNIVERSE_STATIONS.length - 1;
    const scaled = Math.max(0, Math.min(1, ss.current)) * totalSegs;
    const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
    const localT = scaled - segIdx;
    const smoothT = localT * localT * (3 - 2 * localT);

    const a = UNIVERSE_STATIONS[segIdx];
    const b = UNIVERSE_STATIONS[segIdx + 1];

    _tmpCam.lerpVectors(a.camPos, b.camPos, smoothT);
    _tmpLook.lerpVectors(a.lookAt, b.lookAt, smoothT);

    const transitArc = Math.sin(localT * Math.PI);
    _tmpCam.z += transitArc * 1.65;
    _tmpCam.x += transitArc * (segIdx % 2 === 0 ? -0.45 : 0.45);

    const targetInspect = inspectedPlanet ? 1 : 0;
    const ib = THREE.MathUtils.clamp(
      stepSpring(inspectSpringRef.current, targetInspect, 8.8, dt),
      0,
      1
    );

    if (!inspectedPlanet) {
      if (Math.abs(state.camera.fov - 46) > 0.02) {
        fovReturnSpringRef.current.x = state.camera.fov;
        const nextFov = stepSpring(fovReturnSpringRef.current, 46, 9.2, dt);
        state.camera.fov = nextFov;
        state.camera.updateProjectionMatrix();
      }
    } else {
      fovReturnSpringRef.current.x = state.camera.fov;
      fovReturnSpringRef.current.v = 0;
    }

    const px = pointerNdcRef?.current?.x || 0;
    const py = pointerNdcRef?.current?.y || 0;
    const parallaxScale = 1 - ib;
    _tmpCam.x += px * 0.42 * parallaxScale;
    _tmpCam.y += py * 0.26 * parallaxScale;

    if (ib > 0.001) {
      _tmpCam.lerp(_inspectCam, ib);
      _tmpLook.lerp(_inspectLook, ib);
    }

    state.camera.position.copy(_tmpCam);
    state.camera.lookAt(_tmpLook);
    state.camera.updateMatrixWorld(true);

    // Project active planet's 3D callout pin strictly inside the planet's own screen half (zero text collisions!)
    if (pinElementRef?.current) {
      const nearestIdx = Math.round(scaled);
      const distFromStation = Math.abs(scaled - nearestIdx);
      const allowPin = !inspectedPlanet && state.size.width >= 1024 && nearestIdx !== 0;
      const pinOpacity = allowPin ? Math.max(0, 1 - distFromStation * 3.2) : 0;
      const st = UNIVERSE_STATIONS[nearestIdx];

      if (pinOpacity > 0.02 && st) {
        _tmpPinProj.copy(st.pinWorld).project(state.camera);
        const w = state.size.width;
        const h = state.size.height;
        const halfW = w * 0.5;
        const halfH = h * 0.5;
        const rawX = _tmpPinProj.x * halfW + halfW;
        const rawY = -_tmpPinProj.y * halfH + halfH;

        const planetOnRight = nearestIdx === 1 || nearestIdx === 3;
        const minX = planetOnRight ? w * 0.55 : Math.max(40, w * 0.05);
        const maxX = planetOnRight ? w - 252 : Math.max(minX + 10, w * 0.44 - 244);
        const minY = 124;
        const maxY = h - 135;

        const sx = Math.max(minX, Math.min(maxX, rawX));
        const sy = Math.max(minY, Math.min(maxY, rawY));

        pinElementRef.current.style.opacity = pinOpacity.toFixed(3);
        pinElementRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;

        if (lastPinIdxRef.current !== nearestIdx) {
          lastPinIdxRef.current = nearestIdx;
          if (pinTitleRef?.current) pinTitleRef.current.textContent = st.pinTitle;
          if (pinSubRef?.current) pinSubRef.current.textContent = st.pinSub;
        }
      } else {
        pinElementRef.current.style.opacity = '0';
      }
    }
  });

  return null;
};

// ============================================================================
// DUAL SKYDOME: REAL DAYLIGHT SKY BLUE + SUNLIT CLOUDS (DAY)
//               8K MILKY WAY & OUTER SPACE (NIGHT)
// ============================================================================
const MILKY_WAY_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vDir;
varying vec3 vWorldDir;
void main() {
  vUv = uv;
  vDir = normalize(position);
  vWorldDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const MILKY_WAY_FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform float uHasMap;
uniform float uExposure;
uniform float uNightTint;
uniform float uDayMix;
uniform float uTime;
varying vec2 vUv;
varying vec3 vDir;
varying vec3 vWorldDir;

float skyHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float skyNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(skyHash(i + vec2(0.0, 0.0)), skyHash(i + vec2(1.0, 0.0)), u.x),
    mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float skyFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * skyNoise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 nightCol = vec3(0.008, 0.012, 0.032);
  if (uDayMix < 0.999) {
    vec3 dir = normalize(vDir);
    float band = exp(-pow(dir.y * 3.8, 2.0));
    if (uHasMap > 0.5) {
      vec3 texLinear = texture2D(uMap, vUv).rgb;
      float rawLuma = dot(texLinear, vec3(0.2126, 0.7152, 0.0722));
      float cleanMask = smoothstep(0.0028, 0.042, rawLuma);
      vec3 starClouds = texLinear * cleanMask;
      vec3 lifted = pow(max(starClouds, vec3(0.0)), vec3(0.86)) * uExposure;
      float luma = dot(lifted, vec3(0.2126, 0.7152, 0.0722));
      vec3 rich = mix(vec3(luma), lifted, 1.24);
      float coreGlow = exp(-pow(dir.y * 4.2, 2.0)) * exp(-pow(abs(dir.x - 0.85) * 1.4, 2.0));
      rich += mix(vec3(0.010, 0.014, 0.028), vec3(0.042, 0.028, 0.018), coreGlow) * band * 0.45 * uExposure;
      vec3 mapped = rich / (vec3(1.0) + rich * 0.35);
      vec3 vacuum = mix(vec3(0.0005, 0.0008, 0.0022), vec3(0.0024, 0.0006, 0.0014), uNightTint);
      nightCol = pow(max(mapped + vacuum, vec3(0.0)), vec3(1.0 / 2.2));
    } else {
      nightCol = vec3(0.008, 0.012, 0.032) + vec3(0.045, 0.052, 0.085) * band;
    }
  }

  vec3 dayCol = vec3(0.557, 0.784, 0.961);
  if (uDayMix > 0.001) {
    vec3 wDir = normalize(vWorldDir);
    float elev = clamp(wDir.y, -0.35, 1.0);

    // Physical clear-day Rayleigh zenith-to-horizon sky blue gradient
    vec3 cHorizon = vec3(0.839, 0.933, 0.992); // #D6EEFD
    vec3 cLower   = vec3(0.635, 0.831, 0.973); // #A2D4F8
    vec3 cMid     = vec3(0.482, 0.753, 0.953); // #7BC0F3
    vec3 cZenith  = vec3(0.329, 0.631, 0.902); // #54A1E6

    vec3 sky = mix(cHorizon, cLower, smoothstep(-0.08, 0.16, elev));
    sky = mix(sky, cMid, smoothstep(0.16, 0.48, elev));
    sky = mix(sky, cZenith, smoothstep(0.48, 0.92, elev));

    // Warm sunlit Mie atmospheric scatter & soft horizon haze
    vec3 sunDir = normalize(vec3(0.52, 0.42, -0.74));
    float sunDot = max(dot(wDir, sunDir), 0.0);
    sky += pow(sunDot, 5.0) * vec3(0.14, 0.13, 0.10);
    sky += exp(-abs(wDir.y) * 5.5) * vec3(0.08, 0.09, 0.10);

    // Gentle, sunlit drifting cumulus/cirrus clouds in upper atmosphere
    vec2 cloudUv = wDir.xz / (max(wDir.y, 0.06) + 0.32);
    cloudUv = cloudUv * 1.15 + vec2(uTime * 0.0045, uTime * 0.0018);
    float n1 = skyFbm(cloudUv);
    float n2 = skyFbm(cloudUv * 2.1 + vec2(3.4, -1.7) + uTime * 0.002);
    float density = smoothstep(0.49, 0.78, n1 * 0.72 + n2 * 0.28);
    float cloudBand = smoothstep(0.01, 0.22, wDir.y) * smoothstep(0.92, 0.38, wDir.y);
    float cloudAlpha = density * cloudBand * 0.62;

    float litShift = smoothstep(0.35, 0.80, n1 + sunDot * 0.18);
    vec3 cloudShadow = vec3(0.76, 0.88, 0.98);
    vec3 cloudLit = vec3(0.99, 0.995, 1.0);
    vec3 cloudCol = mix(cloudShadow, cloudLit, litShift);

    dayCol = clamp(mix(sky, cloudCol, cloudAlpha), 0.0, 1.0);
  }

  gl_FragColor = vec4(mix(nightCol, dayCol, uDayMix), 1.0);
}
`;

const DUMMY_SPACE_TEX = (() => {
  const data = new Uint8Array([2, 3, 8, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.needsUpdate = true;
  return tex;
})();

const MilkyWaySkydome = ({ isDay = true }) => {
  const domeRef = useRef();
  const matRef = useRef();
  const { gl } = useThree();

  const uniforms = useMemo(
    () => ({
      uMap: { value: DUMMY_SPACE_TEX },
      uHasMap: { value: 0 },
      uExposure: { value: 1.18 },
      uNightTint: { value: 0.06 },
      uDayMix: { value: isDay ? 1.0 : 0.0 },
      uTime: { value: 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    let alive = true;
    let loadedTex = null;
    const loader = new THREE.TextureLoader();
    const maxAniso = gl?.capabilities?.getMaxAnisotropy?.() || 8;

    loader.load(
      '/textures/space/8k_stars_milky_way.jpg',
      (tex) => {
        if (!alive) {
          tex.dispose();
          return;
        }
        loadedTex = tex;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = Math.min(8, maxAniso);
        tex.needsUpdate = true;

        if (matRef.current) {
          matRef.current.uniforms.uMap.value = tex;
          matRef.current.uniforms.uHasMap.value = 1;
        }
      },
      undefined,
      () => {
        // Keep fallback outer-space gradient if texture fails to load
      }
    );

    return () => {
      alive = false;
      if (loadedTex) loadedTex.dispose();
    };
  }, [gl]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (domeRef.current) {
      domeRef.current.position.copy(state.camera.position);
      if (!isDay) domeRef.current.rotation.y += dt * 0.0022;
    }
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += dt;
      const targetDay = isDay ? 1.0 : 0.0;
      matRef.current.uniforms.uDayMix.value = THREE.MathUtils.lerp(
        matRef.current.uniforms.uDayMix.value,
        targetDay,
        Math.min(1, dt * 4.5)
      );
    }
  });

  // Align u=0.5 galactic core (+X local) directly into -Z camera sightline,
  // tilted diagonally across the sky for natural wide-field Milky Way composition.
  return (
    <mesh
      ref={domeRef}
      rotation={[0.14, Math.PI / 2, 0.44]}
      renderOrder={-10}
      frustumCulled={false}
    >
      <sphereGeometry args={[140, 64, 48]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={MILKY_WAY_VERTEX}
        fragmentShader={MILKY_WAY_FRAGMENT}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        depthTest={true}
        fog={false}
      />
    </mesh>
  );
};

// ============================================================================
// MAIN ELEMENTAL UNIVERSE — CONTINUOUS 3D STAGE + SMOOTH CAMERA + 3D PINS
// ============================================================================
export const ElementalUniverse = ({
  scrollStateRef,
  solarSpeedRef,
  heroOrbitRef,
  pointerNdcRef,
  bubblePulseRef,
  letterTargetsRef,
  revealElRef,
  pinElementRef,
  pinTitleRef,
  pinSubRef,
  inspectedPlanet = null,
  onSelectPlanet,
  planetClickRef,
  hoverTooltipRef,
  hoverTitleRef,
  hoverSubRef,
  heroSurfaceRef,
  transitionMetaRef,
  focusOrbitRef,
  focusZoomRef,
  focusLightRef,
  autoSpinRef,
  themeMode = 'night',
}) => {
  const isDay = themeMode === 'day';
  const starfieldRef = useRef();
  const candyDustRef = useRef();

  // Rich astronomical spectral starfield + subtle candy-gold stardust (pure deterministic PRNG)
  const { starPos, starCol, dustPos, dustCol } = useMemo(() => {
    let seed = 421337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const count = 5200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const spectral = [
      new THREE.Color('#CFE4FF'), // O/B blue-white giant
      new THREE.Color('#E6F0FF'), // A-type white-blue star
      new THREE.Color('#FFFFFF'), // Pure white star
      new THREE.Color('#FFF6E5'), // F/G solar star
      new THREE.Color('#FFE4C4'), // K-type warm amber dwarf
      new THREE.Color('#FFD4B0'), // M-type soft orange star
    ];

    for (let i = 0; i < count; i++) {
      const r = 5.0 + rand() * 34;
      const theta = rand() * Math.PI * 2;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = 8 - rand() * 76;
      pos[i * 3 + 2] = Math.sin(theta) * r - 8;

      const c = spectral[Math.floor(rand() * spectral.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const dCount = 520;
    const dPos = new Float32Array(dCount * 3);
    const dCol = new Float32Array(dCount * 3);
    const candyNebula = [
      new THREE.Color('#F6CBD4'),
      new THREE.Color('#EA89A2'),
      new THREE.Color('#6E3B49'),
      new THREE.Color('#FFEAEE'),
      new THREE.Color('#F1AABA'),
      new THREE.Color('#F6CBD4'),
      new THREE.Color('#2DC92A'),
    ];
    for (let i = 0; i < dCount; i++) {
      dPos[i * 3] = (rand() - 0.5) * 22;
      dPos[i * 3 + 1] = 4 - rand() * 70;
      dPos[i * 3 + 2] = -2 - rand() * 14;
      const c = candyNebula[i % candyNebula.length];
      dCol[i * 3] = c.r;
      dCol[i * 3 + 1] = c.g;
      dCol[i * 3 + 2] = c.b;
    }

    return { starPos: pos, starCol: col, dustPos: dPos, dustCol: dCol };
  }, []);

  return (
    <group>
      {/* Runs FIRST every frame so state.camera & matrixWorld are exact for all sibling 3D systems */}
      <UniverseCameraRig
        scrollStateRef={scrollStateRef}
        pointerNdcRef={pointerNdcRef}
        pinElementRef={pinElementRef}
        pinTitleRef={pinTitleRef}
        pinSubRef={pinSubRef}
        inspectedPlanet={inspectedPlanet}
        starfieldRef={starfieldRef}
        candyDustRef={candyDustRef}
        isDay={isDay}
      />

      {/* Dual Skydome: Real Daylight Sky Blue + Clouds (Day) / 8K Milky Way (Night) */}
      <MilkyWaySkydome isDay={isDay} />

      <fog key={isDay ? 'fog-day' : 'fog-night'} attach="fog" args={[isDay ? '#B8E0FC' : '#020206', 32, 92]} />

      {/* Natural daylight fill in Day view, moody space light in Night view */}
      <ambientLight intensity={isDay ? 0.78 : 0.28} color={isDay ? '#EDF6FF' : '#FFE8EE'} />
      <directionalLight position={[8, 6, 8]} intensity={isDay ? 2.25 : 1.6} color={isDay ? '#FFFDF8' : '#FFF1F4'} />

      {/* 3D Astronomical Spectral Parallax Starfield (Night Milky Way view only) */}
      <Points
        ref={starfieldRef}
        visible={!isDay}
        positions={starPos}
        colors={starCol}
        stride={3}
        frustumCulled={false}
      >
        <PointMaterial
          transparent
          vertexColors
          size={0.068}
          sizeAttenuation
          depthWrite={false}
          fog={false}
          blending={THREE.AdditiveBlending}
          opacity={0.85}
        />
      </Points>

      {/* Subtle Cosmic Stardust (Night Milky Way view only) */}
      <Points ref={candyDustRef} visible={!isDay} positions={dustPos} colors={dustCol} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          vertexColors
          size={0.14}
          sizeAttenuation
          depthWrite={false}
          fog={false}
          blending={THREE.AdditiveBlending}
          opacity={0.22}
        />
      </Points>

      {/* STATION 01 (HERO): INTEGRATED HYPER-REALISTIC 3D SOLAR SYSTEM + OPENING 3D ATOMIC CRYSTALLIZATION */}
      <HeroSolarSystem
        speedRef={solarSpeedRef}
        heroOrbitRef={heroOrbitRef}
        scrollStateRef={scrollStateRef}
        pointerNdcRef={pointerNdcRef}
        inspectedPlanet={inspectedPlanet}
        onSelectPlanet={onSelectPlanet}
        planetClickRef={planetClickRef}
        hoverTooltipRef={hoverTooltipRef}
        hoverTitleRef={hoverTitleRef}
        hoverSubRef={hoverSubRef}
        heroSurfaceRef={heroSurfaceRef}
        isDay={isDay}
      />
      <TemryshBubbleField3D
        scrollStateRef={scrollStateRef}
        bubblePulseRef={bubblePulseRef}
        letterTargetsRef={letterTargetsRef}
        revealElRef={revealElRef}
        hidden={Boolean(inspectedPlanet)}
      />

      {/* FULL-VIEW ULTRA-HD 4K/2K 3D PLANET INSPECTOR STAGE */}
      {inspectedPlanet && (
        <PlanetFocus3D
          key={inspectedPlanet}
          planetId={inspectedPlanet}
          transitionMetaRef={transitionMetaRef}
          focusOrbitRef={focusOrbitRef}
          focusZoomRef={focusZoomRef}
          focusLightRef={focusLightRef}
          autoSpinRef={autoSpinRef}
        />
      )}

      {/* STATION 02 (ABOUT): CLOSE-UP EARTH + DRIFTING CLOUDS + NIGHT CITY LIGHTS + MOON */}
      <StationPlanet
        position={[1.95, -9.2, -0.8]}
        planet="earth"
        radius={1.52}
        axialTilt={[0.14, 0, 0.41]}
        atmoColor="#57B8FF"
        atmoStrength={0.78}
        hasClouds
        spinSpeed={0.11}
        lightDir={[0.78, 0.34, 0.56]}
        orbitalHaloColor={isDay ? '#592333' : '#FFEAEE'}
        moon={{ radius: 0.31, distance: 1.92, speed: 0.38 }}
      />

      {/* STATION 03 (SKILLS): CLOSE-UP SATURN + REAL SHADOWED CASSINI RINGS */}
      <StationPlanet
        position={[-2.05, -18.5, -0.9]}
        planet="saturn"
        radius={1.36}
        axialTilt={[0.38, 0, -0.34]}
        atmoColor="#FFE0B5"
        atmoStrength={0.44}
        ring={{ variant: 'saturn', inner: 1.32, outer: 2.38 }}
        spinSpeed={0.15}
        lightDir={[-0.72, 0.42, 0.62]}
        orbitalHaloColor={isDay ? '#6E1835' : '#F1AABA'}
      />

      {/* STATION 04 (PROJECTS): CLOSE-UP MARS + CRATERED TERRAIN + PHOBOS */}
      <StationPlanet
        position={[1.98, -27.8, -0.8]}
        planet="mars"
        radius={1.48}
        axialTilt={[0.18, 0, 0.44]}
        atmoColor="#FF6E6B"
        atmoStrength={0.46}
        spinSpeed={0.13}
        lightDir={[0.82, 0.32, 0.54]}
        orbitalHaloColor={isDay ? '#6E1835' : '#EA89A2'}
        moon={{ radius: 0.16, distance: 1.82, speed: 0.68 }}
      />

      {/* STATION 05 (GLOBAL INTEL): CLOSE-UP JUPITER + GREAT RED SPOT + EUROPA */}
      <StationPlanet
        position={[-2.1, -37.2, -0.9]}
        planet="jupiter"
        radius={1.62}
        axialTilt={[0.08, 0, -0.06]}
        atmoColor="#FFAB73"
        atmoStrength={0.34}
        spinSpeed={0.19}
        lightDir={[-0.76, 0.35, 0.62]}
        orbitalHaloColor={isDay ? '#592333' : '#F6CBD4'}
        moon={{ radius: 0.22, distance: 1.85, speed: 0.52 }}
      />

      {/* STATION 06 (FUTURE TECH): CLOSE-UP URANUS + AXIAL RINGS + TITANIA */}
      <StationPlanet
        position={[2.12, -46.5, -0.8]}
        planet="uranus"
        radius={1.38}
        axialTilt={[0.26, 0, 1.48]}
        atmoColor="#8CEAFF"
        atmoStrength={0.62}
        ring={{ variant: 'uranus', inner: 1.38, outer: 1.98 }}
        spinSpeed={0.14}
        lightDir={[0.78, 0.36, 0.58]}
        orbitalHaloColor={isDay ? '#6E1835' : '#F1AABA'}
        moon={{ radius: 0.18, distance: 1.95, speed: 0.48 }}
      />

      {/* STATION 07 (CONTACT): CLOSE-UP NEPTUNE + METHANE STREAKS + ADAMS RING + TRITON */}
      <StationPlanet
        position={[-1.85, -55.8, -0.8]}
        planet="neptune"
        radius={1.48}
        axialTilt={[0.32, 0, 0.46]}
        atmoColor="#8C7BFF"
        atmoStrength={0.72}
        ring={{ variant: 'neptune', inner: 1.4, outer: 1.92 }}
        spinSpeed={0.16}
        lightDir={[-0.7, 0.38, 0.66]}
        orbitalHaloColor={isDay ? '#6E1835' : '#EA89A2'}
        moon={{ radius: 0.2, distance: 2.02, speed: -0.45 }}
      />
    </group>
  );
};
