import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial, SpotLight } from '@react-three/drei';
import { radialTexture } from './geometry';
import { rig, useUI } from '../store';
import type { GalleryLayout } from '../layout';

export function Room({ layout, quality }: { layout: GalleryLayout; quality: 'high' | 'low' }) {
  const floorR = layout.baseRadius + 1.5;
  const glow = useMemo(
    () =>
      radialTexture([
        [0, 'rgba(70,140,255,0.95)'],
        [0.22, 'rgba(23,107,255,0.75)'],
        [0.5, 'rgba(23,107,255,0.22)'],
        [1, 'rgba(23,107,255,0)'],
      ]),
    [],
  );
  const wide = useMemo(
    () =>
      radialTexture([
        [0, 'rgba(23,107,255,0.35)'],
        [0.6, 'rgba(10,40,120,0.12)'],
        [1, 'rgba(6,11,24,0)'],
      ]),
    [],
  );
  const accent = useRef<THREE.PointLight>(null!);
  const ring = useRef<THREE.Mesh>(null!);
  useFrame((_, dt) => {
    const sel = useUI.getState().selectedSlot >= 0 || useUI.getState().ctaOpen;
    accent.current.intensity = THREE.MathUtils.damp(accent.current.intensity, sel ? 26 : 0, 4, dt);
    if (!rig.reducedMotion) ring.current.rotation.z += dt * 0.05;
  });

  return (
    <>
      <color attach="background" args={['#03050c']} />
      <fogExp2 attach="fog" args={['#04070f', quality === 'high' ? 0.016 : 0.019]} />
      <ambientLight intensity={0.22} color="#1b2a55" />
      <hemisphereLight args={['#13204a', '#000000', 0.35]} />

      {/* Cold key light pooling on the floor, with a soft volumetric cone */}
      <SpotLight
        position={[0, 17, 0]}
        angle={0.34}
        penumbra={0.9}
        distance={34}
        intensity={quality === 'high' ? 900 : 650}
        attenuation={16}
        anglePower={4.5}
        radiusTop={0.4}
        radiusBottom={6}
        opacity={quality === 'high' ? 0.16 : 0.1}
        color="#2f7bff"
        castShadow={quality === 'high'}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        volumetric
      />
      {/* Rim lights: blue (left) and orange (right), in front of the figure */}
      <pointLight position={[-1.6, 2.4, -1.7]} color="#176BFF" intensity={14} distance={6} decay={2} />
      <pointLight position={[1.7, 2.2, -1.6]} color="#FF6a3d" intensity={9} distance={6} decay={2} />
      <pointLight position={[0, 1.2, 2.2]} color="#1a3a8a" intensity={3} distance={5} decay={2} />
      {/* Orange accent that rises when a project is selected */}
      <pointLight ref={accent} position={[0, 4, -3]} color="#FF5733" intensity={0} distance={14} decay={2} />

      {/* Polished reflective floor */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[floorR, 96]} />
        {quality === 'high' ? (
          <MeshReflectorMaterial
            resolution={1024}
            blur={[400, 120]}
            mixBlur={1}
            mixStrength={3.2}
            mixContrast={1.1}
            roughness={0.85}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            color="#060b18"
            metalness={0.6}
            mirror={0.6}
          />
        ) : (
          <meshStandardMaterial color="#070d1d" roughness={0.35} metalness={0.6} />
        )}
      </mesh>

      {/* Blue circular light pool under the figure */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.012} renderOrder={2}>
        <planeGeometry args={[8.5, 8.5]} />
        <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <planeGeometry args={[floorR * 2, floorR * 2]} />
        <meshBasicMaterial map={wide} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.015}>
        <ringGeometry args={[3.05, 3.1, 128]} />
        <meshBasicMaterial color="#3d86ff" transparent opacity={0.55} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.015}>
        <ringGeometry args={[floorR - 0.6, floorR - 0.55, 160]} />
        <meshBasicMaterial color="#176BFF" transparent opacity={0.25} toneMapped={false} />
      </mesh>

      <Dust count={quality === 'high' ? 1400 : 500} radius={layout.baseRadius - 1} height={layout.topY} />
    </>
  );
}

function Dust({ count, radius, height }: { count: number; radius: number; height: number }) {
  const ref = useRef<THREE.Points>(null!);
  const { geo, speeds } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(Math.random()) * radius;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.pow(Math.random(), 1.6) * height;
      pos[i * 3 + 2] = Math.sin(a) * r;
      sp[i] = 0.05 + Math.random() * 0.18;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo: g, speeds: sp };
  }, [count, radius, height]);
  const tex = useMemo(
    () =>
      radialTexture(
        [
          [0, 'rgba(255,255,255,1)'],
          [0.4, 'rgba(180,210,255,0.5)'],
          [1, 'rgba(180,210,255,0)'],
        ],
        64,
      ),
    [],
  );
  useFrame((_, dt) => {
    if (rig.reducedMotion) return;
    const p = geo.attributes.position as THREE.BufferAttribute;
    const arr = p.array as Float32Array;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] += speeds[i] * dt;
      if (arr[i * 3 + 1] > height) arr[i * 3 + 1] = 0;
    }
    p.needsUpdate = true;
    ref.current.rotation.y += dt * 0.01;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        map={tex}
        size={0.09}
        sizeAttenuation
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        color="#9cc2ff"
      />
    </points>
  );
}
