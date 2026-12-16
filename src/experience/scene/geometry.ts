import * as THREE from 'three';

// A screen bent along the inside of a cylinder, centered on angle 0 at (0, 0, -radius),
// facing the center (+Z). UVs are not mirrored when viewed from inside.
export function curvedPanel(radius: number, arc: number, height: number, segments = 24) {
  const geo = new THREE.PlaneGeometry(1, height, segments, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5; // 0..1
    const a = (u - 0.5) * arc;
    pos.setXYZ(i, Math.sin(a) * radius, pos.getY(i), -Math.cos(a) * radius);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// Radial glow texture used for the floor light pool and spot rings.
export function radialTexture(stops: [number, string][], size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// The unoccupied call-to-action screen.
export function ctaTexture(revealed: boolean) {
  const W = 1024, H = 640;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  if (revealed) {
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#ff7a4d');
    grad.addColorStop(0.55, '#ff5733');
    grad.addColorStop(1, '#c2361a');
    g.fillStyle = grad;
  } else {
    g.fillStyle = '#0a0f1f';
  }
  g.fillRect(0, 0, W, H);
  g.strokeStyle = revealed ? 'rgba(255,255,255,0.55)' : 'rgba(255,87,51,0.35)';
  g.setLineDash([18, 14]);
  g.lineWidth = 4;
  g.strokeRect(36, 36, W - 72, H - 72);
  g.setLineDash([]);
  g.fillStyle = revealed ? '#ffffff' : 'rgba(255,87,51,0.55)';
  g.font = '300 120px "Plus Jakarta Sans", Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText('+', W / 2, H / 2 - 40);
  g.font = '600 54px "Plus Jakarta Sans", Arial, sans-serif';
  g.fillText(revealed ? 'YOUR BUSINESS' : 'RESERVED', W / 2, H / 2 + 70);
  g.fillText(revealed ? 'COULD BE NEXT.' : 'FOR WHAT’S NEXT', W / 2, H / 2 + 136);
  if (revealed) {
    g.font = '500 26px "Plus Jakarta Sans", Arial, sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillText('SELECT TO START YOUR PROJECT', W / 2, H - 80);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
