import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { rig, useUI } from '../store';
import { PROJECTS, type Project } from '../../data/projects';
import { getLayout } from '../actions';

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const startPos = new THREE.Vector3();
const startQuat = new THREE.Quaternion();
const endPos = new THREE.Vector3();
const fwd = new THREE.Vector3();
const up = new THREE.Vector3();
const right = new THREE.Vector3();
const loader = new THREE.TextureLoader();

// The selected screen detaches from the wall and floats toward the camera.
export function FloatingPreview() {
  const group = useRef<THREE.Group>(null!);
  const [active, setActive] = useState(-1);
  const activeRef = useRef(-1);
  const t = useRef(0);
  const { size } = useThree();

  useFrame((state, dt) => {
    const ui = useUI.getState();
    const s = ui.selectedSlot;
    if (s >= 0 && s !== activeRef.current) {
      activeRef.current = s;
      t.current = 0;
      setActive(s);
    }
    const goal = s >= 0 ? 1 : 0;
    const speed = goal ? 1.25 : 1.8;
    t.current = THREE.MathUtils.clamp(t.current + (goal ? dt : -dt) * speed, 0, 1);
    if (goal === 0 && t.current <= 0 && activeRef.current >= 0) {
      activeRef.current = -1;
      setActive(-1);
    }
    rig.floatSlot = activeRef.current;
    const g = group.current;
    if (activeRef.current < 0 || !g) return;

    const anchor = rig.slotWorld.get(activeRef.current);
    const slot = getLayout()?.slots[activeRef.current];
    if (!anchor || !slot) return;
    anchor.getWorldPosition(startPos);
    anchor.getWorldQuaternion(startQuat);

    const cam = state.camera as THREE.PerspectiveCamera;
    cam.getWorldDirection(fwd);
    up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    right.crossVectors(fwd, up).normalize();
    const narrow = size.width / size.height < 1;
    const D = narrow ? 6.2 : 7;
    const visH = 2 * D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const visW = visH * cam.aspect;
    const W = narrow ? visW * 0.9 : Math.min(5.6, visW * 0.5);
    endPos
      .copy(cam.position)
      .addScaledVector(fwd, D)
      .addScaledVector(up, narrow ? visH * 0.17 : visH * 0.12)
      .addScaledVector(right, narrow ? 0 : visW * 0.13);

    const k = ease(t.current);
    const bob = rig.reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.2) * 0.04 * k;
    g.position.lerpVectors(startPos, endPos, k);
    g.position.y += bob;
    g.quaternion.slerpQuaternions(startQuat, cam.quaternion, k);
    const sc = THREE.MathUtils.lerp(slot.width, W, k);
    g.scale.set(sc, sc, sc);
    rig.focus.copy(g.position);
  });

  const project = active >= 0 ? PROJECTS[getLayout()?.slots[active]?.projectIndex ?? -1] : undefined;
  return <group ref={group}>{project && <FloaterContent key={project.id} project={project} progress={t} />}</group>;
}

function FloaterContent({ project, progress }: { project: Project; progress: React.MutableRefObject<number> }) {
  const shared = useTexture(project.images.tiles[0]);
  // Clone so animating repeat/offset never touches the wall screens sharing this texture.
  const base = useMemo(() => shared.clone(), [shared]);
  const [hi, setHi] = useState<THREE.Texture | null>(null);
  const [tall, setTall] = useState<THREE.Texture | null>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null!);
  const frameMat = useRef<THREE.MeshBasicMaterial>(null!);

  useEffect(() => {
    let alive = true;
    const prep = (tx: THREE.Texture) => {
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 8;
      return tx;
    };
    loader.load(project.images.desktop, (tx) => alive && setHi(prep(tx)));
    if (project.images.full) {
      loader.load(project.images.full, (tx) => {
        if (!alive) return;
        tx = prep(tx);
        tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
        setTall(tx);
      });
    }
    return () => {
      alive = false;
    };
  }, [project]);

  useEffect(() => () => {
    base.dispose();
  }, [base]);

  useEffect(() => () => {
    hi?.dispose();
    tall?.dispose();
  }, [hi, tall]);

  const map = tall || hi || base;
  const visibleFrac = useMemo(() => {
    const a = project.images.fullAspect;
    return tall && a ? Math.min(1, a / 1.6) : 1;
  }, [tall, project]);

  useFrame(({ clock }) => {
    const k = progress.current;
    if (mat.current) {
      mat.current.opacity = Math.min(1, k * 3 + 0.4);
      const m = mat.current.map!;
      const time = clock.elapsedTime;
      if (tall && visibleFrac < 1) {
        // Scroll the real page top → bottom → top.
        m.repeat.set(1, visibleFrac);
        const cycle = 22;
        const ph = rig.reducedMotion ? 0 : (Math.sin(((time % cycle) / cycle) * Math.PI * 2 - Math.PI / 2) + 1) / 2;
        m.offset.set(0, (1 - visibleFrac) * (1 - ph));
      } else if (!rig.reducedMotion) {
        const z = 0.94;
        m.repeat.set(z, z);
        m.offset.set((1 - z) * (0.5 + Math.sin(time * 0.15) * 0.5), (1 - z) * (0.5 + Math.cos(time * 0.12) * 0.5));
      }
    }
    if (frameMat.current) frameMat.current.opacity = Math.max(0, (k - 0.5) * 2);
  });

  return (
    <>
      <mesh position-z={-0.004} renderOrder={9}>
        <planeGeometry args={[1.012, 0.6372]} />
        <meshBasicMaterial ref={frameMat} color="#FF5733" transparent opacity={0} toneMapped={false} />
      </mesh>
      <mesh renderOrder={10}>
        <planeGeometry args={[1, 0.625]} />
        <meshBasicMaterial ref={mat} map={map} toneMapped={false} transparent />
      </mesh>
    </>
  );
}
