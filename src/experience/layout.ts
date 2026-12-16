// Computes the cylindrical gallery: rows of curved screens around the room.
// Scales automatically from 14 to 100+ projects.
import type { Project } from '../data/projects';

export interface Slot {
  id: number;
  row: number;
  col: number;
  angle: number; // base angle around Y (radians)
  radius: number;
  y: number; // vertical center
  width: number; // arc length
  height: number;
  arc: number; // angular width of the screen
  interactive: boolean;
  projectIndex: number; // -1 for the call-to-action screen
  tile: number; // which tile variant of the project
  isCta: boolean;
}

export interface GalleryLayout {
  slots: Slot[];
  rows: number;
  interactiveRows: number;
  perRow: number;
  baseRadius: number;
  rowStep: number;
  panelWidth: number;
  panelHeight: number;
  topY: number;
  rowRadius: (row: number) => number;
}

export const PANEL_W = 7.2;
export const PANEL_GAP = 0.32;
export const ASPECT = 1.6;

export function buildLayout(projects: Project[], opts: { mobile: boolean }): GalleryLayout {
  const n = Math.max(projects.length, 1);
  const perRow = n <= 14 ? 16 : n <= 30 ? 18 : n <= 120 ? 20 : 24;
  const interactiveRows = n <= 30 ? 6 : n <= 60 ? 7 : 8;
  // Extra rows above the room create the deep "tunnel" seen from the top.
  const tunnelRows = opts.mobile ? 2 : 4;
  const rows = interactiveRows + tunnelRows;

  const panelWidth = PANEL_W;
  const panelHeight = panelWidth / ASPECT;
  const rowStep = panelHeight + 0.3;
  const baseRadius = (perRow * (panelWidth + PANEL_GAP)) / (Math.PI * 2);
  const rowRadius = (row: number) => baseRadius * (1 + row * 0.035);

  const slots: Slot[] = [];
  const ctaCol = 2; // bottom row, a little to the right of the starting view
  let id = 0;
  for (let r = 0; r < rows; r++) {
    const radius = rowRadius(r);
    const scale = radius / baseRadius;
    const w = panelWidth * scale;
    const h = panelHeight * scale;
    const y = 0.35 + h / 2 + r * rowStep + (scale - 1) * r * panelHeight * 0.5;
    const arc = w / radius;
    // Greedy assignment that never repeats a project within `win` screens,
    // including across the seam where the ring closes.
    const win = Math.min(n - 1, 5);
    const rowAssign: number[] = [];
    for (let c = 0; c < perRow; c++) {
      const recent = new Set(rowAssign.slice(Math.max(0, c - win)));
      const wrapNeighbors = c >= perRow - win ? rowAssign.slice(0, win - (perRow - 1 - c)) : [];
      wrapNeighbors.forEach((x) => recent.add(x));
      let k = (r * perRow + c) % n;
      for (let tries = 0; tries < n && recent.has(k); tries++) k = (k + 1) % n;
      rowAssign.push(k);
    }
    for (let c = 0; c < perRow; c++) {
      const isCta = r === 0 && c === ctaCol;
      const k = rowAssign[c];
      const tiles = projects[k]?.images.tiles.length || 1;
      slots.push({
        id: id++,
        row: r,
        col: c,
        angle: (c / perRow) * Math.PI * 2,
        radius,
        y,
        width: w,
        height: h,
        arc,
        interactive: r < interactiveRows,
        projectIndex: isCta ? -1 : k,
        tile: (r + Math.floor((r * perRow + c) / n) + c) % tiles,
        isCta,
      });
    }
  }
  const top = slots[slots.length - 1];
  return {
    slots,
    rows,
    interactiveRows,
    perRow,
    baseRadius,
    rowStep,
    panelWidth,
    panelHeight,
    topY: top.y + top.height / 2,
    rowRadius,
  };
}
