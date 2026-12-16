import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { rig, useUI } from './store';
import { closeSelection, selectProject } from './actions';
import { PROJECTS, pad2 } from '../data/projects';
import { SITE } from '../config';

// 30-second cinematic autoplay. ?format=vertical for 9:16, ?clean=1 hides controls (for screen recording).
const FEATURED = ['chapo-sports-bar', 'one-west-kitchen', 'zona-nea-latin-lounge'];

export function Showreel({ clean, vertical }: { clean: boolean; vertical: boolean }) {
  const [card, setCard] = useState<'logo' | 'none' | 'end'>('logo');
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const selected = useUI((s) => s.selectedProject);

  useEffect(() => {
    const proxy = { p: 0, pull: 0 };
    rig.override = 0;
    rig.pullback = 0;
    rig.progress = 0;
    rig.yaw = rig.yawTarget = 0;
    setCard('logo');
    setDone(false);
    closeSelection();
    useUI.getState().set({ entered: true, explored: false });
    const idx = FEATURED.map((id) => PROJECTS.findIndex((p) => p.id === id)).filter((i) => i >= 0);
    const t = gsap.timeline({
      onUpdate: () => {
        rig.override = proxy.p;
        rig.pullback = proxy.pull;
      },
      onComplete: () => setDone(true),
    });
    t.call(() => setCard('logo'), [], 0)
      .call(() => setCard('none'), [], 2)
      .to(proxy, { p: 0.06, duration: 3, ease: 'none' }, 2)
      .to(proxy, { p: 0.78, duration: 3, ease: 'power1.inOut' }, 5)
      .to(proxy, { p: 1, duration: 3, ease: 'power2.out' }, 8)
      .call(() => useUI.getState().set({ explored: true }), [], 10.8);
    idx.forEach((pi, k) => {
      t.call(() => selectProject(pi), [], 11 + k * 3);
    });
    t.call(() => closeSelection(), [], 20)
      .to(proxy, { pull: 1, duration: 4.6, ease: 'power2.inOut' }, 20.2)
      .call(() => setCard('end'), [], 25)
      .to({}, { duration: 5 }, 25);
    tl.current = t;
    return () => {
      t.kill();
      rig.override = null;
      rig.pullback = 0;
    };
  }, [run]);

  const p = selected >= 0 ? PROJECTS[selected] : null;

  return (
    <div className={`reel ${clean ? 'reel--clean' : ''} ${vertical ? 'reel--vertical' : ''}`}>
      <div className={`reel__card ${card === 'logo' ? 'in' : ''}`}>
        <img src={SITE.logoMark} alt="Nexora Digital" />
        <span>Nexora Digital</span>
      </div>
      <div className={`reel__project ${p ? 'in' : ''}`}>
        {p && (
          <>
            <span className="eyebrow">
              {pad2(p.number)} / {pad2(PROJECTS.length)}
            </span>
            <h2 key={p.id}>{p.name}</h2>
            <p>
              {p.category} · {p.location}
            </p>
          </>
        )}
      </div>
      <div className={`reel__card reel__card--end ${card === 'end' ? 'in' : ''}`}>
        <img src={SITE.logoMark} alt="Nexora Digital" />
        <h2>Your business could be next.</h2>
        <span>{SITE.domain}</span>
      </div>
      {!clean && (
        <div className="reel__controls">
          <Link to="/experience">← Back to experience</Link>
          <a href={`/experience/showreel${vertical ? '' : '?format=vertical'}`}>{vertical ? '16:9 desktop' : '9:16 vertical'}</a>
          <a href={`/experience/showreel?clean=1${vertical ? '&format=vertical' : ''}`}>Recording mode</a>
          {done && <button onClick={() => setRun((r) => r + 1)}>↻ Replay</button>}
        </div>
      )}
    </div>
  );
}
