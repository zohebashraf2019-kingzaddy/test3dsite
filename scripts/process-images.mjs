// Turns raw captures in .captures/<slug>/ into optimized portfolio assets in
// public/portfolio/<slug>/ and writes src/data/portfolio-manifest.json.
//
// Raw inputs per project (any of png/jpg/webp, all optional except desktop):
//   desktop.*   1440-1920px wide viewport capture of the homepage hero
//   mobile.*    390x844 viewport capture
//   full.*      full-page capture (tall)
//   section-1.*, section-2.* ...  extra viewport captures (menus, booking...)
//
// You can also drop a manual replacement into .captures/<slug>/ and rerun
// `npm run process-images` (that is what capture-projects does at the end).

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RAW = path.join(ROOT, '.captures');
const OUT = path.join(ROOT, 'public', 'portfolio');
const MANIFEST = path.join(ROOT, 'src', 'data', 'portfolio-manifest.json');

const EXT = ['.png', '.jpg', '.jpeg', '.webp', '.avif'];

async function findRaw(dir, base) {
  for (const ext of EXT) {
    const p = path.join(dir, base + ext);
    try {
      await fs.access(p);
      return p;
    } catch {}
  }
  return null;
}

// 16:10 crop windows used to make distinct-looking gallery tiles from one capture.
const CROPS = [
  { name: 'tile-a', x: 0, y: 0, w: 1, h: 1 }, // whole hero
  { name: 'tile-b', x: 0.0, y: 0.08, w: 0.6, h: 0.6 }, // left / headline zoom
  { name: 'tile-c', x: 0.4, y: 0.3, w: 0.6, h: 0.6 }, // right / imagery zoom
];

async function tile(src, crop, outFile, width) {
  const img = sharp(src);
  const m = await img.metadata();
  const W = m.width, H = Math.min(m.height, Math.round(m.width * 0.625 * 1.0) || m.height);
  // Work on the top viewport-shaped area of the source.
  const left = Math.round(crop.x * W);
  const top = Math.round(crop.y * H);
  let cw = Math.round(crop.w * W);
  let ch = Math.round(cw / 1.6);
  if (top + ch > H) ch = H - top;
  if (left + cw > W) cw = W - left;
  await sharp(src)
    .extract({ left, top, width: cw, height: ch })
    .resize(width, Math.round(width / 1.6), { fit: 'cover', position: 'top' })
    .webp({ quality: 80 })
    .toFile(outFile);
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  let slugs = [];
  try {
    slugs = (await fs.readdir(RAW, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    console.error('No .captures directory. Run `npm run capture-projects` first.');
    process.exit(1);
  }

  let manifest = {};
  try {
    manifest = JSON.parse(await fs.readFile(MANIFEST, 'utf8'));
  } catch {}

  for (const slug of slugs.sort()) {
    const dir = path.join(RAW, slug);
    const out = path.join(OUT, slug);
    await fs.mkdir(out, { recursive: true });
    const desktop = await findRaw(dir, 'desktop');
    if (!desktop) {
      console.warn(`! ${slug}: no desktop capture, skipped`);
      continue;
    }
    const entry = { desktop: '', hero: '', thumb: '', tiles: [], sections: [] };
    const base = `/portfolio/${slug}`;

    // High-res preview for the selected/floating view.
    await sharp(desktop).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 84 }).toFile(path.join(out, 'desktop.webp'));
    entry.desktop = `${base}/desktop.webp`;
    entry.hero = entry.desktop;

    // Lightweight thumbnail (index cards / fallback).
    await sharp(desktop).resize(640, 400, { fit: 'cover', position: 'top' }).webp({ quality: 76 }).toFile(path.join(out, 'thumb.webp'));
    entry.thumb = `${base}/thumb.webp`;

    // Gallery tiles (textures).
    for (const c of CROPS) {
      const f = path.join(out, `${c.name}.webp`);
      await tile(desktop, c, f, 768);
      entry.tiles.push(`${base}/${c.name}.webp`);
    }

    const mobile = await findRaw(dir, 'mobile');
    if (mobile) {
      await sharp(mobile).resize({ width: 780, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(out, 'mobile.webp'));
      entry.mobile = `${base}/mobile.webp`;
    }

    const full = await findRaw(dir, 'full');
    if (full) {
      const meta = await sharp(full).metadata();
      const width = Math.min(1200, meta.width);
      const scale = width / meta.width;
      const maxH = 8000;
      const h = Math.min(Math.round(meta.height * scale), maxH);
      await sharp(full)
        .resize({ width })
        .extract({ left: 0, top: 0, width, height: h })
        .webp({ quality: 74 })
        .toFile(path.join(out, 'full.webp'));
      entry.full = `${base}/full.webp`;
      entry.fullAspect = width / h;
    }

    const files = await fs.readdir(dir);
    const sectionFiles = files.filter((f) => /^section-\d+\./.test(f)).sort();
    for (const sf of sectionFiles) {
      const name = sf.replace(/\.[^.]+$/, '');
      const f = path.join(out, `${name}.webp`);
      await sharp(path.join(dir, sf)).resize(768, 480, { fit: 'cover', position: 'top' }).webp({ quality: 78 }).toFile(f);
      entry.sections.push(`${base}/${name}.webp`);
      entry.tiles.push(`${base}/${name}.webp`);
    }

    const { dominant } = await sharp(desktop).stats();
    entry.dominant = `#${[dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

    manifest[slug] = entry;
    console.log(`✓ ${slug}: ${entry.tiles.length} tiles${entry.mobile ? ', mobile' : ''}${entry.full ? ', full-page' : ''}`);
  }

  await fs.mkdir(path.dirname(MANIFEST), { recursive: true });
  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`\nManifest written: ${path.relative(ROOT, MANIFEST)} (${Object.keys(manifest).length} projects)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
