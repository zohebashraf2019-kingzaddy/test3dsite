import { create } from 'zustand';
import * as THREE from 'three';

export type Mode = 'experience' | 'showreel';

interface UIState {
  mode: Mode;
  entered: boolean; // passed the intro
  explored: boolean; // reached the human perspective at least once
  hoveredSlot: number;
  selectedSlot: number;
  selectedProject: number; // index into PROJECTS, -1 none
  ctaRevealed: boolean;
  ctaOpen: boolean;
  expanded: boolean; // fullscreen expanded preview
  sound: boolean;
  viewed: number; // projects opened this visit
  set: (p: Partial<UIState>) => void;
}

export const useUI = create<UIState>((set) => ({
  mode: 'experience',
  entered: false,
  explored: false,
  hoveredSlot: -1,
  selectedSlot: -1,
  selectedProject: -1,
  ctaRevealed: false,
  ctaOpen: false,
  expanded: false,
  sound: false,
  viewed: 0,
  set: (p) => set(p),
}));

// Per-frame mutable state shared between DOM and the WebGL scene (no React renders).
export const rig = {
  progress: 0, // smoothed camera journey 0..1
  target: 0, // scroll-driven target
  override: null as number | null, // showreel drives progress directly
  yaw: 0, // user rotation (radians)
  yawTarget: 0,
  pullback: 0, // showreel: pull back to reveal the whole gallery
  spin: 0, // accumulated gallery rotation
  camera: null as THREE.PerspectiveCamera | null,
  // world transform of every slot (updated each frame by the gallery)
  slotWorld: new Map<number, THREE.Object3D>(),
  dragging: false,
  dragMoved: false,
  floatSlot: -1, // slot currently lifted off the wall
  focus: new THREE.Vector3(0, 3, -6), // depth-of-field focus point
  sinceExplore: 0,
  figureSpot: 0,
  reducedMotion: false,
  mobile: false,
};

export const isReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const isMobileDevice = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
