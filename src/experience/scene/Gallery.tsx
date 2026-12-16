import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import type { GalleryLayout, Slot } from '../layout';
import type { Project } from '../../data/projects';
import { rig, useUI } from '../store';
import { curvedPanel, ctaTexture } from './geometry';
import { selectSlot, canInteract } from '../actions';
import { sfx } from '../audio';

const damp = THREE.MathUtils.damp;

export function Gallery({ layout, projects }: { layout: GalleryLayout; projects: Project[] }) {
  const urls = useMemo(() => {
    const s = new Set<string>();
    projects.forEach((p) => p.images.tiles.forEach((t) => s.add(t)));
    return [...s];
  }, [projects]);
  const textures = useTexture(urls);
  const texMap = useMemo(() => {
    const m = new Map<string, THREE.Texture>();
    urls.forEach((u, i) => {
      const t = textures[i];
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = rig.mobile ? 4 : 8;
      t.needsUpdate = true;
      m.set(u, t);
    });
    return m;
  }, [urls, textures]);

  const ctaRevealed = useUI((s) => s.ctaRevealed);
  const ctaTex = useMemo(() => ctaTexture(ctaRevealed), [ctaRevealed]);

  const rows = useMemo(() => {
    const out: Slot[][] = [];
    layout.slots.forEach((s) => (out[s.row] ||= []).push(s));
    return out;
  }, [layout]);

  return (
    <group>
      {rows.map((slots, r) => (
        <Row key={r} row={r} slots={slots} layout={layout} projects={projects} texMap={texMap} ctaTex={ctaTex} />
      ))}
    </group>
  );
}

function Row({
  row,
  slots,
  layout,
  projects,
  texMap,
  ctaTex,
}: {
  row: number;
  slots: Slot[];
  layout: GalleryLayout;
  projects: Project[];
  texMap: Map<string, THREE.Texture>;
  ctaTex: THREE.Texture;
}) {
  const group = useRef<THREE.Group>(null!);
  const s0 = slots[0];
  const geo = useMemo(() => curvedPanel(s0.radius, s0.arc, s0.height), [s0.radius, s0.arc, s0.height]);
  const borderGeo = useMemo(
    () => curvedPanel(s0.radius + 0.04, s0.arc + 0.09 / s0.radius, s0.height + 0.09),
    [s0.radius, s0.arc, s0.height],
  );
  // Lower rows turn faster, like the reference well.
  const speed = 0.55 + ((layout.rows - 1 - row) / Math.max(1, layout.rows - 1)) * 1.1;
  const dir = row % 2 === 0 ? 1 : -0.85;
  useFrame(() => {
    group.current.rotation.y = rig.spin * speed * dir;
  });
  useEffect(() => () => {
    geo.dispose();
    borderGeo.dispose();
  }, [geo, borderGeo]);

  return (
    <group ref={group}>
      {slots.map((slot) => {
        const p = slot.projectIndex >= 0 ? projects[slot.projectIndex] : null;
        const tex = slot.isCta ? ctaTex : texMap.get(p!.images.tiles[slot.tile % p!.images.tiles.length])!;
        return <Panel key={slot.id} slot={slot} geo={geo} borderGeo={borderGeo} texture={tex} />;
      })}
    </group>
  );
}

function Panel({
  slot,
  geo,
  borderGeo,
  texture,
}: {
  slot: Slot;
  geo: THREE.BufferGeometry;
  borderGeo: THREE.BufferGeometry;
  texture: THREE.Texture;
}) {
  const mesh = useRef<THREE.Mesh>(null!);
  const mat = useRef<THREE.MeshBasicMaterial>(null!);
  const borderMat = useRef<THREE.MeshBasicMaterial>(null!);
  const border = useRef<THREE.Mesh>(null!);
  const anchor = useRef<THREE.Object3D>(null!);
  const lift = useRef(0);
  const bright = useRef(0.95);

  useEffect(() => {
    rig.slotWorld.set(slot.id, anchor.current);
    return () => {
      rig.slotWorld.delete(slot.id);
    };
  }, [slot.id]);

  useFrame((_, dt) => {
    const ui = useUI.getState();
    const hovered = ui.hoveredSlot === slot.id;
    const anySel = ui.selectedSlot >= 0 || ui.ctaOpen;
    const anyHover = ui.hoveredSlot >= 0;
    let b = 0.95;
    if (anySel) b = 0.22;
    else if (anyHover) b = hovered ? 1.22 : 0.62;
    if (!slot.interactive) b *= 0.8;
    if (slot.isCta) b = ui.ctaRevealed ? (anySel ? 0.4 : hovered ? 1.6 : 1.35 + Math.sin(performance.now() / 600) * 0.12) : b * 0.8;
    bright.current = damp(bright.current, b, 8, dt);
    mat.current.color.setScalar(bright.current);
    lift.current = damp(lift.current, hovered && !anySel ? 0.6 : 0, 10, dt);
    mesh.current.position.z = lift.current;
    if (border.current) {
      border.current.position.z = lift.current;
      borderMat.current.opacity = damp(borderMat.current.opacity, hovered && !anySel ? 1 : 0, 12, dt);
      border.current.visible = borderMat.current.opacity > 0.01;
    }
    const hidden = rig.floatSlot === slot.id;
    mesh.current.visible = !hidden;
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    if (!slot.interactive || !canInteract()) return;
    e.stopPropagation();
    if (slot.isCta && !useUI.getState().ctaRevealed) return;
    if (useUI.getState().hoveredSlot !== slot.id) {
      useUI.getState().set({ hoveredSlot: slot.id });
      sfx.tick();
    }
  };
  const out = () => {
    if (useUI.getState().hoveredSlot === slot.id) useUI.getState().set({ hoveredSlot: -1 });
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!slot.interactive || !canInteract() || rig.dragMoved) return;
    e.stopPropagation();
    selectSlot(slot.id);
  };

  return (
    <group rotation-y={slot.angle} position-y={slot.y}>
      <mesh
        ref={mesh}
        geometry={geo}
        onPointerOver={over}
        onPointerOut={out}
        onClick={click}
        onDoubleClick={(e) => {
          click(e);
          if (useUI.getState().selectedSlot === slot.id) useUI.getState().set({ expanded: true });
        }}
      >
        <meshBasicMaterial ref={mat} map={texture} toneMapped={false} side={THREE.FrontSide} />
      </mesh>
      {slot.interactive && (
        <mesh ref={border} geometry={borderGeo} visible={false} renderOrder={-1}>
          <meshBasicMaterial ref={borderMat} color="#FF5733" transparent opacity={0} toneMapped={false} depthWrite={false} />
        </mesh>
      )}
      <object3D ref={anchor} position={[0, 0, -slot.radius + 0.05]} />
    </group>
  );
}
