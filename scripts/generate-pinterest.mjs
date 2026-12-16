// npm run pinterest
// Builds a 1000x1500 (2:3) Pinterest image for every published project from its
// real screenshots, plus src/data/pinterest.json with titles, alt text,
// descriptions and destination URLs used by the "Save to Pinterest" buttons.
// If a project has a mobile capture (npm run capture-projects), a phone mockup is added.

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public', 'pinterest');
const projects = JSON.parse(await fs.readFile(path.join(ROOT, 'src/data/projects.json'), 'utf8'));
const manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'src/data/portfolio-manifest.json'), 'utf8'));
const SITE = 'www.nexoradigital.live';
const ORIGIN = process.env.PUBLIC_ORIGIN || 'https://www.nexoradigital.live';
const W = 1000, H = 1500;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hex = (h) => h.replace('#', '');
function shade(h, k) {
  const n = parseInt(hex(h), 16);
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
}
function wrap(text, max) {
  const words = text.split(' ');
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if ((cur + ' ' + w).trim().length > max) lines.push(w);
    else lines[lines.length - 1] = (cur + ' ' + w).trim();
  }
  return lines;
}

await fs.mkdir(OUT, { recursive: true });
const mark = await sharp(path.join(ROOT, 'public/brand/nexora-mark.png')).resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
const pins = {};

