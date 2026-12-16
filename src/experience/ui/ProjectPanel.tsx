import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PROJECTS, pad2 } from '../../data/projects';
import { SITE } from '../../config';
import { useUI } from '../store';
import { closeSelection, stepProject } from '../actions';

export function ProjectPanel() {
  const idx = useUI((s) => s.selectedProject);
  const expanded = useUI((s) => s.expanded);
  const set = useUI((s) => s.set);
  const [shown, setShown] = useState(idx);
  useEffect(() => {
    if (idx >= 0) setShown(idx);
  }, [idx]);
  const p = shown >= 0 ? PROJECTS[shown] : null;
  if (!p) return null;
  const open = idx >= 0;
  return (
    <>
      <section className={`project ${open ? 'project--open' : ''}`} aria-hidden={!open} aria-label={`${p.name} project details`}>
        <div className="project__count">
          <span>{pad2(p.number)}</span> / {pad2(PROJECTS.length)}
          <span className="project__navm">
            <button aria-label="Previous project" onClick={() => stepProject(-1)}>
              ←
            </button>
            <button aria-label="Next project" onClick={() => stepProject(1)}>
              →
            </button>
            <button aria-label="Close project" onClick={closeSelection}>
              ✕
            </button>
          </span>
        </div>
        <h2 className="project__name" key={p.id}>
          {p.name}
        </h2>
        <p className="project__cat">{p.category}</p>
        <p className="project__loc">{p.location}</p>
        <p className="project__credit">Designed &amp; Developed by Nexora Digital LLC</p>
        <div className="project__actions">
          <a className="btn btn--orange" href={p.url} target="_blank" rel="noopener noreferrer">
            Visit Live Website ↗
          </a>
          <button className="btn btn--outline" onClick={() => set({ expanded: true })}>
            View Project Details
          </button>
          <button className="btn btn--ghost" onClick={closeSelection}>
            Back to Gallery
          </button>
        </div>
      </section>
      {open && (
        <div className="project-nav">
          <button aria-label="Previous project" onClick={() => stepProject(-1)}>
            ←
          </button>
          <button aria-label="Next project" onClick={() => stepProject(1)}>
            →
          </button>
          <button aria-label="Close project" className="project-nav__close" onClick={closeSelection}>
            ✕
          </button>
        </div>
      )}
      {open && expanded && <ExpandedPreview index={shown} onClose={() => set({ expanded: false })} />}
    </>
  );
}

function ExpandedPreview({ index, onClose }: { index: number; onClose: () => void }) {
  const p = PROJECTS[index];
  const [scale, setScale] = useState(1);
  const pinch = useRef<{ d: number; s: number } | null>(null);
  const images = [p.images.full || p.images.desktop, p.images.mobile, ...p.images.sections].filter(Boolean) as string[];

  const dist = (t: React.TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

  return (
    <div className="expanded" role="dialog" aria-modal="true" aria-label={`${p.name} preview`}>
      <div className="expanded__bar">
        <div>
          <span className="eyebrow">
            {pad2(p.number)} / {pad2(PROJECTS.length)} · {p.category}
          </span>
          <h3>{p.name}</h3>
        </div>
        <div className="expanded__zoom">
          <button onClick={() => setScale((s) => Math.max(1, s - 0.25))} aria-label="Zoom out">
            −
          </button>
          <span>{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale((s) => Math.min(3, s + 0.25))} aria-label="Zoom in">
            +
          </button>
          <button onClick={onClose} aria-label="Close preview">
            ✕
          </button>
        </div>
      </div>
      <div className="expanded__body">
        <div
          className="expanded__scroll"
          onTouchStart={(e) => {
            if (e.touches.length === 2) pinch.current = { d: dist(e.touches), s: scale };
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinch.current) {
              e.preventDefault();
              setScale(Math.min(3, Math.max(1, (pinch.current.s * dist(e.touches)) / pinch.current.d)));
            }
          }}
          onTouchEnd={() => (pinch.current = null)}
        >
          <div style={{ width: `${scale * 100}%` }}>
            {images.map((src) => (
              <img key={src} src={src} alt={`${p.name} website screenshot`} loading="lazy" />
            ))}
          </div>
        </div>
        <aside className="expanded__info">
          <p>{p.description}</p>
          <h4>Services provided</h4>
          <ul>
            {p.services.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <h4>Location</h4>
          <p>{p.location}</p>
          <div className="expanded__links">
            <a className="btn btn--orange" href={p.url} target="_blank" rel="noopener noreferrer">
              Visit Live Website ↗
            </a>
            <Link className="btn btn--outline" to={`/experience/index/${p.id}`}>
              Open in Project Index
            </Link>
            <a className="btn btn--ghost" href={SITE.contactUrl}>
              Start a project like this
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
