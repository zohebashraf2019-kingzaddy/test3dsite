import { SITE } from '../../config';
import { useUI } from '../store';

export function CtaOverlay() {
  const open = useUI((s) => s.ctaOpen);
  const set = useUI((s) => s.set);
  return (
    <div className={`cta ${open ? 'cta--open' : ''}`} role="dialog" aria-modal={open} aria-hidden={!open} aria-label="Start your project">
      <div className="cta__inner">
        <span className="eyebrow eyebrow--orange">Your business could be next.</span>
        <h2>
          Let’s build something <em>extraordinary</em> together.
        </h2>
        <p>Every screen in this room started with a conversation. Tell us about yours and hear back from a co-founder.</p>
        <div className="cta__actions">
          <a className="btn btn--orange" href={SITE.contactUrl}>
            [ Start Your Project ]
          </a>
          <a className="btn btn--outline" href={SITE.consultationUrl} target="_blank" rel="noopener noreferrer">
            [ Book a Free Consultation ]
          </a>
        </div>
        <button className="link-btn" onClick={() => set({ ctaOpen: false })}>
          ← Back to gallery
        </button>
      </div>
    </div>
  );
}