for (const p of projects.filter((x) => x.published && manifest[x.id])) {
  const m = manifest[p.id];
  const brand = p.brand || '#FF5733';
  const deep = shade(brand, 0.22);
  const desktopSrc = path.join(ROOT, 'public', m.desktop);
  const mobileSrc = m.mobile ? path.join(ROOT, 'public', m.mobile) : null;

  // Desktop mockup (browser window)
  const dW = mobileSrc ? 860 : 900;
  const dH = Math.round(dW / 1.6);
  const shot = await sharp(desktopSrc).resize(dW, dH, { fit: 'cover', position: 'top' }).png().toBuffer();
  const barH = 34;
  const browserSvg = Buffer.from(`<svg width="${dW + 16}" height="${dH + barH + 16}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="${dW + 16}" height="${dH + barH + 16}" rx="18" fill="#0d1222"/>
    <circle cx="26" cy="${8 + barH / 2}" r="6" fill="#ff5f57"/><circle cx="46" cy="${8 + barH / 2}" r="6" fill="#febc2e"/><circle cx="66" cy="${8 + barH / 2}" r="6" fill="#28c840"/>
    <rect x="96" y="${barH / 2 - 3}" width="${dW - 180}" height="22" rx="11" fill="#1b2135"/>
    <text x="${96 + 14}" y="${barH / 2 + 12}" font-family="Arial, Helvetica, sans-serif" font-size="13" fill="#9aa4bf">${esc(p.url.replace(/^https?:\/\//, ''))}</text>
  </svg>`);
  const browser = await sharp(browserSvg).composite([{ input: shot, left: 8, top: barH + 8 }]).png().toBuffer();

  const layers = [];
  const bx = Math.round((W - (dW + 16)) / 2) - (mobileSrc ? 30 : 0);
  const by = 330;
  layers.push({ input: browser, left: bx, top: by });

  if (mobileSrc) {
    const pw = 250, ph = Math.round(pw * (844 / 390));
    const phone = await sharp(mobileSrc).resize(pw, ph, { fit: 'cover', position: 'top' }).png().toBuffer();
    const frameSvg = Buffer.from(`<svg width="${pw + 24}" height="${ph + 24}" xmlns="http://www.w3.org/2000/svg"><rect width="${pw + 24}" height="${ph + 24}" rx="38" fill="#05070d"/><rect x="${(pw + 24) / 2 - 40}" y="16" width="80" height="18" rx="9" fill="#000"/></svg>`);
    const mask = Buffer.from(`<svg width="${pw}" height="${ph}" xmlns="http://www.w3.org/2000/svg"><rect width="${pw}" height="${ph}" rx="28" fill="#fff"/></svg>`);
    const rounded = await sharp(phone).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    const phoneImg = await sharp(frameSvg).composite([{ input: rounded, left: 12, top: 12 }]).png().toBuffer();
    layers.push({ input: phoneImg, left: W - pw - 24 - 40, top: by + dH - 120 });
  }

  const nameLines = wrap(p.name.toUpperCase(), 18);
  const nameSize = nameLines.length > 1 ? 64 : 76;
  const textTop = mobileSrc ? 1170 : 1030;
  const overlay = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <text x="${64 + 76}" y="122" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="#fff">Nexora<tspan fill="#FF5733">.</tspan></text>
    <text x="${64 + 76}" y="152" font-family="Arial, Helvetica, sans-serif" font-size="15" letter-spacing="4" fill="rgba(255,255,255,0.6)">NEXORA DIGITAL LLC</text>
    <text x="64" y="240" font-family="Arial, Helvetica, sans-serif" font-size="18" letter-spacing="6" fill="#FF5733">PROJECT SHOWCASE</text>
    ${nameLines
      .map((l, i) => `<text x="64" y="${textTop + i * (nameSize + 6)}" font-family="Georgia, 'DejaVu Serif', 'Times New Roman', serif" font-size="${nameSize}" fill="#fff">${esc(l)}</text>`)
      .join('')}
    <text x="64" y="${textTop + nameLines.length * (nameSize + 6) + 18}" font-family="Arial, Helvetica, sans-serif" font-size="24" letter-spacing="3" fill="rgba(255,255,255,0.82)">${esc(p.category.toUpperCase())}</text>
    <text x="64" y="${textTop + nameLines.length * (nameSize + 6) + 56}" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="rgba(255,255,255,0.6)">${esc(p.location)}</text>
    ${mobileSrc ? '' : wrap(p.description, 62).slice(0, 3).map((l, i) => `<text x="64" y="${textTop + nameLines.length * (nameSize + 6) + 118 + i * 34}" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="rgba(255,255,255,0.72)">${esc(l)}</text>`).join('')}
    <line x1="64" y1="${H - 128}" x2="${W - 64}" y2="${H - 128}" stroke="rgba(255,255,255,0.18)"/>
    <text x="64" y="${H - 78}" font-family="Arial, Helvetica, sans-serif" font-size="20" letter-spacing="2" fill="#fff">Designed by Nexora Digital LLC</text>
    <text x="${W - 64}" y="${H - 78}" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="20" fill="#FF5733">${SITE}</text>
  </svg>`);

  const bg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="g" cx="50%" cy="34%" r="75%"><stop offset="0" stop-color="${shade(brand, 0.55)}"/><stop offset="0.55" stop-color="${deep}"/><stop offset="1" stop-color="#050505"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <rect x="0" y="${H - 8}" width="${W}" height="8" fill="#FF5733"/>
  </svg>`);

  const file = `${p.id}.jpg`;
  await sharp(bg)
    .composite([...layers, { input: mark, left: 64, top: 84 }, { input: overlay, left: 0, top: 0 }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(OUT, file));

  pins[p.id] = {
    image: `/pinterest/${file}`,
    title: `${p.name} · ${p.category} Website by Nexora Digital`,
    description: `${p.description} Custom website designed & developed by Nexora Digital LLC in Reno, Nevada. ${SITE}`,
    alt: `Pinterest graphic showing the ${p.name} website${mobileSrc ? ' on desktop and mobile' : ' on desktop'}, a ${p.category.toLowerCase()} business in ${p.location}, designed by Nexora Digital LLC.`,
    destination: `${ORIGIN}/experience/project/${p.id}`,
    live: p.url,
  };
  console.log(`✓ ${file}`);
}

await fs.writeFile(path.join(ROOT, 'src/data/pinterest.json'), JSON.stringify(pins, null, 2) + '\n');
console.log(`\nWrote ${Object.keys(pins).length} pins + src/data/pinterest.json`);
