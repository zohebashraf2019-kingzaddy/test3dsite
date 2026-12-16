import * as THREE from 'three';

// Camera journey: aerial (looking straight down the tunnel) → descent →
// third-person behind the figure. p in 0..1.
interface Key {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
  up: THREE.Vector3;
  fov: number;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function makeKeys(topY: number): Key[] {
  return [
    { p: 0, pos: new THREE.Vector3(0, topY + 14, 0.001), look: new THREE.Vector3(0, 0, 0), up: new THREE.Vector3(0, 0, -1), fov: 62 },
    { p: 0.5, pos: new THREE.Vector3(0, 15, 0.001), look: new THREE.Vector3(0, 0, 0), up: new THREE.Vector3(0, 0, -1), fov: 70 },
    { p: 0.8, pos: new THREE.Vector3(0, 4.6, 5.2), look: new THREE.Vector3(0, 3.0, -14), up: new THREE.Vector3(0, 1, 0), fov: 58 },
    { p: 1, pos: new THREE.Vector3(0, 2.25, 7.4), look: new THREE.Vector3(0, 2.75, -14), up: new THREE.Vector3(0, 1, 0), fov: 52 },
  ];
}

const PULL = {
  pos: new THREE.Vector3(0, 24, 21),
  look: new THREE.Vector3(0, 7, -4),
  up: new THREE.Vector3(0, 1, 0),
  fov: 64,
};

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const yAxis = new THREE.Vector3(0, 1, 0);

export interface Pose {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  up: THREE.Vector3;
  fov: number;
}

export function samplePose(keys: Key[], p: number, yaw: number, pullback: number, dolly: number, out: Pose) {
  p = THREE.MathUtils.clamp(p, 0, 1);
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1].p) i++;
  const a = keys[i], b = keys[i + 1];
  const t = smooth(THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1));
  out.pos.lerpVectors(a.pos, b.pos, t);
  out.look.lerpVectors(a.look, b.look, t);
  out.up.lerpVectors(a.up, b.up, t).normalize();
  out.fov = THREE.MathUtils.lerp(a.fov, b.fov, t);

  if (pullback > 0) {
    const k = smooth(pullback);
    out.pos.lerp(PULL.pos, k);
    out.look.lerp(PULL.look, k);
    out.up.lerp(PULL.up, k).normalize();
    out.fov = THREE.MathUtils.lerp(out.fov, PULL.fov, k);
  }

  // Move closer while a project is open.
  if (dolly > 0) {
    tmpA.subVectors(out.look, out.pos).normalize().multiplyScalar(dolly * 1.4);
    out.pos.add(tmpA);
  }

  // Subtle unwinding rotation during the descent + user yaw.
  const twist = (1 - smooth(p)) * 1.1;
  const ang = yaw + twist;
  out.pos.applyAxisAngle(yAxis, ang);
  tmpB.copy(out.look).applyAxisAngle(yAxis, ang);
  out.look.copy(tmpB);
  out.up.applyAxisAngle(yAxis, ang);
  return out;
}
