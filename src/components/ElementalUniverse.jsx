import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Points, PointMaterial, Float, Sparkles } from '@react-three/drei';

// Procedural high-detail CanvasTexture generator for each unique planet
function createPlanetTexture(variant) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (variant === 'solar') {
    // Blazing Solar Prime: molten orange, amber gold, bright core flares
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#FF4500');
    grad.addColorStop(0.25, '#FF6B1A');
    grad.addColorStop(0.5, '#FFB84D');
    grad.addColorStop(0.75, '#FF5500');
    grad.addColorStop(1, '#CC2900');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 140; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = 8 + Math.random() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, i % 3 === 0 ? 'rgba(255, 240, 180, 0.75)' : 'rgba(255, 110, 20, 0.55)');
      g.addColorStop(1, 'rgba(255, 60, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 'volcanic') {
    // Ignis Terra (About): obsidian crust with glowing molten orange magma veins
    ctx.fillStyle = '#140B12';
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 45; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 107, 26, 0.78)' : 'rgba(255, 184, 77, 0.55)';
      ctx.lineWidth = 1.2 + Math.random() * 2.8;
      ctx.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 256;
      ctx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        x += (Math.random() - 0.35) * 65;
        y += (Math.random() - 0.5) * 35;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 50; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = 6 + Math.random() * 22;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255, 90, 20, 0.45)');
      g.addColorStop(1, 'rgba(20, 10, 18, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 'saturn') {
    // Aurelia Ring (Skills): rich warm amber, burnt orange, champagne gas giant bands
    const bands = [
      '#2B120C', '#7A2E14', '#D95B16', '#FF8C32', '#FFD28A',
      '#FF6B1A', '#9E3410', '#4A1812', '#E87324', '#FFB84D',
      '#B84414', '#5A1F12', '#FF7A2F', '#32140E'
    ];
    bands.forEach((color, idx) => {
      const y = (idx / bands.length) * 256;
      const h = 256 / bands.length + 4;
      ctx.fillStyle = color;
      ctx.fillRect(0, y, 512, h);
    });
    // Swirling storm ovals
    for (let i = 0; i < 30; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 160, 0.25)' : 'rgba(255, 80, 20, 0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y, 18 + Math.random() * 35, 4 + Math.random() * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 'forge') {
    // Forge Nexus (Projects): copper-coral & deep cosmic teal tech-planet
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#121826');
    grad.addColorStop(0.35, '#2E1420');
    grad.addColorStop(0.65, '#FF5422');
    grad.addColorStop(1, '#0F2A33');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Latitude / longitude luminous tech grid lines
    ctx.strokeStyle = 'rgba(255, 160, 70, 0.35)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 256; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(24, 224, 209, 0.28)';
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  } else if (variant === 'horizon') {
    // Nebula Horizon (Articles): sunset rose-gold, coral orange & deep cosmic violet
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#2B114A');
    grad.addColorStop(0.3, '#6E2A6B');
    grad.addColorStop(0.55, '#FF5E3A');
    grad.addColorStop(0.8, '#FFB84D');
    grad.addColorStop(1, '#361347');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 65; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = 14 + Math.random() * 40;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(255, 190, 120, 0.35)' : 'rgba(130, 60, 255, 0.3)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Nova Beacon (Contact): radiant solar core with teal-gold horizon
    const grad = ctx.createRadialGradient(256, 128, 12, 256, 128, 240);
    grad.addColorStop(0, '#FFF1CC');
    grad.addColorStop(0.3, '#FF8C32');
    grad.addColorStop(0.65, '#FF3D5A');
    grad.addColorStop(1, '#121D2E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function createRingTexture(primaryHex, secondaryHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.15, primaryHex);
  grad.addColorStop(0.35, 'rgba(255, 220, 160, 0.85)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.08)');
  grad.addColorStop(0.68, secondaryHex);
  grad.addColorStop(0.85, primaryHex);
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

const PlanetBody = ({
  position,
  radius = 1.2,
  variant = 'solar',
  emissive = '#FF6B1A',
  emissiveIntensity = 0.45,
  glowColor = '#FF6B1A',
  ring = null,
  wireframeShell = false,
  moon = null,
  pulseRings = false,
  rotationSpeed = 0.16,
}) => {
  const groupRef = useRef();
  const sphereRef = useRef();
  const shellRef = useRef();
  const moonPivotRef = useRef();
  const pulse1Ref = useRef();
  const pulse2Ref = useRef();

  const surfaceTex = useMemo(() => createPlanetTexture(variant), [variant]);
  const ringTex = useMemo(
    () => (ring ? createRingTexture(ring.color1, ring.color2) : null),
    [ring]
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (sphereRef.current) {
      sphereRef.current.rotation.y += delta * rotationSpeed;
    }
    if (shellRef.current) {
      shellRef.current.rotation.y -= delta * 0.12;
      shellRef.current.rotation.x += delta * 0.06;
    }
    if (moonPivotRef.current) {
      moonPivotRef.current.rotation.y += delta * (moon?.speed || 0.55);
    }
    if (pulseRings && pulse1Ref.current && pulse2Ref.current) {
      const p1 = (t * 0.45) % 1;
      const p2 = ((t * 0.45) + 0.5) % 1;
      pulse1Ref.current.scale.setScalar(1 + p1 * 1.4);
      pulse1Ref.current.material.opacity = (1 - p1) * 0.55;
      pulse2Ref.current.scale.setScalar(1 + p2 * 1.4);
      pulse2Ref.current.material.opacity = (1 - p2) * 0.55;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.25} floatIntensity={0.65}>
      <group ref={groupRef} position={position}>
        {/* Core Planet Sphere */}
        <mesh ref={sphereRef}>
          <sphereGeometry args={[radius, 64, 64]} />
          <meshStandardMaterial
            map={surfaceTex}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            roughness={variant === 'solar' ? 0.3 : 0.55}
            metalness={variant === 'forge' ? 0.45 : 0.15}
          />
        </mesh>

        {/* Atmospheric Rim Halo */}
        <mesh scale={1.12}>
          <sphereGeometry args={[radius, 48, 48]} />
          <meshBasicMaterial
            color={glowColor}
            transparent
            opacity={variant === 'solar' ? 0.22 : 0.14}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Outer Soft Corona */}
        <mesh scale={1.26}>
          <sphereGeometry args={[radius, 32, 32]} />
          <meshBasicMaterial
            color={glowColor}
            transparent
            opacity={0.06}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Optional Wireframe Geodesic Orbital Shell (Projects / Forge Nexus) */}
        {wireframeShell && (
          <mesh ref={shellRef} scale={1.22}>
            <icosahedronGeometry args={[radius, 2]} />
            <meshBasicMaterial
              color="#FFB84D"
              wireframe
              transparent
              opacity={0.22}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        )}

        {/* Planetary Ring System */}
        {ring && (
          <mesh rotation={ring.tilt || [Math.PI / 2.4, 0.25, 0]}>
            <ringGeometry args={[radius * ring.inner, radius * ring.outer, 96]} />
            <meshBasicMaterial
              map={ringTex}
              color="#FFFFFF"
              transparent
              opacity={ring.opacity ?? 0.85}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Secondary Thin Orbital Ring for extra depth */}
        {ring?.doubleRing && (
          <mesh rotation={[Math.PI / 2.0, -0.45, 0.3]}>
            <torusGeometry args={[radius * 1.72, 0.012, 16, 100]} />
            <meshBasicMaterial
              color={ring.accentColor || '#18E0D1'}
              transparent
              opacity={0.45}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        )}

        {/* Orbiting Satellite Moon */}
        {moon && (
          <group ref={moonPivotRef} rotation={[0.25, 0, 0.15]}>
            <mesh position={[radius * moon.distance, 0, 0]}>
              <sphereGeometry args={[moon.radius, 24, 24]} />
              <meshStandardMaterial
                color={moon.color}
                emissive={moon.emissive || moon.color}
                emissiveIntensity={0.5}
                roughness={0.4}
              />
            </mesh>
          </group>
        )}

        {/* Pulsing Beacon Signal Rings (Contact) */}
        {pulseRings && (
          <group rotation={[Math.PI / 2.6, 0.2, 0]}>
            <mesh ref={pulse1Ref}>
              <ringGeometry args={[radius * 1.25, radius * 1.32, 64]} />
              <meshBasicMaterial
                color="#FF6B1A"
                transparent
                opacity={0.5}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh ref={pulse2Ref}>
              <ringGeometry args={[radius * 1.25, radius * 1.32, 64]} />
              <meshBasicMaterial
                color="#18E0D1"
                transparent
                opacity={0.45}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}
      </group>
    </Float>
  );
};

export const ElementalUniverse = () => {
  const galaxyRef = useRef();
  const warmStarsRef = useRef();

  // Multi-colored Spiral Milky Way Starfield
  const { positions, colors } = useMemo(() => {
    const count = 7500;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#FFF5E8'), // Warm starlight
      new THREE.Color('#FFB84D'), // Amber gold
      new THREE.Color('#FF6B1A'), // Solar orange
      new THREE.Color('#FF3D5A'), // Coral ember
      new THREE.Color('#18E0D1'), // Cosmic teal highlight
      new THREE.Color('#9B7BFF'), // Distant nebula violet
    ];

    for (let i = 0; i < count; i++) {
      const radius = 2 + Math.random() * 28;
      const spinAngle = radius * 0.28;
      const branchAngle = ((i % 4) * Math.PI * 2) / 4;

      const randomX = Math.pow(Math.random(), 2.5) * (Math.random() < 0.5 ? 1 : -1) * 4.5;
      const randomY = (Math.random() - 0.5) * 42 - 11; // Spread across full vertical planetary journey
      const randomZ = Math.pow(Math.random(), 2.5) * (Math.random() < 0.5 ? 1 : -1) * 4.5;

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
    if (galaxyRef.current) {
      galaxyRef.current.rotation.y += delta * 0.028;
    }
    if (warmStarsRef.current) {
      warmStarsRef.current.rotation.y -= delta * 0.015;
    }

    // Smooth scroll-driven planetary fly-through
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    const targetY = -scrollProgress * 25.2;
    const targetX = state.pointer.x * 0.75 + Math.sin(scrollProgress * Math.PI * 3) * 0.45;
    const targetZ = 6.2 - Math.sin(scrollProgress * Math.PI) * 0.65;

    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, 0.065);
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetX, 0.05);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.05);
    state.camera.lookAt(0, state.camera.position.y - 0.15, -2.5);
  });

  return (
    <group>
      <fog attach="fog" args={['#05040A', 7, 34]} />

      {/* Warm Cosmic Lighting Rig */}
      <ambientLight intensity={0.42} color="#FFD9B8" />
      <directionalLight position={[6, 8, 6]} intensity={1.8} color="#FFB84D" />
      <pointLight color="#FF6B1A" intensity={18} position={[-4, 2, 4]} distance={35} />
      <pointLight color="#FF3D5A" intensity={12} position={[5, -10, 3]} distance={35} />
      <pointLight color="#18E0D1" intensity={10} position={[-6, -18, 4]} distance={35} />
      <pointLight color="#FF8C32" intensity={16} position={[4, -25, 4]} distance={35} />

      {/* Multi-colored Galactic Starfield */}
      <Points ref={galaxyRef} positions={positions} colors={colors} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          vertexColors
          size={0.065}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.9}
        />
      </Points>

      {/* Atmospheric Cosmic Dust Sparkles */}
      <group ref={warmStarsRef}>
        <Sparkles count={240} scale={[22, 36, 16]} position={[0, -12, -3]} size={4.5} speed={0.35} opacity={0.55} color="#FF6B1A" />
        <Sparkles count={180} scale={[22, 36, 16]} position={[0, -12, -3]} size={3.5} speed={0.3} opacity={0.45} color="#FFB84D" />
        <Sparkles count={120} scale={[22, 36, 16]} position={[0, -12, -3]} size={3.0} speed={0.25} opacity={0.35} color="#18E0D1" />
      </group>

      {/* PLANET 1 (HOME): Solaris Prime — Blazing Solar Core */}
      <PlanetBody
        position={[-2.15, 0.15, -1.6]}
        radius={1.55}
        variant="solar"
        emissive="#FF5500"
        emissiveIntensity={0.85}
        glowColor="#FF7A2F"
        rotationSpeed={0.14}
        ring={{
          inner: 1.38,
          outer: 2.15,
          color1: 'rgba(255, 107, 26, 0.85)',
          color2: 'rgba(255, 184, 77, 0.7)',
          tilt: [Math.PI / 2.5, 0.35, -0.2],
          opacity: 0.82,
          doubleRing: true,
          accentColor: '#FFB84D',
        }}
        moon={{ radius: 0.18, distance: 2.05, color: '#FFD28A', emissive: '#FF8C32', speed: 0.55 }}
      />

      {/* PLANET 2 (ABOUT): Ignis Terra — Volcanic Amber World */}
      <PlanetBody
        position={[2.55, -5.0, -2.0]}
        radius={1.32}
        variant="volcanic"
        emissive="#FF4500"
        emissiveIntensity={0.45}
        glowColor="#FF3D5A"
        rotationSpeed={0.18}
        moon={{ radius: 0.22, distance: 1.85, color: '#FFB84D', emissive: '#FF6B1A', speed: 0.65 }}
      />

      {/* PLANET 3 (SKILLS): Aurelia Ring — Ringed Amber Gas Giant */}
      <PlanetBody
        position={[-2.75, -10.2, -2.2]}
        radius={1.38}
        variant="saturn"
        emissive="#CC4400"
        emissiveIntensity={0.35}
        glowColor="#FFB84D"
        rotationSpeed={0.2}
        ring={{
          inner: 1.32,
          outer: 2.38,
          color1: 'rgba(255, 184, 77, 0.9)',
          color2: 'rgba(255, 107, 26, 0.75)',
          tilt: [Math.PI / 2.35, -0.32, 0.15],
          opacity: 0.9,
          doubleRing: true,
          accentColor: '#18E0D1',
        }}
      />

      {/* PLANET 4 (PROJECTS): Forge Nexus — Copper-Teal Cyber Exoplanet */}
      <PlanetBody
        position={[2.65, -15.4, -2.1]}
        radius={1.35}
        variant="forge"
        emissive="#FF5A1F"
        emissiveIntensity={0.38}
        glowColor="#FF6B1A"
        wireframeShell
        rotationSpeed={0.22}
        ring={{
          inner: 1.48,
          outer: 1.95,
          color1: 'rgba(24, 224, 209, 0.7)',
          color2: 'rgba(255, 107, 26, 0.85)',
          tilt: [Math.PI / 2.8, 0.4, 0.25],
          opacity: 0.72,
        }}
        moon={{ radius: 0.16, distance: 2.15, color: '#18E0D1', emissive: '#18E0D1', speed: 0.8 }}
      />

      {/* PLANET 5 (ARTICLES): Nebula Horizon — Sunset Rose-Gold & Violet World */}
      <PlanetBody
        position={[-2.55, -20.4, -2.0]}
        radius={1.32}
        variant="horizon"
        emissive="#C93B5B"
        emissiveIntensity={0.42}
        glowColor="#FF6B8B"
        rotationSpeed={0.15}
        ring={{
          inner: 1.4,
          outer: 2.05,
          color1: 'rgba(255, 140, 66, 0.75)',
          color2: 'rgba(130, 75, 255, 0.75)',
          tilt: [Math.PI / 2.2, 0.28, -0.3],
          opacity: 0.78,
        }}
      />

      {/* PLANET 6 (CONTACT): Nova Beacon — Pulsing Transmission Core */}
      <PlanetBody
        position={[2.1, -25.2, -1.9]}
        radius={1.22}
        variant="beacon"
        emissive="#FF6B1A"
        emissiveIntensity={0.75}
        glowColor="#FF8C32"
        pulseRings
        rotationSpeed={0.25}
      />
    </group>
  );
};
