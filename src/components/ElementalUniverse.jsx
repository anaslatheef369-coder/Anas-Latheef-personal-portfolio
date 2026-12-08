import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Points, PointMaterial, Float, Sparkles, OrbitControls } from '@react-three/drei';

// Fast deterministic 2D value noise + fBm for realistic planetary geography & clouds
function hash2(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, seed, octaves = 5) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, y * freq, seed + i * 17);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

function sphereFbm(u, v, scaleX, scaleY, seed, octaves = 5) {
  const angle = u * Math.PI * 2;
  const nx = Math.cos(angle) * scaleX + 10;
  const ny = Math.sin(angle) * scaleX + 10;
  return fbm(nx + v * 0.35, v * scaleY + ny * 0.5, seed, octaves);
}

function lerpColor(c1, c2, t) {
  const cl = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * cl),
    Math.round(c1[1] + (c2[1] - c1[1]) * cl),
    Math.round(c1[2] + (c2[2] - c1[2]) * cl),
  ];
}

// Module-level texture cache so every planet texture is generated ONCE and shared
const PLANET_MAP_CACHE = {};
const RING_TEX_CACHE = {};

function getRealPlanetMaps(planet) {
  if (PLANET_MAP_CACHE[planet]) return PLANET_MAP_CACHE[planet];

  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpCtx = bumpCanvas.getContext('2d');
  const bumpImg = bumpCtx.createImageData(width, height);
  const bumpData = bumpImg.data;

  const craters = [];
  if (planet === 'mars' || planet === 'moon' || planet === 'mercury') {
    const count = planet === 'mars' ? 35 : 65;
    const seed = planet === 'mercury' ? 37 : 91;
    for (let i = 0; i < count; i++) {
      craters.push({
        u: hash2(i, 1, seed),
        v: 0.12 + hash2(i, 2, seed) * 0.76,
        r: (planet === 'mars' ? 0.01 : 0.014) + hash2(i, 3, seed) * 0.04,
      });
    }
  }

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    const lat = Math.abs(v - 0.5) * 2;

    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;
      let rgb = [128, 128, 128];
      let bumpVal = 128;

      if (planet === 'sun') {
        const gran = sphereFbm(u, v, 7.5, 12.0, 11, 5);
        const flare = sphereFbm(u, v, 2.8, 5.5, 29, 4);
        const spot = sphereFbm(u, v, 3.2, 6.0, 73, 3);
        const t = gran * 0.65 + flare * 0.35;

        if (spot < 0.27 && lat < 0.55) {
          rgb = lerpColor([95, 22, 4], [215, 75, 10], spot / 0.27);
        } else if (t < 0.45) {
          rgb = lerpColor([204, 58, 6], [255, 118, 18], t / 0.45);
        } else if (t < 0.72) {
          rgb = lerpColor([255, 118, 18], [255, 198, 68], (t - 0.45) / 0.27);
        } else {
          rgb = lerpColor([255, 198, 68], [255, 246, 204], (t - 0.72) / 0.28);
        }
        bumpVal = Math.floor(t * 255);
      } else if (planet === 'mercury') {
        // Real Mercury: heavily cratered warm slate-grey silicate crust
        const base = sphereFbm(u, v, 3.2, 6.0, 13, 4);
        const fine = sphereFbm(u, v, 11.0, 18.0, 61, 3);
        let h = base * 0.65 + fine * 0.35;
        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          let du = Math.abs(u - cr.u);
          if (du > 0.5) du = 1 - du;
          const dv = v - cr.v;
          const dist = Math.sqrt(du * du * 4 + dv * dv);
          if (dist < cr.r) {
            const norm = dist / cr.r;
            h += norm > 0.76 ? 0.13 : -0.15 * (1 - norm);
          }
        }
        rgb = lerpColor([96, 90, 84], [186, 178, 168], Math.max(0, Math.min(1, h)));
        bumpVal = Math.max(0, Math.min(255, Math.round(h * 255)));
      } else if (planet === 'venus') {
        // Real Venus: thick swirling golden-cream sulfuric acid cloud deck
        const swirl = (sphereFbm(u, v, 3.5, 11.0, 81, 5) - 0.5) * 0.12;
        const bv = Math.max(0, Math.min(1, v + swirl));
        const chev = Math.sin(bv * Math.PI * 8 + Math.cos(u * Math.PI * 2) * 1.4) * 0.5 + 0.5;
        const clouds = sphereFbm(u, v, 5.5, 12.0, 99, 4);
        const t = chev * 0.5 + clouds * 0.5;
        rgb = lerpColor([188, 138, 72], [244, 218, 164], t);
        bumpVal = 128 + Math.floor((t - 0.5) * 28);
      } else if (planet === 'earth') {
        const elev = sphereFbm(u, v, 2.6, 5.0, 42, 5);
        const detail = sphereFbm(u, v, 8.0, 14.0, 88, 3);
        const moisture = sphereFbm(u, v, 3.0, 6.0, 19, 4);

        const polarIce = lat + (detail - 0.5) * 0.14;
        if (polarIce > 0.87) {
          rgb = lerpColor([218, 232, 245], [248, 252, 255], (polarIce - 0.87) / 0.13);
          bumpVal = 175;
        } else if (elev < 0.505) {
          const depth = elev / 0.505;
          rgb =
            depth < 0.72
              ? lerpColor([8, 30, 84], [17, 74, 152], depth / 0.72)
              : lerpColor([17, 74, 152], [32, 128, 186], (depth - 0.72) / 0.28);
          bumpVal = 70;
        } else {
          const landH = (elev - 0.505) / 0.495;
          if (landH > 0.62) {
            rgb = lerpColor([118, 108, 96], [230, 235, 240], (landH - 0.62) / 0.38);
            bumpVal = 215 + Math.floor(landH * 40);
          } else if (moisture < 0.44 && lat < 0.55) {
            rgb = lerpColor([184, 148, 98], [212, 182, 128], detail);
            bumpVal = 148 + Math.floor(landH * 50);
          } else {
            rgb = lerpColor([31, 92, 46], [96, 134, 62], detail * 0.6 + landH * 0.4);
            bumpVal = 152 + Math.floor(landH * 65);
          }
        }
      } else if (planet === 'mars') {
        const terrain = sphereFbm(u, v, 3.0, 5.5, 64, 5);
        const dust = sphereFbm(u, v, 7.0, 12.0, 104, 4);
        let h = terrain * 0.7 + dust * 0.3;

        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          let du = Math.abs(u - cr.u);
          if (du > 0.5) du = 1 - du;
          const dv = v - cr.v;
          const dist = Math.sqrt(du * du * 4 + dv * dv);
          if (dist < cr.r) {
            const norm = dist / cr.r;
            h += norm > 0.78 ? 0.09 : -0.11 * (1 - norm);
          }
        }

        const iceCap = lat + (dust - 0.5) * 0.08;
        if (iceCap > 0.91) {
          rgb = lerpColor([215, 200, 190], [244, 238, 232], (iceCap - 0.91) / 0.09);
          bumpVal = 190;
        } else if (h < 0.42) {
          rgb = lerpColor([92, 34, 18], [146, 56, 26], h / 0.42);
          bumpVal = Math.floor(h * 210);
        } else if (h < 0.68) {
          rgb = lerpColor([146, 56, 26], [206, 98, 48], (h - 0.42) / 0.26);
          bumpVal = Math.floor(h * 235);
        } else {
          rgb = lerpColor([206, 98, 48], [228, 146, 88], Math.min(1, (h - 0.68) / 0.32));
          bumpVal = Math.min(255, Math.floor(h * 255));
        }
      } else if (planet === 'jupiter') {
        const swirl = (sphereFbm(u, v, 4.5, 18.0, 33, 5) - 0.5) * 0.065;
        const bv = Math.max(0, Math.min(1, v + swirl));
        const fine = sphereFbm(u, v, 10.0, 26.0, 77, 3);

        const bands = [
          [148, 126, 108],
          [198, 172, 144],
          [156, 98, 62],
          [232, 216, 194],
          [176, 98, 56],
          [238, 224, 202],
          [166, 86, 48],
          [226, 204, 176],
          [184, 126, 86],
          [214, 194, 168],
          [142, 120, 102],
        ];
        const scaled = bv * (bands.length - 1);
        const bi = Math.min(bands.length - 2, Math.floor(scaled));
        const bf = scaled - bi;
        rgb = lerpColor(bands[bi], bands[bi + 1], bf);
        rgb = lerpColor(rgb, [242, 230, 212], (fine - 0.5) * 0.22);

        let du = u - 0.38;
        if (du > 0.5) du -= 1;
        if (du < -0.5) du += 1;
        const dv = v - 0.64;
        const spotDist = Math.sqrt((du / 0.075) ** 2 + (dv / 0.048) ** 2);
        if (spotDist < 1.2) {
          const blend = Math.max(0, 1 - spotDist / 1.2);
          const vortex = Math.sin(spotDist * 9 + fine * 4) * 0.5 + 0.5;
          const spotColor = lerpColor([188, 68, 38], [226, 118, 72], vortex);
          rgb = lerpColor(rgb, spotColor, blend * 0.92);
        }
        bumpVal = 128 + Math.floor((fine - 0.5) * 30);
      } else if (planet === 'saturn') {
        const turb = (sphereFbm(u, v, 3.5, 16.0, 51, 4) - 0.5) * 0.032;
        const bv = Math.max(0, Math.min(1, v + turb));
        const bandWave =
          Math.sin(bv * Math.PI * 13) * 0.35 +
          Math.cos(bv * Math.PI * 25) * 0.2 +
          Math.sin(bv * Math.PI * 5) * 0.45;
        const t = (bandWave + 1) * 0.5;

        if (lat > 0.78) {
          rgb = lerpColor([176, 154, 114], [116, 112, 98], (lat - 0.78) / 0.22);
        } else if (t < 0.38) {
          rgb = lerpColor([168, 134, 86], [208, 178, 124], t / 0.38);
        } else if (t < 0.72) {
          rgb = lerpColor([208, 178, 124], [234, 214, 168], (t - 0.38) / 0.34);
        } else {
          rgb = lerpColor([234, 214, 168], [244, 232, 198], (t - 0.72) / 0.28);
        }
        bumpVal = 128 + Math.floor((t - 0.5) * 20);
      } else if (planet === 'uranus') {
        // Real Uranus: smooth pale aquamarine-cyan methane haze with subtle polar brightening
        const subtle = (sphereFbm(u, v, 2.5, 8.0, 141, 3) - 0.5) * 0.06;
        const band = Math.sin((v + subtle) * Math.PI * 6) * 0.5 + 0.5;
        rgb = lerpColor([110, 206, 222], [186, 240, 246], band * 0.5 + lat * 0.45);
        bumpVal = 128;
      } else if (planet === 'neptune') {
        const turb = (sphereFbm(u, v, 3.8, 12.0, 121, 4) - 0.5) * 0.05;
        const bv = Math.max(0, Math.min(1, v + turb));
        const band = Math.sin(bv * Math.PI * 10) * 0.5 + 0.5;
        const wisps = sphereFbm(u, v, 6.5, 22.0, 155, 4);

        rgb = lerpColor([22, 54, 156], [56, 116, 232], band * 0.65 + (1 - lat) * 0.35);

        if (wisps > 0.67) {
          const w = (wisps - 0.67) / 0.33;
          rgb = lerpColor(rgb, [175, 225, 255], w * 0.72);
        }

        let du = u - 0.55;
        if (du > 0.5) du -= 1;
        if (du < -0.5) du += 1;
        const dv = v - 0.58;
        const darkDist = Math.sqrt((du / 0.065) ** 2 + (dv / 0.042) ** 2);
        if (darkDist < 1.0) {
          rgb = lerpColor(rgb, [12, 28, 96], (1 - darkDist) * 0.78);
        }
        bumpVal = 128 + Math.floor((wisps - 0.5) * 24);
      } else if (planet === 'moon') {
        const maria = sphereFbm(u, v, 2.5, 4.5, 17, 4);
        const micro = sphereFbm(u, v, 10.0, 16.0, 49, 3);
        let h = maria * 0.65 + micro * 0.35;
        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          let du = Math.abs(u - cr.u);
          if (du > 0.5) du = 1 - du;
          const dv = v - cr.v;
          const dist = Math.sqrt(du * du * 4 + dv * dv);
          if (dist < cr.r) {
            const norm = dist / cr.r;
            h += norm > 0.76 ? 0.12 : -0.14 * (1 - norm);
          }
        }
        const g = Math.max(68, Math.min(220, Math.round(90 + h * 125)));
        rgb = [g, g - 2, g - 5];
        bumpVal = g;
      }

      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;

      bumpData[idx] = bumpVal;
      bumpData[idx + 1] = bumpVal;
      bumpData[idx + 2] = bumpVal;
      bumpData[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.needsUpdate = true;

  let cloudMap = null;
  if (planet === 'earth') {
    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = width;
    cloudCanvas.height = height;
    const cCtx = cloudCanvas.getContext('2d');
    const cImg = cCtx.createImageData(width, height);
    const cData = cImg.data;

    for (let y = 0; y < height; y++) {
      const v = y / (height - 1);
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const idx = (y * width + x) * 4;
        const n = sphereFbm(u, v, 4.2, 8.5, 203, 5);
        const alpha = n > 0.53 ? Math.min(235, Math.round(((n - 0.53) / 0.34) * 235)) : 0;
        cData[idx] = 250;
        cData[idx + 1] = 252;
        cData[idx + 2] = 255;
        cData[idx + 3] = alpha;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    cloudMap = new THREE.CanvasTexture(cloudCanvas);
    cloudMap.colorSpace = THREE.SRGBColorSpace;
    cloudMap.wrapS = THREE.RepeatWrapping;
    cloudMap.needsUpdate = true;
  }

  const result = { map, bumpMap, cloudMap };
  PLANET_MAP_CACHE[planet] = result;
  return result;
}

function getRealisticRingTexture(variant) {
  if (RING_TEX_CACHE[variant]) return RING_TEX_CACHE[variant];

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  if (variant === 'saturn') {
    grad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.08, 'rgba(150, 134, 110, 0.24)');
    grad.addColorStop(0.22, 'rgba(198, 174, 136, 0.58)');
    grad.addColorStop(0.32, 'rgba(235, 218, 184, 0.94)');
    grad.addColorStop(0.48, 'rgba(218, 194, 152, 0.88)');
    grad.addColorStop(0.58, 'rgba(195, 170, 132, 0.78)');
    grad.addColorStop(0.61, 'rgba(20, 16, 14, 0.06)'); // Cassini Division
    grad.addColorStop(0.67, 'rgba(20, 16, 14, 0.08)');
    grad.addColorStop(0.71, 'rgba(212, 194, 162, 0.76)');
    grad.addColorStop(0.84, 'rgba(192, 175, 146, 0.62)');
    grad.addColorStop(0.88, 'rgba(20, 16, 14, 0.14)'); // Encke Gap
    grad.addColorStop(0.92, 'rgba(182, 166, 140, 0.45)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  } else if (variant === 'uranus') {
    grad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.35, 'rgba(165, 232, 240, 0.16)');
    grad.addColorStop(0.55, 'rgba(205, 246, 250, 0.36)');
    grad.addColorStop(0.75, 'rgba(165, 232, 240, 0.14)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  } else {
    grad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.35, 'rgba(110, 175, 255, 0.16)');
    grad.addColorStop(0.62, 'rgba(160, 215, 255, 0.36)');
    grad.addColorStop(0.78, 'rgba(95, 160, 255, 0.14)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 32);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  RING_TEX_CACHE[variant] = texture;
  return texture;
}

function createRadialRingGeometry(innerRadius, outerRadius, segments = 128) {
  const geom = new THREE.RingGeometry(innerRadius, outerRadius, segments, 1);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const r = v3.length();
    const u = (r - innerRadius) / (outerRadius - innerRadius);
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;
  return geom;
}

// Single orbiting planet inside the full 3D rotating Solar System
const OrbitingSystemPlanet = ({
  planet,
  orbitRadius,
  size,
  orbitSpeed,
  spinSpeed = 0.45,
  initialAngle = 0,
  axialTilt = [0, 0, 0.1],
  glowColor,
  ring = null,
  hasMoon = false,
  speedMultiplier = 1,
}) => {
  const orbitRef = useRef();
  const sphereRef = useRef();
  const cloudRef = useRef();
  const moonPivotRef = useRef();

  const { map, bumpMap, cloudMap } = useMemo(() => getRealPlanetMaps(planet), [planet]);
  const moonMaps = useMemo(() => (hasMoon ? getRealPlanetMaps('moon') : null), [hasMoon]);
  const ringData = useMemo(() => {
    if (!ring) return null;
    return {
      geom: createRadialRingGeometry(size * ring.inner, size * ring.outer, 96),
      tex: getRealisticRingTexture(ring.variant),
    };
  }, [ring, size]);

  useEffect(() => {
    if (orbitRef.current) {
      orbitRef.current.rotation.y = initialAngle;
    }
  }, [initialAngle]);

  useFrame((_, delta) => {
    const dt = delta * speedMultiplier;
    if (orbitRef.current) {
      orbitRef.current.rotation.y += dt * orbitSpeed;
    }
    if (sphereRef.current) {
      sphereRef.current.rotation.y += dt * spinSpeed;
    }
    if (cloudRef.current) {
      cloudRef.current.rotation.y += dt * spinSpeed * 1.35;
    }
    if (moonPivotRef.current) {
      moonPivotRef.current.rotation.y += dt * 1.6;
    }
  });

  return (
    <group>
      {/* Fine Glowing Orbital Path Track */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[orbitRadius, 0.0055, 8, 128]} />
        <meshBasicMaterial
          color="#FFB86B"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Revolving Planet Pivot */}
      <group ref={orbitRef}>
        <group position={[orbitRadius, 0, 0]}>
          <group rotation={axialTilt}>
            <mesh ref={sphereRef}>
              <sphereGeometry args={[size, 40, 40]} />
              <meshStandardMaterial
                map={map}
                bumpMap={bumpMap}
                bumpScale={0.015}
                roughness={planet === 'earth' ? 0.58 : 0.82}
                metalness={0.05}
              />
            </mesh>

            {cloudMap && (
              <mesh ref={cloudRef} scale={1.02}>
                <sphereGeometry args={[size, 36, 36]} />
                <meshStandardMaterial
                  map={cloudMap}
                  transparent
                  opacity={0.82}
                  roughness={0.9}
                  depthWrite={false}
                />
              </mesh>
            )}

            {glowColor && (
              <mesh scale={1.1}>
                <sphereGeometry args={[size, 24, 24]} />
                <meshBasicMaterial
                  color={glowColor}
                  transparent
                  opacity={0.15}
                  side={THREE.BackSide}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            )}

            {ringData && (
              <mesh geometry={ringData.geom} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial
                  map={ringData.tex}
                  transparent
                  opacity={ring.opacity ?? 0.92}
                  roughness={0.75}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>

          {/* Earth's Orbiting Moon */}
          {hasMoon && moonMaps && (
            <group ref={moonPivotRef} rotation={[0.14, 0, 0.08]}>
              <mesh position={[size * 2.15, 0, 0]}>
                <sphereGeometry args={[size * 0.28, 20, 20]} />
                <meshStandardMaterial map={moonMaps.map} bumpMap={moonMaps.bumpMap} bumpScale={0.01} roughness={0.92} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};

// Realistic Rotating Asteroid Belt between Mars & Jupiter
const AsteroidBelt = ({ inner = 2.88, outer = 3.22, count = 850, speedMultiplier = 1 }) => {
  const beltRef = useRef();

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = inner + Math.random() * (outer - inner);
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 0.14;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * r;
    }
    return pos;
  }, [inner, outer, count]);

  useFrame((_, delta) => {
    if (beltRef.current) {
      beltRef.current.rotation.y += delta * 0.055 * speedMultiplier;
    }
  });

  return (
    <Points ref={beltRef} positions={positions} stride={3} frustumCulled={false}>
      <PointMaterial
        transparent
        color="#C9B39B"
        size={0.028}
        sizeAttenuation
        depthWrite={false}
        opacity={0.68}
      />
    </Points>
  );
};

// Complete Real-World Rotating 3D Solar System (The Sun + All 8 Planets + Asteroid Belt)
const RealSolarSystem3D = ({ interactive = false, speedMultiplier = 1 }) => {
  const systemRef = useRef();
  const sunRef = useRef();
  const { map: sunMap } = useMemo(() => getRealPlanetMaps('sun'), []);

  useFrame((_, delta) => {
    if (sunRef.current) {
      sunRef.current.rotation.y += delta * 0.12 * speedMultiplier;
    }
    if (systemRef.current) {
      const targetPos = interactive ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(-1.35, -0.05, -2.6);
      const targetScale = interactive ? 1.12 : 0.72;
      systemRef.current.position.lerp(targetPos, 0.06);
      const s = THREE.MathUtils.lerp(systemRef.current.scale.x, targetScale, 0.06);
      systemRef.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={systemRef} position={[-1.35, -0.05, -2.6]} scale={0.72} rotation={[0.42, 0, -0.14]}>
      {/* Central Blazing Sun */}
      <mesh ref={sunRef}>
        <sphereGeometry args={[0.92, 64, 64]} />
        <meshBasicMaterial map={sunMap} />
      </mesh>
      {/* Inner Solar Corona */}
      <mesh scale={1.13}>
        <sphereGeometry args={[0.92, 48, 48]} />
        <meshBasicMaterial
          color="#FF8822"
          transparent
          opacity={0.32}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Outer Solar Glow */}
      <mesh scale={1.36}>
        <sphereGeometry args={[0.92, 32, 32]} />
        <meshBasicMaterial
          color="#FF6B1A"
          transparent
          opacity={0.12}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Real Solar Omni Light illuminating every orbiting planet from the Sun's center */}
      <pointLight color="#FFF4DF" intensity={22} distance={30} decay={1.2} />

      {/* 1. Mercury */}
      <OrbitingSystemPlanet
        planet="mercury"
        orbitRadius={1.38}
        size={0.11}
        orbitSpeed={0.82}
        spinSpeed={0.25}
        initialAngle={0.8}
        speedMultiplier={speedMultiplier}
      />

      {/* 2. Venus */}
      <OrbitingSystemPlanet
        planet="venus"
        orbitRadius={1.76}
        size={0.17}
        orbitSpeed={0.58}
        spinSpeed={-0.18}
        initialAngle={2.4}
        glowColor="#F0C77A"
        speedMultiplier={speedMultiplier}
      />

      {/* 3. Earth + Moon */}
      <OrbitingSystemPlanet
        planet="earth"
        orbitRadius={2.2}
        size={0.19}
        orbitSpeed={0.44}
        spinSpeed={0.75}
        initialAngle={4.1}
        axialTilt={[0.08, 0, 0.41]}
        glowColor="#4DA6FF"
        hasMoon
        speedMultiplier={speedMultiplier}
      />

      {/* 4. Mars */}
      <OrbitingSystemPlanet
        planet="mars"
        orbitRadius={2.62}
        size={0.145}
        orbitSpeed={0.33}
        spinSpeed={0.65}
        initialAngle={5.5}
        axialTilt={[0.08, 0, 0.44]}
        glowColor="#E07244"
        speedMultiplier={speedMultiplier}
      />

      {/* Main Asteroid Belt */}
      <AsteroidBelt inner={2.9} outer={3.2} count={850} speedMultiplier={speedMultiplier} />

      {/* 5. Jupiter */}
      <OrbitingSystemPlanet
        planet="jupiter"
        orbitRadius={3.72}
        size={0.44}
        orbitSpeed={0.2}
        spinSpeed={0.95}
        initialAngle={1.25}
        axialTilt={[0.04, 0, 0.05]}
        glowColor="#D9A77A"
        speedMultiplier={speedMultiplier}
      />

      {/* 6. Saturn + Cassini Rings */}
      <OrbitingSystemPlanet
        planet="saturn"
        orbitRadius={4.72}
        size={0.36}
        orbitSpeed={0.145}
        spinSpeed={0.82}
        initialAngle={3.45}
        axialTilt={[0.22, 0, -0.46]}
        glowColor="#E6C994"
        ring={{ variant: 'saturn', inner: 1.32, outer: 2.32, opacity: 0.94 }}
        speedMultiplier={speedMultiplier}
      />

      {/* 7. Uranus (98° axial tilt + faint ice ring) */}
      <OrbitingSystemPlanet
        planet="uranus"
        orbitRadius={5.58}
        size={0.24}
        orbitSpeed={0.105}
        spinSpeed={-0.6}
        initialAngle={5.05}
        axialTilt={[0.1, 0, 1.45]}
        glowColor="#8BE6F0"
        ring={{ variant: 'uranus', inner: 1.35, outer: 1.72, opacity: 0.55 }}
        speedMultiplier={speedMultiplier}
      />

      {/* 8. Neptune */}
      <OrbitingSystemPlanet
        planet="neptune"
        orbitRadius={6.28}
        size={0.23}
        orbitSpeed={0.082}
        spinSpeed={0.62}
        initialAngle={2.05}
        axialTilt={[0.12, 0, 0.48]}
        glowColor="#4B8BFF"
        ring={{ variant: 'neptune', inner: 1.38, outer: 1.72, opacity: 0.48 }}
        speedMultiplier={speedMultiplier}
      />
    </group>
  );
};

// Close-up showcase planet for each portfolio section as the visitor scrolls
const CloseUpPlanet = ({
  position,
  radius = 1.3,
  planet = 'earth',
  glowColor = '#4BA3FF',
  glowOpacity = 0.16,
  axialTilt = [0, 0, 0.2],
  ring = null,
  moon = null,
  rotationSpeed = 0.14,
  bumpScale = 0.03,
}) => {
  const sphereRef = useRef();
  const cloudRef = useRef();
  const moonPivotRef = useRef();

  const { map, bumpMap, cloudMap } = useMemo(() => getRealPlanetMaps(planet), [planet]);
  const moonMaps = useMemo(
    () => (moon?.realisticMoon ? getRealPlanetMaps('moon') : null),
    [moon]
  );
  const ringData = useMemo(() => {
    if (!ring) return null;
    return {
      geom: createRadialRingGeometry(radius * ring.inner, radius * ring.outer, 128),
      tex: getRealisticRingTexture(ring.variant),
    };
  }, [ring, radius]);

  useFrame((_, delta) => {
    if (sphereRef.current) sphereRef.current.rotation.y += delta * rotationSpeed;
    if (cloudRef.current) cloudRef.current.rotation.y += delta * (rotationSpeed * 1.38);
    if (moonPivotRef.current) moonPivotRef.current.rotation.y += delta * (moon?.speed || 0.42);
  });

  return (
    <Float speed={1.2} rotationIntensity={0.12} floatIntensity={0.45}>
      <group position={position}>
        <group rotation={axialTilt}>
          <mesh ref={sphereRef}>
            <sphereGeometry args={[radius, 64, 64]} />
            <meshStandardMaterial
              map={map}
              bumpMap={bumpMap}
              bumpScale={bumpScale}
              roughness={planet === 'earth' ? 0.62 : 0.85}
              metalness={0.05}
            />
          </mesh>

          {cloudMap && (
            <mesh ref={cloudRef} scale={1.016}>
              <sphereGeometry args={[radius, 64, 64]} />
              <meshStandardMaterial
                map={cloudMap}
                transparent
                opacity={0.82}
                roughness={0.9}
                depthWrite={false}
              />
            </mesh>
          )}

          <mesh scale={1.07}>
            <sphereGeometry args={[radius, 48, 48]} />
            <meshBasicMaterial
              color={glowColor}
              transparent
              opacity={glowOpacity}
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          <mesh scale={1.15}>
            <sphereGeometry args={[radius, 32, 32]} />
            <meshBasicMaterial
              color={glowColor}
              transparent
              opacity={0.045}
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {ringData && (
            <mesh geometry={ringData.geom} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial
                map={ringData.tex}
                transparent
                opacity={ring.opacity ?? 0.92}
                roughness={0.75}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>

        {moon && (
          <group ref={moonPivotRef} rotation={[0.18, 0, 0.12]}>
            <mesh position={[radius * moon.distance, 0, 0]}>
              <sphereGeometry args={[moon.radius, 32, 32]} />
              {moonMaps ? (
                <meshStandardMaterial
                  map={moonMaps.map}
                  bumpMap={moonMaps.bumpMap}
                  bumpScale={0.02}
                  roughness={0.92}
                />
              ) : (
                <meshStandardMaterial color={moon.color} roughness={0.85} />
              )}
            </mesh>
          </group>
        )}
      </group>
    </Float>
  );
};

export const ElementalUniverse = ({ interactiveSolarMode = false, solarSpeed = 1 }) => {
  const galaxyRef = useRef();
  const dustRef = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();

  // When entering interactive Solar System mode, place camera at a majestic angled orbital overview
  useEffect(() => {
    if (interactiveSolarMode) {
      camera.position.set(0, 4.4, 9.8);
      camera.lookAt(0, 0, 0);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
    }
  }, [interactiveSolarMode, camera]);

  const { positions, colors } = useMemo(() => {
    const count = 7500;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#FFFBF5'),
      new THREE.Color('#FFE4B8'),
      new THREE.Color('#FFB86B'),
      new THREE.Color('#FF8C42'),
      new THREE.Color('#CFE4FF'),
      new THREE.Color('#A8C8FF'),
    ];

    for (let i = 0; i < count; i++) {
      const radius = 3.2 + Math.random() * 30;
      const spinAngle = radius * 0.25;
      const branchAngle = ((i % 4) * Math.PI * 2) / 4;

      const randomX = Math.pow(Math.random(), 2.5) * (Math.random() < 0.5 ? 1 : -1) * 5;
      const randomY = (Math.random() - 0.5) * 44 - 11;
      const randomZ = Math.pow(Math.random(), 2.5) * (Math.random() < 0.5 ? 1 : -1) * 5;

      pos[i * 3] = Math.cos(branchAngle + spinAngle) * radius + randomX;
      pos[i * 3 + 1] = randomY;
      pos[i * 3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomZ - 6;

      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame((state, delta) => {
    if (galaxyRef.current) galaxyRef.current.rotation.y += delta * 0.02;
    if (dustRef.current) dustRef.current.rotation.y -= delta * 0.01;

    // In interactive 3D Solar System view, OrbitControls drives the camera
    if (interactiveSolarMode) return;

    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    const targetY = -scrollProgress * 26.0;
    const targetX = state.pointer.x * 0.72 + Math.sin(scrollProgress * Math.PI * 3) * 0.35;
    const targetZ = 6.5 - Math.sin(scrollProgress * Math.PI) * 0.55;

    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, 0.065);
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetX, 0.05);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.05);
    state.camera.lookAt(0, state.camera.position.y - 0.15, -2.5);
  });

  return (
    <group>
      <fog attach="fog" args={['#05040A', interactiveSolarMode ? 18 : 9, 44]} />

      {/* Natural Astronomical Lighting Rig */}
      <ambientLight intensity={0.34} color="#DCE6FF" />
      <directionalLight position={[8, 6, 8]} intensity={2.2} color="#FFF4E0" />
      <directionalLight position={[-7, -4, 3]} intensity={0.42} color="#FF8C42" />

      {/* Interactive 360° Orbit Controls when visitor enters 3D Solar System View */}
      {interactiveSolarMode && (
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.06}
          enablePan={false}
          minDistance={3.2}
          maxDistance={20}
          autoRotate
          autoRotateSpeed={0.35}
        />
      )}

      {/* Deep-Space Spiral Galaxy Starfield */}
      <Points ref={galaxyRef} positions={positions} colors={colors} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          vertexColors
          size={0.062}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.92}
        />
      </Points>

      <group ref={dustRef}>
        <Sparkles count={180} scale={[24, 38, 18]} position={[0, -12, -3]} size={3.8} speed={0.25} opacity={0.42} color="#FFB84D" />
        <Sparkles count={140} scale={[24, 38, 18]} position={[0, -12, -3]} size={3.0} speed={0.2} opacity={0.32} color="#FF6B1A" />
        <Sparkles count={100} scale={[24, 38, 18]} position={[0, -12, -3]} size={2.6} speed={0.18} opacity={0.28} color="#CFE4FF" />
      </group>

      {/* SECTOR 01 (HOME) & FULL INTERACTIVE MODE: Live Rotating Real-World 3D Solar System */}
      <RealSolarSystem3D interactive={interactiveSolarMode} speedMultiplier={solarSpeed} />

      {/* Close-up Planetary Encounters along the Portfolio Scroll Path (hidden while exploring full Solar System) */}
      {!interactiveSolarMode && (
        <group>
          {/* SECTOR 02 (ABOUT): EARTH + MOON */}
          <CloseUpPlanet
            position={[2.55, -5.6, -2.0]}
            radius={1.36}
            planet="earth"
            glowColor="#4DA6FF"
            glowOpacity={0.2}
            axialTilt={[0.12, 0, 0.41]}
            rotationSpeed={0.14}
            bumpScale={0.035}
            moon={{ radius: 0.28, distance: 1.95, realisticMoon: true, speed: 0.42 }}
          />

          {/* SECTOR 03 (SKILLS): SATURN + CASSINI RINGS */}
          <CloseUpPlanet
            position={[-2.65, -10.8, -2.3]}
            radius={1.3}
            planet="saturn"
            glowColor="#E6C994"
            glowOpacity={0.12}
            axialTilt={[0.42, 0, -0.35]}
            rotationSpeed={0.18}
            bumpScale={0.01}
            ring={{ variant: 'saturn', inner: 1.32, outer: 2.38, opacity: 0.94 }}
          />

          {/* SECTOR 04 (PROJECTS): MARS */}
          <CloseUpPlanet
            position={[2.65, -16.0, -2.1]}
            radius={1.32}
            planet="mars"
            glowColor="#E07244"
            glowOpacity={0.16}
            axialTilt={[0.18, 0, 0.44]}
            rotationSpeed={0.15}
            bumpScale={0.045}
            moon={{ radius: 0.14, distance: 1.85, color: '#9C8A7E', speed: 0.72 }}
          />

          {/* SECTOR 05 (ARTICLES): JUPITER + GREAT RED SPOT */}
          <CloseUpPlanet
            position={[-2.55, -21.0, -2.1]}
            radius={1.48}
            planet="jupiter"
            glowColor="#D9A77A"
            glowOpacity={0.12}
            axialTilt={[0.08, 0, -0.06]}
            rotationSpeed={0.22}
            bumpScale={0.012}
            moon={{ radius: 0.19, distance: 1.9, color: '#DDD4C6', speed: 0.52 }}
          />

          {/* SECTOR 06 (CONTACT): NEPTUNE + FAINT RING */}
          <CloseUpPlanet
            position={[2.25, -26.0, -1.9]}
            radius={1.32}
            planet="neptune"
            glowColor="#4B8BFF"
            glowOpacity={0.24}
            axialTilt={[0.35, 0, 0.48]}
            rotationSpeed={0.19}
            bumpScale={0.01}
            ring={{ variant: 'neptune', inner: 1.42, outer: 1.92, opacity: 0.7 }}
          />
        </group>
      )}
    </group>
  );
};
