import * as THREE from 'three';
import { rig, useUI } from './store';
import { PROJECTS } from '../data/projects';
import type { GalleryLayout } from './layout';
import { sfx } from './audio';

let layoutRef: GalleryLayout | null = null;
export const setLayout = (l: GalleryLayout) => (layoutRef = l);
export const getLayout = () => layoutRef;

export function canInteract() {
  const ui = useUI.getState();
  return ui.entered && ui.mode === 'experience' && rig.progress > 0.55 && !ui.ctaOpen && !ui.expanded;
}

export function selectSlot(id: number) {
  const l = layoutRef;
  if (!l) return;
  const slot = l.slots[id];
  if (!slot) return;
  const ui = useUI.getState();
  if (slot.isCta) {
    if (ui.ctaRevealed) {
      ui.set({ ctaOpen: true, hoveredSlot: -1, selectedSlot: -1, selectedProject: -1 });
      sfx.whoosh();
    }
    return;
  }
  ui.set({
    selectedSlot: id,
    selectedProject: slot.projectIndex,
    hoveredSlot: -1,
    viewed: ui.viewed + 1,
  });
  sfx.whoosh();
}

export function closeSelection() {
  useUI.getState().set({ selectedSlot: -1, selectedProject: -1, expanded: false, ctaOpen: false });
}

const v = new THREE.Vector3();
const camDir = new THREE.Vector3();

// Choose the screen showing this project that is closest to where the visitor is looking.
export function slotForProject(projectIndex: number): number {
  const l = layoutRef;
  if (!l) return -1;
  const cam = rig.camera;
  let best = -1;
  let bestScore = Infinity;
  if (cam) cam.getWorldDirection(camDir);
  for (const s of l.slots) {
    if (!s.interactive || s.projectIndex !== projectIndex) continue;
    const a = rig.slotWorld.get(s.id);
    let score = s.row * 2;
    if (a && cam) {
      a.getWorldPosition(v);
      v.sub(cam.position).normalize();
      score += (1 - v.dot(camDir)) * 10;
    }
    if (score < bestScore) {
      bestScore = score;
      best = s.id;
    }
  }
  return best;
}

export function selectProject(projectIndex: number) {
  const n = PROJECTS.length;
  const idx = ((projectIndex % n) + n) % n;
  const id = slotForProject(idx);
  if (id >= 0) selectSlot(id);
}

export function stepProject(delta: number) {
  const ui = useUI.getState();
  const cur = ui.selectedProject >= 0 ? ui.selectedProject : delta > 0 ? -1 : 0;
  selectProject(cur + delta);
}
