import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';
import { Scene } from './scene/Scene';
import { buildLayout } from './layout';
import { PROJECTS, projectBySlug } from '../data/projects';
import { hasWebGL, isMobileDevice, isReducedMotion, rig, useUI, type Mode } from './store';
import { closeSelection, selectProject, setLayout, stepProject } from './actions';
import { Intro } from './ui/Intro';
import { Cursor, Hud, Instructions } from './ui/Hud';
import { ProjectPanel } from './ui/ProjectPanel';
import { CtaOverlay } from './ui/CtaOverlay';
import { Showreel } from './Showreel';
import { ProjectIndex } from '../index/ProjectIndex';
import { SITE } from '../config';

gsap.registerPlugin(ScrollTrigger);

export default function ExperiencePage({ mode = 'experience' }: { mode?: Mode }) {
  const webgl = useMemo(() => hasWebGL(), []);
  if (!webgl) return <ProjectIndex fallbackNotice />;
  return <Experience mode={mode} />;
}

function Experience({ mode }: { mode: Mode }) {
  const mobile = useMemo(() => isMobileDevice(), []);
  const reduced = useMemo(() => isReducedMotion(), []);
  rig.mobile = mobile;
  rig.reducedMotion = reduced;
  const quality: 'high' | 'low' = mobile ? 'low' : 'high';
  const layout = useMemo(() => buildLayout(PROJECTS, { mobile }), [mobile]);
  setLayout(layout);
  // Debug/automation handle (used by render tests and screen recording scripts).
  (window as unknown as { __nexora: unknown }).__nexora = { rig, ui: useUI, selectProject, closeSelection };

  const [search] = useSearchParams();
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const entered = useUI((s) => s.entered);
  const explored = useUI((s) => s.explored);
  const selectedProject = useUI((s) => s.selectedProject);
  const set = useUI((s) => s.set);
  const spacer = useRef<HTMLDivElement>(null);
  const [introDone, setIntroDone] = useState(mode === 'showreel');

  // Reset shared state on mount.
  useEffect(() => {
    set({ mode, entered: mode === 'showreel', explored: false, selectedSlot: -1, selectedProject: -1, hoveredSlot: -1, ctaOpen: false, expanded: false, viewed: 0, ctaRevealed: false });
    rig.target = 0;
    rig.progress = 0;
    rig.override = mode === 'showreel' ? 0 : null;
    rig.yaw = rig.yawTarget = 0;
    rig.pullback = 0;
    rig.sinceExplore = 0;
    window.scrollTo(0, 0);
    document.title = mode === 'showreel' ? 'Showreel · The Nexora Experience' : 'The Nexora Experience · Nexora Digital LLC';
    return () => {
      rig.override = null;
      document.documentElement.classList.remove('lock');
    };
  }, [mode, set]);

  // Lock scrolling until the visitor enters.
  useEffect(() => {
    document.documentElement.classList.toggle('lock', !entered || mode === 'showreel');
  }, [entered, mode]);

  // Scroll drives the camera journey (and reverses it).
  useEffect(() => {
    if (!entered || mode !== 'experience' || !spacer.current) return;
    const st = ScrollTrigger.create({
      trigger: spacer.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        rig.target = self.progress;
      },
    });
    rig.target = st.progress;
    return () => st.kill();
  }, [entered, mode]);

  const pendingSlug = useRef<string | null>(null);
  const routeSlug = params['*']?.startsWith('project/') ? params['*'].slice('project/'.length) : null;

  const skipToGallery = useCallback(() => {
    set({ entered: true });
    setIntroDone(true);
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: max, behavior: 'auto' });
      rig.target = 1;
      if (reduced) rig.progress = 1;
    });
  }, [reduced, set]);

  const enter = useCallback(() => {
    set({ entered: true });
    setIntroDone(true);
    window.scrollTo(0, 0);
    if (routeSlug) {
      pendingSlug.current = routeSlug;
      skipToGallery();
    }
  }, [routeSlug, set, skipToGallery]);

  // Shared project links: /experience/project/:slug
  useEffect(() => {
    if (!routeSlug || !entered) return;
    const p = projectBySlug(routeSlug);
    if (!p) return;
    const idx = PROJECTS.indexOf(p);
    if (!explored) {
      pendingSlug.current = routeSlug;
      return;
    }
    if (useUI.getState().selectedProject !== idx) setTimeout(() => selectProject(idx), 250);
  }, [routeSlug, entered, explored]);

  useEffect(() => {
    if (explored && pendingSlug.current) {
      const p = projectBySlug(pendingSlug.current);
      pendingSlug.current = null;
      if (p) setTimeout(() => selectProject(PROJECTS.indexOf(p)), 400);
    }
  }, [explored]);

  // Keep the URL in sync with the open project (shareable + browser back closes it).
  useEffect(() => {
    if (mode !== 'experience' || !entered) return;
    const p = selectedProject >= 0 ? PROJECTS[selectedProject] : null;
    const want = p ? `/experience/project/${p.id}` : '/experience';
    if (location.pathname !== want) {
      if (!p && routeSlug === null) return;
      navigate(want, { replace: !!routeSlug && !!p });
    }
    document.title = p ? `${p.name} · The Nexora Experience` : 'The Nexora Experience · Nexora Digital LLC';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProject]);

  useEffect(() => {
    if (mode !== 'experience') return;
    if (!routeSlug && useUI.getState().selectedProject >= 0) closeSelection();
  }, [routeSlug, mode]);

  // Keyboard
  useEffect(() => {
    if (mode !== 'experience') return;
    const onKey = (e: KeyboardEvent) => {
      const ui = useUI.getState();
      if (!ui.entered) return;
      if (e.key === 'Escape') {
        if (ui.expanded) ui.set({ expanded: false });
        else closeSelection();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (!ui.explored) return;
        e.preventDefault();
        stepProject(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  // Drag / swipe to rotate; swipe between projects when one is open.
  const drag = useRef({ down: false, x: 0, y: 0, sx: 0, sy: 0 });
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { down: true, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
    rig.dragMoved = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down || mode !== 'experience') return;
    const dx = e.clientX - d.x;
    d.x = e.clientX;
    d.y = e.clientY;
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) rig.dragMoved = true;
    if (useUI.getState().selectedSlot >= 0 || useUI.getState().ctaOpen) return;
    rig.yawTarget += dx * (mobile ? 0.008 : 0.0045);
    if (rig.dragMoved) useUI.getState().hoveredSlot >= 0 && set({ hoveredSlot: -1 });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    d.down = false;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (useUI.getState().selectedSlot >= 0 && e.pointerType !== 'mouse' && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      stepProject(dx < 0 ? 1 : -1);
    }
    setTimeout(() => (rig.dragMoved = false), 0);
  };

  const vertical = mode === 'showreel' && search.get('format') === 'vertical';
  const clean = search.get('clean') === '1';

  return (
    <div className={`exp ${mode === 'showreel' ? 'exp--showreel' : ''}`}>
      <div className={`stage ${vertical ? 'stage--vertical' : ''}`}>
        <div
          className="stage__canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (drag.current.down = false)}
        >
          <Canvas
            dpr={mobile ? [1, 1.5] : [1, 2]}
            shadows={quality === 'high'}
            gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, preserveDrawingBuffer: false }}
            camera={{ fov: 62, near: 0.1, far: 260, position: [0, 70, 0.01] }}
            onPointerMissed={() => useUI.getState().hoveredSlot >= 0 && set({ hoveredSlot: -1 })}
          >
            <Scene layout={layout} projects={PROJECTS} quality={quality} />
          </Canvas>
        </div>
        {mode === 'showreel' && <Showreel clean={clean} vertical={vertical} />}
      </div>

      {mode === 'experience' && (
        <>
          <div ref={spacer} className="spacer" style={{ height: mobile ? '420vh' : '520vh' }} aria-hidden />
          {introDone && <Hud onSkip={skipToGallery} showreelHref="/experience/showreel" />}
          {introDone && <Instructions />}
          {introDone && <ProjectPanel />}
          <CtaOverlay />
          {!mobile && <Cursor />}
          {!introDone && (
            <Intro onEnter={enter} onSkip={skipToGallery} onShowreel={() => (window.location.href = '/experience/showreel')} />
          )}
        </>
      )}
      <noscript>
        <a href={SITE.deliveredProjectsUrl}>View delivered projects</a>
      </noscript>
    </div>
  );
}
