import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PROJECTS, pad2, projectBySlug, type Project } from '../data/projects';
import { FILTERS, SITE } from '../config';
import { ModeToggle } from '../experience/ui/Hud';
import pins from '../data/pinterest.json';

const pinFor = (id: string) => (pins as Record<string, { image: string; title: string; description: string; alt: string }>)[id];

export function shareUrl(p: Project) {
  return `${SITE.publicOrigin}/experience/project/${p.id}`;
}

export function pinterestUrl(p: Project) {
  const pin = pinFor(p.id);
  const media = `${SITE.publicOrigin}${pin?.image || p.images.desktop}`;
  const desc = pin?.description || `${p.name} — ${p.category}. Website designed & developed by Nexora Digital LLC.`;
  return `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl(p))}&media=${encodeURIComponent(media)}&description=${encodeURIComponent(desc)}`;
}

export async function shareProject(p: Project) {
  const url = shareUrl(p);
  try {
    if (navigator.share) {
      await navigator.share({ title: `${p.name} · Nexora Digital`, text: `${p.name} — designed & developed by Nexora Digital LLC`, url });
      return 'shared';
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'cancelled';
  }
}

// Card heights vary to create the masonry rhythm. Tall cards need a full-page
// capture (npm run capture-projects); until then hero shots use wide/square cards.
const SHAPES = ['tall', 'wide', 'square', 'tall', 'wide', 'xtall'] as const;
const SHORT = ['wide', 'square', 'wide', 'cinema', 'square', 'wide'] as const;
const shapeFor = (p: Project, i: number) => (p.images.full ? SHAPES[i % SHAPES.length] : SHORT[i % SHORT.length]);

export function ProjectIndex({ fallbackNotice = false }: { fallbackNotice?: boolean }) {
  const [filter, setFilter] = useState('all');
  const { slug } = useParams();
  const navigate = useNavigate();
  const open = projectBySlug(slug);
  const list = useMemo(() => (filter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.filters.includes(filter))), [filter]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: PROJECTS.length };
    PROJECTS.forEach((p) => p.filters.forEach((f) => (c[f] = (c[f] || 0) + 1)));
    return c;
  }, []);

  useEffect(() => {
    document.title = open ? `${open.name} · Project Index · Nexora Digital` : 'Project Index · The Nexora Experience';
  }, [open]);

  return (
    <div className="index">
      <header className="index__top">
        <a className="hud__logo" href={SITE.homeUrl}>
          <img src={SITE.logoMark} alt="" />
          <span>Nexora.</span>
        </a>
        {!fallbackNotice && <ModeToggle active="index" />}
        <a className="index__exit" href={SITE.homeUrl}>
          Exit
        </a>
      </header>
      {fallbackNotice && (
        <p className="index__notice">Your device doesn’t support the 3D exhibition, so here is every project in the Project Index.</p>
      )}
      <section className="index__hero">
        <span className="eyebrow eyebrow--orange">The Nexora Experience · Project Index</span>
        <h1>
          {PROJECTS.length} websites. <em>All live.</em>
        </h1>
        <p>Every project below was designed and developed by Nexora Digital LLC for a real business. Hover to scroll a site, open the details, or pin your favorites.</p>
      </section>
      <nav className="filters" aria-label="Filter projects">
        {FILTERS.map((f) => (
          <button key={f.id} className={filter === f.id ? 'on' : ''} onClick={() => setFilter(f.id)} disabled={!counts[f.id]}>
            {f.label}
            <sup>{counts[f.id] || 0}</sup>
          </button>
        ))}
      </nav>
      <div className="masonry">
        {list.map((p, i) => (
          <Card key={p.id} p={p} shape={shapeFor(p, i)} onOpen={() => navigate(`/experience/index/${p.id}`)} />
        ))}
        <a className="card card--cta" href={SITE.contactUrl}>
          <span>+</span>
          <strong>Your business could be next.</strong>
          <em>Start your project →</em>
        </a>
      </div>
      {open && <Detail p={open} onClose={() => navigate('/experience/index')} />}
    </div>
  );
}

function Card({ p, shape, onOpen }: { p: Project; shape: string; onOpen: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState('');
  const img = shape === 'xtall' || shape === 'tall' ? p.images.full || p.images.desktop : shape === 'square' ? p.images.tiles[2] || p.images.desktop : p.images.desktop;
  return (
    <article className={`card card--${shape}`}>
      <button className="card__shot" onClick={onOpen} aria-label={`Open ${p.name} details`}>
        <img
          src={img}
          alt={`${p.name} website by Nexora Digital`}
          loading="lazy"
          className={loaded ? 'loaded' : ''}
          onLoad={() => setLoaded(true)}
        />
        <span className="card__num">{pad2(p.number)}</span>
      </button>
      <div className="card__body">
        <h3>{p.name}</h3>
        <p>{p.category}</p>
        <div className="card__actions">
          <a href={p.url} target="_blank" rel="noopener noreferrer">
            Live site ↗
          </a>
          <button onClick={onOpen}>Details</button>
          <a href={pinterestUrl(p)} target="_blank" rel="noopener noreferrer" className="pin">
            Save
          </a>
          <button
            onClick={async () => {
              const r = await shareProject(p);
              if (r === 'copied') {
                setNote('Link copied');
                setTimeout(() => setNote(''), 1800);
              }
            }}
          >
            {note || 'Share'}
          </button>
        </div>
      </div>
    </article>
  );
}

function Detail({ p, onClose }: { p: Project; onClose: () => void }) {
  const pin = pinFor(p.id);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.documentElement.classList.add('lock');
    return () => {
      window.removeEventListener('keydown', k);
      document.documentElement.classList.remove('lock');
    };
  }, [onClose]);
  return (
    <div className="detail" role="dialog" aria-modal="true" aria-label={`${p.name} details`} onClick={onClose}>
      <div className="detail__panel" onClick={(e) => e.stopPropagation()}>
        <button className="detail__close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <div className="detail__media">
          <div className="detail__scroll">
            <img src={p.images.full || p.images.desktop} alt={`${p.name} website screenshot`} />
          </div>
          {p.images.sections.length > 0 && (
            <div className="detail__thumbs">
              {p.images.sections.map((s) => (
                <img key={s} src={s} alt={`${p.name} page`} loading="lazy" />
              ))}
            </div>
          )}
        </div>
        <div className="detail__info">
          <span className="eyebrow">
            {pad2(p.number)} / {pad2(PROJECTS.length)}
          </span>
          <h2>{p.name}</h2>
          <p className="detail__cat">
            {p.category} · {p.location}
          </p>
          <p>{p.description}</p>
          <h4>Services</h4>
          <ul>
            {p.services.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p className="detail__credit">Designed &amp; Developed by Nexora Digital LLC</p>
          <div className="detail__actions">
            <a className="btn btn--orange" href={p.url} target="_blank" rel="noopener noreferrer">
              Visit Live Website ↗
            </a>
            <Link className="btn btn--outline" to={`/experience/project/${p.id}`}>
              See it in 3D
            </Link>
            <a className="btn btn--ghost" href={pinterestUrl(p)} target="_blank" rel="noopener noreferrer">
              Save to Pinterest
            </a>
            {pin && (
              <a className="btn btn--ghost" href={pin.image} download>
                Download Pin (1000×1500)
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
