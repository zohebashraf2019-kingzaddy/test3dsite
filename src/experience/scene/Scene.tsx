import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, DepthOfField, N8AO, Noise } from '@react-three/postprocessing';
import type { DepthOfFieldEffect } from 'postprocessing';
import { Gallery } from './Gallery';
import { Room } from './Room';
import { Figure } from './Figure';
import { FloatingPreview } from './FloatingPreview';
import { makeKeys, samplePose, type Pose } from './cameraPath';
import { rig, useUI } from '../store';
import type { GalleryLayout } from '../layout';
import type { Project } from '../../data/projects';

export function Scene({ layout, projects, quality }: { layout: GalleryLayout; projects: Project[]; quality: 'high' | 'low' }) {
  return (
    <>
      <CameraRig layout={layout} />
      <Room layout={layout} quality={quality} />
      <Suspense fallback={null}>
        <Gallery layout={layout} projects={projects} />
        <FloatingPreview />
      </Suspense>
      <Figure />
      <Effects quality={quality} />
    </>
  );
}

function CameraRig({ layout }: { layout: GalleryLayout }) {
  const keys = useMemo(() => makeKeys(layout.topY), [layout.topY]);
  const pose = useRef<Pose>({ pos: new THREE.Vector3(), look: new THREE.Vector3(), up: new THREE.Vector3(), fov: 60 });
  const dolly = useRef(0);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    rig.camera = camera;
  }, [camera]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const ui = useUI.getState();
    // Smooth the journey (scroll or showreel).
    const goal = rig.override ?? rig.target;
    rig.progress = rig.reducedMotion ? goal : THREE.MathUtils.damp(rig.progress, goal, 3.2, dt);
    rig.yaw = THREE.MathUtils.damp(rig.yaw, rig.yawTarget, 6, dt);
    const selected = ui.selectedSlot >= 0 || ui.ctaOpen;
    dolly.current = THREE.MathUtils.damp(dolly.current, selected ? 1 : 0, 2.5, dt);

    // Gallery rotation: faster high up, settles when the visitor reaches the floor.
    const explore = THREE.MathUtils.smoothstep(rig.progress, 0.72, 0.97);
    const rate = rig.reducedMotion ? 0 : selected ? 0 : 0.06 * (1 - explore * 0.93) + (ui.entered ? 0 : 0.02);
    rig.spin += rate * dt;

    samplePose(keys, rig.progress, rig.yaw, rig.pullback, dolly.current, pose.current);
    camera.position.copy(pose.current.pos);
    camera.up.copy(pose.current.up);
    camera.lookAt(pose.current.look);
    // Widen the view on portrait screens so the room still reads as a room.
    const fov = camera.aspect < 1 ? pose.current.fov * (1 + (1 - camera.aspect) * 0.42) : pose.current.fov;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // Exploration bookkeeping + call-to-action reveal.
    if (rig.progress > 0.93 && !ui.explored && ui.entered) ui.set({ explored: true });
    if (ui.explored && !selected) rig.sinceExplore += dt;
    if (!ui.ctaRevealed && ui.explored && (ui.viewed >= 2 || rig.sinceExplore > 18)) ui.set({ ctaRevealed: true });
  });
  return null;
}

function Effects({ quality }: { quality: 'high' | 'low' }) {
  const dof = useRef<DepthOfFieldEffect>(null);
  const bokeh = useRef(0);
  useFrame((_, dt) => {
    const ui = useUI.getState();
    const on = ui.selectedSlot >= 0 || ui.ctaOpen;
    bokeh.current = THREE.MathUtils.damp(bokeh.current, on ? 4.5 : 0, 3, dt);
    if (dof.current) {
      dof.current.bokehScale = bokeh.current;
      dof.current.target = rig.focus;
    }
  });
  if (quality === 'low') {
    return (
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.82} luminanceSmoothing={0.2} />
        <Vignette eskil={false} offset={0.28} darkness={0.75} />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer multisampling={0}>
      <N8AO halfRes aoRadius={1.6} intensity={1.6} distanceFalloff={0.6} quality="performance" />
      <DepthOfField ref={dof} focusRange={2.6} bokehScale={0} height={540} />
      <Bloom mipmapBlur intensity={0.6} luminanceThreshold={0.82} luminanceSmoothing={0.2} />
      <Noise opacity={0.035} premultiply />
      <Vignette eskil={false} offset={0.26} darkness={0.78} />
    </EffectComposer>
  );
}
