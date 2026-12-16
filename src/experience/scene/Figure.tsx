import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { rig, useUI } from '../store';

// The lone figure at the center of the room.
// Drop a licensed, rigged GLB at public/models/figure.glb (e.g. a Mixamo character
// with an "Idle" clip, ~1.8 m tall, facing +Z or -Z) and it replaces the built-in figure.
const MODEL_URL = '/models/figure.glb';

const SKIN = new THREE.MeshStandardMaterial({ color: '#0c0d12', roughness: 0.62, metalness: 0.08 });
const CLOTH = new THREE.MeshStandardMaterial({ color: '#08090c', roughness: 0.78, metalness: 0.05 });
const SHOE = new THREE.MeshStandardMaterial({ color: '#050507', roughness: 0.4, metalness: 0.2 });

const v = new THREE.Vector3();

export function Figure() {
  const root = useRef<THREE.Group>(null!);
  const [hasModel, setHasModel] = useState(false);

  useEffect(() => {
    fetch(MODEL_URL, { method: 'HEAD' })
      .then((r) => {
        const ct = r.headers.get('content-type') || '';
        if (r.ok && !ct.includes('text/html')) setHasModel(true);
      })
      .catch(() => {});
  }, []);

  // Face where the visitor looks; turn toward the selected screen.
  const heading = useRef(0);
  useFrame((_, dt) => {
    const ui = useUI.getState();
    let target = rig.yaw;
    const sel = ui.selectedSlot >= 0 ? ui.selectedSlot : ui.hoveredSlot;
    const a = sel >= 0 ? rig.slotWorld.get(sel) : undefined;
    if (a) {
      a.getWorldPosition(v);
      target = Math.atan2(-v.x, -v.z);
    }
    // shortest-path angle damping
    let d = target - heading.current;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    heading.current += d * Math.min(1, dt * (sel >= 0 ? 2.2 : 1.4));
    root.current.rotation.y = heading.current;
  });

  return (
    <group ref={root}>
      {hasModel ? (
        <Suspense fallback={<ProceduralFigure />}>
          <ModelFigure />
        </Suspense>
      ) : (
        <ProceduralFigure />
      )}
    </group>
  );
}

function ModelFigure() {
  const { scene, animations } = useGLTF(MODEL_URL);
  const group = useRef<THREE.Group>(null!);
  const { actions, names } = useAnimations(animations, group);
  useEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = false;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat && 'color' in mat) {
          mat.color = new THREE.Color('#0b0c10');
          mat.roughness = 0.65;
        }
      }
    });
    const box = new THREE.Box3().setFromObject(scene);
    const h = box.max.y - box.min.y || 1;
    scene.scale.setScalar(1.8 / h);
    scene.position.y = -box.min.y * (1.8 / h);
    const idle = names.find((n) => /idle|breath|stand/i.test(n)) || names[0];
    if (idle) actions[idle]?.reset().fadeIn(0.5).play();
  }, [scene, actions, names]);
  // Models usually face +Z; ours looks toward -Z.
  return (
    <group ref={group} rotation-y={Math.PI}>
      <primitive object={scene} />
    </group>
  );
}

// Realistically proportioned 1.8 m figure in a long dark coat, built from primitives.
function ProceduralFigure() {
  const torso = useRef<THREE.Group>(null!);
  const head = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null!);

  const coatGeo = useMemo(() => {
    const pts = [
      [0.0, 0.5],
      [0.25, 0.5],
      [0.245, 0.62],
      [0.225, 0.82],
      [0.2, 0.98],
      [0.19, 1.06],
      [0.205, 1.2],
      [0.225, 1.33],
      [0.215, 1.42],
      [0.15, 1.47],
      [0.075, 1.5],
      [0.0, 1.5],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(pts, 36);
    g.scale(1, 1, 0.62);
    return g;
  }, []);

  const collarGeo = useMemo(() => new THREE.CylinderGeometry(0.075, 0.105, 0.12, 20, 1, true), []);

  useFrame(({ clock }) => {
    if (rig.reducedMotion) return;
    const t = clock.elapsedTime;
    const breath = Math.sin(t * 1.35) * 0.5 + 0.5;
    torso.current.scale.set(1 + breath * 0.008, 1 + breath * 0.006, 1 + breath * 0.012);
    head.current.rotation.y = Math.sin(t * 0.31) * 0.06;
    head.current.rotation.x = Math.sin(t * 0.23 + 1) * 0.025 - 0.04;
    body.current.rotation.z = Math.sin(t * 0.4) * 0.008;
    body.current.position.x = Math.sin(t * 0.4) * 0.006;
  });

  const leg = (x: number) => (
    <group position={[x, 0, 0]}>
      <mesh material={CLOTH} position={[0, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.07, 0.48, 6, 14]} />
      </mesh>
      <mesh material={SHOE} position={[0, 0.045, -0.04]} castShadow>
        <boxGeometry args={[0.1, 0.07, 0.26]} />
      </mesh>
    </group>
  );

  const arm = (side: 1 | -1) => (
    <group position={[0.235 * side, 1.4, 0]} rotation={[0.04, 0, 0.09 * side]}>
      <mesh material={CLOTH} position={[0, -0.27, 0]} castShadow>
        <capsuleGeometry args={[0.058, 0.42, 6, 12]} />
      </mesh>
      <mesh material={CLOTH} position={[0.01 * side, -0.58, -0.02]} rotation={[0.12, 0, 0]} castShadow>
        <capsuleGeometry args={[0.05, 0.26, 6, 12]} />
      </mesh>
      <mesh material={SKIN} position={[0.012 * side, -0.79, -0.03]} scale={[0.75, 1, 0.55]} castShadow>
        <sphereGeometry args={[0.055, 14, 12]} />
      </mesh>
    </group>
  );

  return (
    <group ref={body}>
      {leg(-0.095)}
      {leg(0.095)}
      <group ref={torso}>
        <mesh geometry={coatGeo} material={CLOTH} castShadow />
        {arm(1)}
        {arm(-1)}
        <mesh geometry={collarGeo} material={CLOTH} position={[0, 1.53, 0]} castShadow />
      </group>
      <mesh material={SKIN} position={[0, 1.56, 0]} castShadow>
        <cylinderGeometry args={[0.048, 0.055, 0.12, 14]} />
      </mesh>
      <group ref={head} position={[0, 1.69, 0]}>
        <mesh material={SKIN} scale={[0.86, 1.08, 0.96]} castShadow>
          <sphereGeometry args={[0.105, 24, 20]} />
        </mesh>
        {/* hair cap */}
        <mesh material={CLOTH} position={[0, 0.03, 0.012]} scale={[0.9, 0.95, 1]} castShadow>
          <sphereGeometry args={[0.104, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        </mesh>
      </group>
    </group>
  );
}
