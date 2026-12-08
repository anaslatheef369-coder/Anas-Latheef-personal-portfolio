import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';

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

// 6. STUDIO-GRADE CRISP 3D GLASS/CRYSTAL ATOMIC SPHERES SHADER (OPAQUE, ZERO Z-SORT BLOTCHES!)
const TEMRYSH_BUBBLE_VERTEX = /* glsl */ `
attribute float aFlash;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying float vFlash;

void main() {
  vFlash = aFlash;
  mat4 instMat = modelMatrix * instanceMatrix;
  vec4 wp = instMat * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(instMat) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const TEMRYSH_BUBBLE_FRAGMENT = /* glsl */ `
uniform vec3 uLightPos;
uniform float uTime;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying float vFlash;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  vec3 R = reflect(-V, N);

  vec3 Lvec = uLightPos - vWorldPos;
  float dist = length(Lvec);
  vec3 L = Lvec / max(dist, 0.0001);

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float ndl = max(dot(N, L), 0.0);
  float fresnel = pow(1.0 - ndv, 2.8);

  // Studio environment reflection (overhead cool softbox + warm horizon bounce for gem-like crispness)
  vec3 keyDir = normalize(vec3(-0.35, 0.72, 0.60));
  vec3 rimDir = normalize(vec3(0.65, -0.25, 0.72));
  float keySpec = pow(max(dot(R, keyDir), 0.0), 96.0);
  float rimSpec = pow(max(dot(R, rimDir), 0.0), 42.0);
  float lampSpec = pow(max(dot(R, L), 0.0), 72.0);

  // Smooth sweeping lamp attenuation across the assembling 3D letters
  float atten = 1.0 / (1.0 + 0.55 * dist * dist + 0.12 * dist * dist * dist);
  float nearHeat = smoothstep(0.18, 0.78, atten);
  float wrapDiff = clamp((dot(N, L) + 0.45) / 1.45, 0.0, 1.0);

  // Rich glossy obsidian-sapphire dark glass base (razor-sharp contrast against space)
  vec3 baseGlass = mix(vec3(0.025, 0.045, 0.095), vec3(0.085, 0.165, 0.300), 0.5 + 0.5 * N.y);

  // Iridescent thin-film candy palette: Aqua -> Candy Blue -> Coral-Orange -> Candy Gold
  vec3 aquaRim   = vec3(0.32, 0.98, 0.88);
  vec3 skyBlue   = vec3(0.34, 0.72, 1.00);
  vec3 coralGlow = vec3(1.00, 0.44, 0.28);
  vec3 candyGold = vec3(1.00, 0.84, 0.38);

  vec3 thinFilm = mix(aquaRim, skyBlue, smoothstep(0.06, 0.32, ndv));
  thinFilm = mix(thinFilm, mix(coralGlow, candyGold, 0.35), smoothstep(0.34, 0.76, ndv) * (0.45 + 0.55 * nearHeat));

  // Crisp glossy diffuse & subsurface glow
  vec3 bodyLit = thinFilm * (0.28 + 0.68 * wrapDiff) * (0.42 + atten * 0.95);

  // Sharp glass Fresnel rim + pinpoint studio specular glints
  vec3 rimLight = mix(skyBlue, aquaRim, 0.55 + 0.45 * nearHeat) * fresnel * (0.65 + atten * 0.95);
  vec3 specGlints = vec3(0.95, 0.99, 1.0) * (keySpec * 1.45 + lampSpec * (0.75 + atten * 1.15))
                  + coralGlow * rimSpec * 0.45;

  // Crystallization flash right on the leading edge of the reveal sweep
  vec3 flashCol = mix(aquaRim, vec3(1.0, 0.98, 0.92), 0.6) * vFlash * 1.35;

  vec3 col = baseGlass + bodyLit + rimLight + specGlints + flashCol;
  // Clean ACES-like highlight roll-off so spheres sparkle like precision glass beads without muddying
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

