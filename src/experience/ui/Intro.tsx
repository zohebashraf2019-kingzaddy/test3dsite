import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { SITE } from '../../config';
import { rig } from '../store';

export function Intro({ onEnter, onSkip, onShowreel }: { onEnter: () => void; onSkip: () => void; onShowreel: () => void }) {
  const { progress, active, total } = useProgress();
  const [stage, setStage] = useState(rig.reducedMotion ? 3 : 0);
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);

  // Typography sequence
  useEffect(() => {
    if (rig.reducedMotion) return;
    const t = [setTimeout(() => setStage(1), 700), setTimeout(() => setStage(2), 2300), setTimeout(() => setStage(3), 3900)];
    return () => t.forEach(clearTimeout);
  }, []);

  // Count up smoothly toward the real asset progress
  useEffect(() => {
    const id = setInterval(() => {
      setShown((s) => {
        const goal = total === 0 && !active ? 100 : progress;
        return s < goal ? Math.min(goal, s + Math.max(1, (goal - s) * 0.15)) : s;
      });
    }, 40);
    return () => clearInterval(id);
  }, [progress, active, total]);

  const ready = shown >= 99.5 && !active;

  const enter = (fn: () => void) => {
    setLeaving(true);
    setTimeout(fn, rig.reducedMotion ? 0 : 50);
  };

  return (
    <div className={`intro ${leaving ? 'intro--leaving' : ''}`} aria-live="polite">
      <div className="intro__glow" />
      <div className="intro__particles" aria-hidden>
        {Array.from({ length: 36 }).map((_, i) => (
          <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.7}s`, animationDuration: `${9 + (i % 7)}s` }} />
        ))}
      </div>
      <div className="intro__center">
        <img src={SITE.logoMark} alt="Nexora Digital" className={`intro__logo ${stage >= 0 ? 'in' : ''}`} />
        <p className={`intro__line ${stage === 1 ? 'in' : stage > 1 ? 'out' : ''}`}>Every business has a story.</p>
        <p className={`intro__line intro__line--em ${stage === 2 ? 'in' : stage > 2 ? 'out' : ''}`}>We bring it to life.</p>
        <div className={`intro__title ${stage >= 3 ? 'in' : ''}`}>
          <span className="eyebrow">A Digital Exhibition by Nexora Digital LLC</span>
          <h1>The Nexora Experience</h1>
          <div className="intro__actions">
            <button className="btn btn--outline" disabled={!ready} onClick={() => enter(onEnter)}>
              {ready ? '[ Enter the Experience ]' : `Loading ${Math.floor(shown)}%`}
            </button>
            <button className="link-btn" disabled={!ready} onClick={() => enter(onShowreel)}>
              ▶ Watch Showreel
            </button>
          </div>
        </div>
      </div>
      <div className="intro__progress" aria-label={`Loading ${Math.floor(shown)} percent`}>
        <span>{String(Math.floor(shown)).padStart(3, '0')}%</span>
        <i style={{ transform: `scaleX(${shown / 100})` }} />
      </div>
      <button className="intro__skip" disabled={!ready} onClick={() => enter(onSkip)}>
        Skip intro →
      </button>
    </div>
  );
}
