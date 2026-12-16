// Drop this into the main Nexora site (D:\Nexora\nexora-website) and render it on the
// homepage and the Delivered Projects page. Set EXPERIENCE_URL to wherever /experience is served.
// If the experience is merged into the same app, use a router <Link to="/experience"> instead.

const EXPERIENCE_URL = '/experience';

export function ExploreIn3DButton({ className = '' }: { className?: string }) {
  return (
    <a
      href={EXPERIENCE_URL}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '14px 22px',
        background: '#050505',
        color: '#F5F5F5',
        border: '1px solid rgba(255,87,51,0.7)',
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        textDecoration: 'none',
        boxShadow: '0 0 30px rgba(23,107,255,0.25)',
      }}
    >
      <span
        aria-hidden
        style={{ width: 8, height: 8, borderRadius: '50%', background: '#FF5733', boxShadow: '0 0 10px #FF5733' }}
      />
      Explore in 3D
    </a>
  );
}
