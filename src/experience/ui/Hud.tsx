import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE } from '../../config';
import { PROJECTS, pad2 } from '../../data/projects';
import { rig, useUI } from '../store';
import { getLayout } from '../actions';
import { setSound } from '../audio';

export function Hud({ onSkip, showreelHref }: { onSkip: () => void; showreelHref: string }) {
  const sound = useUI((s) => s.sound);
  const set = useUI((s) => s.set);
  const hovered = useUI((s) => s.hoveredSlot);
  const selected = useUI((s) => s.selectedProject);
  const explored = useUI((s) => s.explored);
  const hoverProject = hovered >= 0 ? getLayout()?.slots[hovered]?.projectIndex ?? -1 : -1;
  const current = selected >= 0 ? selected : hoverProject;
  const p = current >= 0 ? PROJECTS[current] : null;

  return (
    <div className="hud">
      <header className="hud__top">
        <a className="hud__logo" href={SITE.homeUrl} aria-label="Nexora Digital home">
          <img src={SITE.logoMark} alt="" />
          <span>Nexora.</span>
        </a>
        <div className="hud__title">
          <span>The Nexora Experience</span>
          <ModeToggle active="3d" />
        </div>
        <nav className="hud__nav">
          <Link to="/experience/index">Project Index</Link>
          <a href={showreelHref}>Showreel</a>
          <button
            onClick={() => {
              setSound(!sound);
              set({ sound: !sound });
            }}
            aria-pressed={sound}
          >
            Sound {sound ? 'On' : 'Off'}
          </button>
          <a href={SITE.homeUrl}>Exit Experience</a>
        </nav>
      </header>

      {selected < 0 && (
        <div className="hud__bl">
          {p ? (
            <>
              <span className="hud__bl-name">{p.name}</span>
              <span className="hud__bl-cat">{p.category}</span>
            </>
          ) : (
            <>
              <span className="hud__bl-name hud__bl-name--dim">{PROJECTS.length} live websites</span>
              <span className="hud__bl-cat">Reno · Sparks · Winnemucca, Nevada</span>
            </>
          )}
        </div>
      )}

      {selected < 0 && <JourneyIndicator />}

      <div className={`hud__br ${selected >= 0 ? 'hud__br--sel' : ''}`}>
        <span>{p ? pad2(p.number) : '00'}</span>
        <i>/</i>
        <span>{pad2(PROJECTS.length)}</span>
        {!explored && (
          <button className="hud__skip" onClick={onSkip}>
            Skip intro
          </button>
        )}
      </div>
    </div>
  );
}

export function ModeToggle({ active }: { active: '3d' | 'index' }) {
  return (
    <div className="mode-toggle" role="tablist">
      <Link role="tab" aria-selected={active === '3d'} className={active === '3d' ? 'on' : ''} to="/experience">
        3D Experience
      </Link>
      <Link role="tab" aria-selected={active === 'index'} className={active === 'index' ? 'on' : ''} to="/experience/index">
        Project Index
      </Link>
    </div>
  );
}

function JourneyIndicator() {
  const bar = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('Aerial');
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const p = rig.progress;
      if (bar.current) bar.current.style.setProperty('--p', String(p));
      const l = p < 0.35 ? 'Aerial' : p < 0.8 ? 'Descent' : 'Gallery';
      setLabel((o) => (o === l ? o : l));
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="journey" ref={bar}>
      <span className="journey__label">{label}</span>
      <div className="journey__track">
        <i />
        <b />
      </div>
    </div>
  );
}

export function Instructions() {
  const entered = useUI((s) => s.entered);
  const explored = useUI((s) => s.explored);
  const viewed = useUI((s) => s.viewed);
  const selected = useUI((s) => s.selectedSlot);
  const ctaRevealed = useUI((s) => s.ctaRevealed);
  const ctaOpen = useUI((s) => s.ctaOpen);
  const [ctaSeen, setCtaSeen] = useState(false);
  useEffect(() => {
    if (ctaOpen) setCtaSeen(true);
  }, [ctaOpen]);
  useEffect(() => {
    if (!ctaRevealed) return;
    const t = setTimeout(() => setCtaSeen(true), 9000);
    return () => clearTimeout(t);
  }, [ctaRevealed]);
  const [dragged, setDragged] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => window.scrollY > 40 && setScrolled(true);
    const onDrag = () => rig.dragMoved && setDragged(true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointerup', onDrag);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointerup', onDrag);
    };
  }, []);
  let text = '';
  if (entered && !scrolled && !explored) text = rig.mobile ? 'Swipe up to enter.' : 'Scroll to enter.';
  else if (explored && !dragged && viewed === 0) text = rig.mobile ? 'Swipe sideways to explore.' : 'Drag to explore.';
  else if (explored && dragged && viewed === 0) text = 'Select a website to discover more.';
  else if (ctaRevealed && !ctaSeen) text = 'A new screen just lit up. Find the orange one.';
  return (
    <div className={`instructions ${text && selected < 0 ? 'in' : ''}`} aria-live="polite">
      {text && <span>{text}</span>}
      {text.startsWith('Scroll') || text.startsWith('Swipe up') ? <i className="instructions__mouse" /> : null}
    </div>
  );
}

export function Cursor() {
  const el = useRef<HTMLDivElement>(null);
  const hovered = useUI((s) => s.hoveredSlot);
  const cta = hovered >= 0 && getLayout()?.slots[hovered]?.isCta;
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !el.current) return;
      el.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  useEffect(() => {
    document.body.classList.toggle('cursor-view', hovered >= 0);
  }, [hovered]);
  return (
    <div ref={el} className={`cursor ${hovered >= 0 ? 'cursor--on' : ''}`} aria-hidden>
      <span>{cta ? 'START' : 'VIEW'}</span>
    </div>
  );
}