// 6 Stations matching App.jsx & PlanetNav.jsx
// Alternating composition: Hero (Solar right), Earth (right), Saturn (left), Mars (right), Jupiter (left), Neptune (left-center)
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
    progress: 0.2,
    camPos: new THREE.Vector3(0.25, -9.2, 5.15),
    lookAt: new THREE.Vector3(0.35, -9.2, -0.8),
    pinWorld: new THREE.Vector3(1.95, -7.25, -0.8),
    pinTitle: 'EARTH · 1.00 AU',
    pinSub: 'Ø 12,742 KM · HABITABLE ZONE',
  },
  {
    id: 'skills',
    progress: 0.4,
    camPos: new THREE.Vector3(-0.25, -18.5, 5.5),
    lookAt: new THREE.Vector3(-0.45, -18.5, -0.9),
    pinWorld: new THREE.Vector3(-2.05, -16.65, -0.9),
    pinTitle: 'SATURN · 9.58 AU',
    pinSub: 'Ø 116,460 KM · CASSINI RINGS',
  },
  {
    id: 'projects',
    progress: 0.6,
    camPos: new THREE.Vector3(0.25, -27.8, 5.05),
    lookAt: new THREE.Vector3(0.35, -27.8, -0.8),
    pinWorld: new THREE.Vector3(1.98, -25.9, -0.8),
    pinTitle: 'MARS · 1.52 AU',
    pinSub: 'Ø 6,779 KM · RED FRONTIER',
  },
  {
    id: 'articles',
    progress: 0.8,
    camPos: new THREE.Vector3(-0.25, -37.2, 5.55),
    lookAt: new THREE.Vector3(-0.45, -37.2, -0.9),
    pinWorld: new THREE.Vector3(-2.1, -35.15, -0.9),
    pinTitle: 'JUPITER · 5.20 AU',
    pinSub: 'Ø 139,820 KM · GREAT RED SPOT',
  },
  {
    id: 'contact',
    progress: 1.0,
    camPos: new THREE.Vector3(-0.2, -46.5, 5.25),
    lookAt: new THREE.Vector3(-0.35, -46.5, -0.8),
    pinWorld: new THREE.Vector3(-1.25, -44.65, -0.8),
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

// ============================================================================
// REUSABLE SHADER-DRIVEN REALISTIC PLANET MESH
// ============================================================================
const ShaderPlanet = ({
  planet,
  radius,
  segments = 56,
  spinSpeed = 0.25,
  axialTilt = [0, 0, 0.1],
  atmoColor = '#FFD24C',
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
// ORBITING PLANET INSIDE THE HERO 3D SOLAR SYSTEM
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
  orbitTint = '#FFD24C',
  sunRef,
  speedRef,
}) => {
  const orbitRef = useRef();

  useEffect(() => {
    if (orbitRef.current) {
      orbitRef.current.rotation.y = initialAngle;
    }
  }, [initialAngle]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * (speedRef ? speedRef.current : 1);
    if (orbitRef.current) {
      orbitRef.current.rotation.y += dt * orbitSpeed;
    }
  });

  return (
    <group>
      {/* Crisp Luminous Keplerian Orbital Track */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[orbitRadius, 0.0045, 8, 140]} />
        <meshBasicMaterial
          color={orbitTint}
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <group ref={orbitRef}>
        <group position={[orbitRadius, 0, 0]}>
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
// ============================================================================
const HeroSolarSystem = ({ speedRef, heroOrbitRef }) => {
  const systemRef = useRef();
  const sunMeshRef = useRef();
  const sunMatRef = useRef();
  const coronaInnerRef = useRef();
  const coronaOuterRef = useRef();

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

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const speed = speedRef ? speedRef.current : 1;

    if (sunMatRef.current) sunMatRef.current.uniforms.uTime.value = elapsed * Math.max(0.25, speed);
    if (coronaInnerRef.current) coronaInnerRef.current.uniforms.uTime.value = elapsed;
    if (coronaOuterRef.current) coronaOuterRef.current.uniforms.uTime.value = elapsed * 0.8;
    if (sunMeshRef.current) sunMeshRef.current.rotation.y += dt * 0.08 * speed;

    // Smooth inertia drag-to-orbit directly inside the Hero (never captures scroll wheel!)
    if (systemRef.current && heroOrbitRef?.current) {
      const targetRotX = 0.44 + heroOrbitRef.current.pitch;
      const targetRotY = heroOrbitRef.current.yaw;
      systemRef.current.rotation.x = THREE.MathUtils.lerp(systemRef.current.rotation.x, targetRotX, 0.08);
      systemRef.current.rotation.y = THREE.MathUtils.lerp(systemRef.current.rotation.y, targetRotY, 0.08);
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
        orbitTint="#FFD24C"
        sunRef={sunMeshRef}
        speedRef={speedRef}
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
        orbitTint="#FFD24C"
        sunRef={sunMeshRef}
        speedRef={speedRef}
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
        orbitTint="#57B8FF"
        sunRef={sunMeshRef}
        speedRef={speedRef}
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
        orbitTint="#FF5C8D"
        sunRef={sunMeshRef}
        speedRef={speedRef}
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
        orbitTint="#FF8C42"
        sunRef={sunMeshRef}
        speedRef={speedRef}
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
        atmoColor="#FFD24C"
        atmoStrength={0.32}
        ring={{ variant: 'saturn', inner: 1.32, outer: 2.34 }}
        orbitTint="#FFD24C"
        sunRef={sunMeshRef}
        speedRef={speedRef}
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
        atmoColor="#38F2D6"
        atmoStrength={0.48}
        ring={{ variant: 'uranus', inner: 1.38, outer: 1.76 }}
        orbitTint="#38F2D6"
        sunRef={sunMeshRef}
        speedRef={speedRef}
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
        orbitTint="#9B87FF"
        sunRef={sunMeshRef}
        speedRef={speedRef}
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
  orbitalHaloColor = '#FFD24C',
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
// HERO OPENING 3D STUDIO-CRISP ATOMIC SPREAD -> LETTER-BY-LETTER COMBINE ->
// FRAME-LOCKED LEFT-TO-RIGHT CLIP-PATH CRYSTALLIZATION INTO "ANAS LATHEEF"
// - 1,100 high-resolution OPAQUE 3D glass/crystal micro-spheres (zero muddy alpha blotches!)
// - Zero flat white billboard glare; pure per-pixel studio softbox + iridescent rim shading
// - Frame-locked clip-path wipe reveals razor-sharp unblurred "ANAS LATHEEF" as each atom vanishes
// ============================================================================
const BUBBLE_COUNT = 1100;
const _bDummy = new THREE.Object3D();
const _bUnproj = new THREE.Vector3();
const _bRayDir = new THREE.Vector3();

function createAtomicIntroPool() {
  let seed = 884217;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const arr = [];
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    // Crisp 3D wide orbital spread across the Hero space
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const spreadR = 2.2 + rand() * 3.8;

    const sx = -2.0 + Math.sin(phi) * Math.cos(theta) * spreadR * 1.15;
    const sy = 0.72 + Math.cos(phi) * spreadR * 0.78;
    const sz = 1.0 + Math.sin(phi) * Math.sin(theta) * spreadR * 0.68;

    arr.push({
      sx,
      sy,
      sz,
      tx: -2.2,
      ty: 0.7,
      tz: 1.15,
      normX: 0, // 0..1 across "ANAS LATHEEF" width for left-to-right assembly & crystallization wave
      // Precision gem-crisp atomic sphere radius (tight enough to form razor-sharp letter strokes!)
      radius: 0.017 + Math.pow(rand(), 1.5) * 0.019,
      jitterDelay: rand() * 0.14,
      swirlSign: rand() < 0.5 ? 1 : -1,
      swirlAmp: 0.24 + rand() * 0.48,
      phase: rand() * Math.PI * 2,
    });
  }
  return arr;
}

const TemryshBubbleField3D = ({ scrollStateRef, bubblePulseRef, letterTargetsRef, revealElRef }) => {
  const meshRef = useRef();
  const geoRef = useRef();
  const matRef = useRef();
  const spheresRef = useRef(null);
  const flashArrayRef = useRef(null);
  const startClockRef = useRef(null);
  const targetsBoundVersionRef = useRef(-1);
  const lastPulseRef = useRef(0);
  const lightPosRef = useRef(new THREE.Vector3(-4.0, 1.0, 2.1));

  const bubbleUniforms = useMemo(
    () => ({
      uLightPos: { value: new THREE.Vector3(-4.0, 1.0, 2.1) },
      uTime: { value: 0 },
    }),
    []
  );

  // Attach per-instance aFlash attribute cleanly once geometry mounts
  useEffect(() => {
    if (!geoRef.current) return;
    const arr = new Float32Array(BUBBLE_COUNT);
    flashArrayRef.current = arr;
    geoRef.current.setAttribute('aFlash', new THREE.InstancedBufferAttribute(arr, 1));
  }, []);

  useFrame((state) => {
    if (!spheresRef.current) {
      spheresRef.current = createAtomicIntroPool();
    }
    const spheres = spheresRef.current;

    const now = state.clock.elapsedTime;
    if (startClockRef.current === null) {
      startClockRef.current = now;
    }

    // Replay crisp spread -> combine -> crystallize wave whenever user clicks "ANAS LATHEEF"
    if (bubblePulseRef?.current && bubblePulseRef.current.count !== lastPulseRef.current) {
      lastPulseRef.current = bubblePulseRef.current.count;
      startClockRef.current = now;
      targetsBoundVersionRef.current = -1;
    }

    const elapsed = now - startClockRef.current;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Completely finished OR scrolled past Hero -> hide all atoms, keep crisp typography 100% revealed!
    if (prefersReduced || scrollStateRef.current.current > 0.16 || elapsed > 2.75) {
      if (meshRef.current) meshRef.current.visible = false;
      if (revealElRef?.current) {
        revealElRef.current.style.clipPath = 'inset(-8% -8% -8% -8%)';
        revealElRef.current.style.opacity = '1';
      }
      return;
    }

    // 2. Unproject exact high-density NDC letter stroke points of "ANAS" & "LATHEEF" into 3D space
    const targetData = letterTargetsRef?.current;
    if (targetData && targetData.points.length > 0 && targetsBoundVersionRef.current !== targetData.version) {
      targetsBoundVersionRef.current = targetData.version;
      const pts = targetData.points;
      const camPos = state.camera.position;
      const targetPlaneZ = 1.15;

      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const pt = pts[i % pts.length];
        _bUnproj.set(pt.ndcX, pt.ndcY, 0.5).unproject(state.camera);
        _bRayDir.copy(_bUnproj).sub(camPos).normalize();
        const distT = (targetPlaneZ - camPos.z) / (_bRayDir.z || -1);
        const s = spheres[i];
        s.tx = camPos.x + _bRayDir.x * distT;
        s.ty = camPos.y + _bRayDir.y * distT;
        s.tz = targetPlaneZ + ((i % 5) - 2) * 0.012;
        s.normX = pt.normX; // 0 (left of A/L) -> 1 (right of F)
      }
    }

    if (meshRef.current) meshRef.current.visible = true;

    // 3. Frame-locked left-to-right crystallization wavefront (1.62s -> 2.52s)
    // Wave moves from -0.10 to +1.15 across the horizontal span of "ANAS LATHEEF"
    const waveProgress = (elapsed - 1.62) / 0.86;
    const clipRevealPct = Math.max(0, Math.min(1, waveProgress));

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

    // Smooth virtual studio point light tracking the assembling & crystallizing wavefront (no flat glare plane!)
    const lightT = Math.max(0, Math.min(1, elapsed / 2.45));
    const smoothLight = lightT * lightT * (3 - 2 * lightT);
    lightPosRef.current.set(
      THREE.MathUtils.lerp(-4.2, -0.35, smoothLight),
      0.95 + Math.sin(smoothLight * Math.PI) * 0.4,
      2.15
    );

    if (matRef.current) {
      matRef.current.uniforms.uLightPos.value.copy(lightPosRef.current);
      matRef.current.uniforms.uTime.value = now;
    }

    // 4. Update all 1,100 precision 3D glass atomic spheres (spread -> crisp letter assembly -> wave dissolve)
    const mesh = meshRef.current;
    const flashArr = flashArrayRef.current;
    if (!mesh) return;

    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const s = spheres[i];

      // Staggered left-to-right magnetic assembly (letters A -> S and L -> F lock crisply in order!)
      const startDelay = s.normX * 0.32 + s.jitterDelay;
      const rawT = Math.max(0, Math.min(1, (elapsed - startDelay) / 1.12));

      // Silky Quintic Out-Back-free precision ease (zero sloppy wobble, crisp magnetic snap!)
      const ease = 1 - Math.pow(1 - rawT, 4);

      const arc = Math.sin(rawT * Math.PI);
      const swirlX = Math.cos(elapsed * 2.8 + s.phase) * s.swirlAmp * arc * s.swirlSign;
      const swirlY = Math.sin(elapsed * 2.6 + s.phase) * s.swirlAmp * 0.65 * arc;
      const swirlZ = Math.sin(rawT * Math.PI) * 0.55 * s.swirlSign;

      const px = THREE.MathUtils.lerp(s.sx, s.tx, ease) + swirlX;
      const py = THREE.MathUtils.lerp(s.sy, s.ty, ease) + swirlY;
      const pz = THREE.MathUtils.lerp(s.sz, s.tz, ease) + swirlZ;

      // Exact frame-locked wave dissolve: right as the clip-path sweep crosses s.normX, flash & scale cleanly to 0!
      const waveDist = waveProgress - s.normX;
      let scaleMult = 1.0;
      let flashVal = 0.0;

      if (waveDist > -0.08) {
        // Brief diamond glint right before crystallizing into solid typography
        if (waveDist < 0.04) {
          const g = (waveDist + 0.08) / 0.12;
          flashVal = g;
          scaleMult = 1.0 + g * 0.22;
        } else {
          // Crisp shrink to 0 right behind the clip-path frontier
          const shrinkT = Math.min(1, (waveDist - 0.04) / 0.16);
          const smoothShrink = shrinkT * shrinkT * (3 - 2 * shrinkT);
          scaleMult = Math.max(0, (1 - smoothShrink) * 1.22);
          flashVal = Math.max(0, 1 - shrinkT * 1.4);
        }
      }

      if (flashArr) flashArr[i] = flashVal;

      _bDummy.position.set(px, py, pz);
      _bDummy.scale.setScalar(s.radius * scaleMult);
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
      {/* 1,100 Opaque High-Resolution 3D Studio-Lit Glass Atomic Spheres (zero alpha-sort blur!) */}
      <instancedMesh ref={meshRef} args={[null, null, BUBBLE_COUNT]} frustumCulled={false}>
        <sphereGeometry ref={geoRef} args={[1, 28, 28]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={TEMRYSH_BUBBLE_VERTEX}
          fragmentShader={TEMRYSH_BUBBLE_FRAGMENT}
          uniforms={bubbleUniforms}
        />
      </instancedMesh>
    </group>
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
}) => {
  const starfieldRef = useRef();
  const candyDustRef = useRef();
  const lastPinIdxRef = useRef(-1);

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
      new THREE.Color('#FFFBF5'),
      new THREE.Color('#FFF0A6'), // Candy Gold Star
      new THREE.Color('#FFD24C'), // Rich Candy Gold
      new THREE.Color('#CDE6FF'), // Blue-white O/B star
      new THREE.Color('#FFC6D8'), // Soft Candy Rose dwarf
      new THREE.Color('#A8E8FF'), // Candy Aqua star
    ];

    for (let i = 0; i < count; i++) {
      const r = 5.0 + rand() * 34;
      const theta = rand() * Math.PI * 2;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = 8 - rand() * 64;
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
      new THREE.Color('#FFD24C'),
      new THREE.Color('#FF8C42'),
      new THREE.Color('#FF5C8D'),
      new THREE.Color('#38F2D6'),
      new THREE.Color('#9B87FF'),
    ];
    for (let i = 0; i < dCount; i++) {
      dPos[i * 3] = (rand() - 0.5) * 22;
      dPos[i * 3 + 1] = 4 - rand() * 58;
      dPos[i * 3 + 2] = -2 - rand() * 14;
      const c = candyNebula[i % candyNebula.length];
      dCol[i * 3] = c.r;
      dCol[i * 3 + 1] = c.g;
      dCol[i * 3 + 2] = c.b;
    }

    return { starPos: pos, starCol: col, dustPos: dPos, dustCol: dCol };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (starfieldRef.current) starfieldRef.current.rotation.y += dt * 0.012;
    if (candyDustRef.current) candyDustRef.current.rotation.y -= dt * 0.008;

    const ss = scrollStateRef.current;
    // Frame-rate independent smooth damping between native scroll target and 3D camera
    const prev = ss.current;
    const ease = 1 - Math.exp(-7.2 * dt);
    ss.current += (ss.target - ss.current) * ease;
    if (Math.abs(ss.target - ss.current) < 0.00005) ss.current = ss.target;

    // Instantaneous smoothed orbital warp speed for HUD telemetry
    const rawVel = Math.abs(ss.current - prev) / Math.max(dt, 0.008);
    ss.velocity = THREE.MathUtils.lerp(ss.velocity, Math.min(1, rawVel * 2.2), 0.14);

    // Piecewise smoothstep camera interpolation across the 6 planetary stations
    const totalSegs = UNIVERSE_STATIONS.length - 1;
    const scaled = Math.max(0, Math.min(1, ss.current)) * totalSegs;
    const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
    const localT = scaled - segIdx;
    // Smooth S-curve dwell near each planet & breezy warp through mid-transit!
    const smoothT = localT * localT * (3 - 2 * localT);

    const a = UNIVERSE_STATIONS[segIdx];
    const b = UNIVERSE_STATIONS[segIdx + 1];

    _tmpCam.lerpVectors(a.camPos, b.camPos, smoothT);
    _tmpLook.lerpVectors(a.lookAt, b.lookAt, smoothT);

    // Subtle cinematic Z pull-out arc during interplanetary flight
    const transitArc = Math.sin(localT * Math.PI);
    _tmpCam.z += transitArc * 1.65;
    _tmpCam.x += transitArc * (segIdx % 2 === 0 ? -0.45 : 0.45);

    // Gentle pointer parallax (eightythree-design.de feel, zero state updates)
    const px = pointerNdcRef?.current?.x || 0;
    const py = pointerNdcRef?.current?.y || 0;
    _tmpCam.x += px * 0.42;
    _tmpCam.y += py * 0.26;

    state.camera.position.copy(_tmpCam);
    state.camera.lookAt(_tmpLook);

    // Project active planet's 3D callout pin into screen-space DOM without React re-renders (hidden on Hero for clean unobstructed view)
    if (pinElementRef?.current) {
      const nearestIdx = Math.round(scaled);
      const distFromStation = Math.abs(scaled - nearestIdx);
      const pinOpacity = nearestIdx === 0 ? 0 : Math.max(0, 1 - distFromStation * 3.2);
      const st = UNIVERSE_STATIONS[nearestIdx];

      if (pinOpacity > 0.02 && st) {
        _tmpPinProj.copy(st.pinWorld).project(state.camera);
        const halfW = state.size.width * 0.5;
        const halfH = state.size.height * 0.5;
        const sx = Math.max(96, Math.min(state.size.width - 230, _tmpPinProj.x * halfW + halfW));
        const sy = Math.max(108, Math.min(state.size.height - 130, -_tmpPinProj.y * halfH + halfH));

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

  return (
    <group>
      <fog attach="fog" args={['#07050E', 14, 48]} />

      {/* Subtle ambient + warm solar fill for 3D instanced asteroid belt */}
      <ambientLight intensity={0.28} color="#DCE6FF" />
      <directionalLight position={[8, 6, 8]} intensity={1.6} color="#FFF4D6" />

      {/* Crisp Deep-Space Spectral Starfield */}
      <Points ref={starfieldRef} positions={starPos} colors={starCol} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          vertexColors
          size={0.072}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.9}
        />
      </Points>

      {/* Soft Candy-Golden & Candy Nebula Stardust */}
      <Points ref={candyDustRef} positions={dustPos} colors={dustCol} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          vertexColors
          size={0.14}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.34}
        />
      </Points>

      {/* STATION 01 (HERO): INTEGRATED HYPER-REALISTIC 3D SOLAR SYSTEM + OPENING 3D ATOMIC CRYSTALLIZATION */}
      <HeroSolarSystem speedRef={solarSpeedRef} heroOrbitRef={heroOrbitRef} />
      <TemryshBubbleField3D
        scrollStateRef={scrollStateRef}
        bubblePulseRef={bubblePulseRef}
        letterTargetsRef={letterTargetsRef}
        revealElRef={revealElRef}
      />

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
        orbitalHaloColor="#57B8FF"
        moon={{ radius: 0.31, distance: 1.92, speed: 0.38 }}
      />

      {/* STATION 03 (SKILLS): CLOSE-UP SATURN + REAL SHADOWED CASSINI RINGS */}
      <StationPlanet
        position={[-2.05, -18.5, -0.9]}
        planet="saturn"
        radius={1.36}
        axialTilt={[0.38, 0, -0.34]}
        atmoColor="#FFD24C"
        atmoStrength={0.44}
        ring={{ variant: 'saturn', inner: 1.32, outer: 2.38 }}
        spinSpeed={0.15}
        lightDir={[-0.72, 0.42, 0.62]}
        orbitalHaloColor="#FFD24C"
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
        orbitalHaloColor="#FF5C8D"
        moon={{ radius: 0.16, distance: 1.82, speed: 0.68 }}
      />

      {/* STATION 05 (ARTICLES): CLOSE-UP JUPITER + GREAT RED SPOT + EUROPA */}
      <StationPlanet
        position={[-2.1, -37.2, -0.9]}
        planet="jupiter"
        radius={1.62}
        axialTilt={[0.08, 0, -0.06]}
        atmoColor="#FFAB73"
        atmoStrength={0.34}
        spinSpeed={0.19}
        lightDir={[-0.76, 0.35, 0.62]}
        orbitalHaloColor="#FF8C42"
        moon={{ radius: 0.22, distance: 1.85, speed: 0.52 }}
      />

      {/* STATION 06 (CONTACT): CLOSE-UP NEPTUNE + METHANE STREAKS + ADAMS RING + TRITON */}
      <StationPlanet
        position={[-1.85, -46.5, -0.8]}
        planet="neptune"
        radius={1.48}
        axialTilt={[0.32, 0, 0.46]}
        atmoColor="#8C7BFF"
        atmoStrength={0.72}
        ring={{ variant: 'neptune', inner: 1.4, outer: 1.92 }}
        spinSpeed={0.16}
        lightDir={[-0.7, 0.38, 0.66]}
        orbitalHaloColor="#9B87FF"
        moon={{ radius: 0.2, distance: 2.02, speed: -0.45 }}
      />
    </group>
  );
};
