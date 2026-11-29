// Generates the placeholder images served from /public/mock while mock mode is on.
// Run with: node scripts/generate-mock-images.mjs
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BANNERS, BRANDS, CATEGORIES, PRODUCTS, SOCIAL } from '../mock/catalog.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'mock');
mkdirSync(out, { recursive: true });

const FONT = "Poppins, 'Helvetica Neue', Arial, sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const write = (name, svg) => writeFileSync(join(out, name), svg.trim() + '\n');

const categoryOf = (sub) => CATEGORIES.find(c => c.child.some(ch => ch.slug === sub));

// Products: square tile with the category tint and a large emoji.
for (const prod of PRODUCTS) {
    const { color } = categoryOf(prod.sub);
    write(`product-${prod.id}.svg`, `
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <rect width="600" height="600" fill="${color}"/>
  <circle cx="300" cy="300" r="190" fill="#ffffff" opacity="0.65"/>
  <text x="300" y="300" font-size="220" text-anchor="middle" dominant-baseline="central">${prod.emoji}</text>
</svg>`);
}

// Categories: emoji tile.
for (const cat of CATEGORIES) {
    write(`category-${cat.slug}.svg`, `
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
  <rect width="300" height="300" rx="24" fill="${cat.color}"/>
  <text x="150" y="150" font-size="140" text-anchor="middle" dominant-baseline="central">${cat.emoji}</text>
</svg>`);
}

// Brands: simple wordmark.
for (const brand of BRANDS) {
    write(`brand-${brand.id}.svg`, `
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
  <rect width="300" height="300" fill="#ffffff"/>
  <circle cx="150" cy="118" r="62" fill="${brand.color}"/>
  <text x="150" y="118" font-family="${FONT}" font-size="64" font-weight="700" fill="#ffffff" text-anchor="middle" dominant-baseline="central">${esc(brand.title[0])}</text>
  <text x="150" y="226" font-family="${FONT}" font-size="34" font-weight="700" fill="${brand.color}" text-anchor="middle">${esc(brand.title)}</text>
</svg>`);
}

// Banners: gradient with headline, subtitle, call-to-action and emoji.
const banner = ({ image, title, subtitle, emoji, from, to }, w, h) => {
    const id = image.replace(/\W/g, '');
    const big = Math.round(h * 0.16);
    const small = Math.round(h * 0.075);
    const pad = Math.round(w * 0.06);
    const stacked = w / h < 1.6;
    const titleY = stacked ? h * 0.26 : h * 0.42;
    const emojiX = stacked ? w / 2 : w * 0.78;
    const emojiY = stacked ? h * 0.68 : h * 0.5;
    const anchor = stacked ? 'middle' : 'start';
    const textX = stacked ? w / 2 : pad;
    return `
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#${id})"/>
  <circle cx="${emojiX}" cy="${emojiY}" r="${h * (stacked ? 0.24 : 0.36)}" fill="#ffffff" opacity="0.12"/>
  <text x="${emojiX}" y="${emojiY}" font-size="${h * (stacked ? 0.3 : 0.42)}" text-anchor="middle" dominant-baseline="central">${emoji}</text>
  <text x="${textX}" y="${titleY}" font-family="${FONT}" font-size="${stacked ? Math.round(big * 0.8) : big}" font-weight="700" fill="#ffffff" text-anchor="${anchor}">${esc(title)}</text>
  <text x="${textX}" y="${titleY + big * 0.95}" font-family="${FONT}" font-size="${small}" fill="#ffffff" opacity="0.9" text-anchor="${anchor}">${esc(subtitle)}</text>
  ${stacked ? '' : `<rect x="${pad}" y="${titleY + big * 1.55}" width="${small * 6.4}" height="${small * 2}" rx="${small}" fill="#ffffff"/>
  <text x="${pad + small * 3.2}" y="${titleY + big * 1.55 + small}" font-family="${FONT}" font-size="${small * 0.85}" font-weight="700" fill="${from}" text-anchor="middle" dominant-baseline="central">Shop now</text>`}
</svg>`;
};

copyFileSync(join(root, 'public', 'images', 'demo1.webp'), join(out, BANNERS.main[0].image));
for (const b of BANNERS.main.slice(1)) write(b.image, banner(b, 1140, 450));
write(BANNERS.right_top.image, banner(BANNERS.right_top, 570, 430));
write(BANNERS.right_bottom.image, banner(BANNERS.right_bottom, 570, 430));
write(BANNERS.banners[0].image, banner(BANNERS.banners[0], 570, 490));
for (const b of BANNERS.banners.slice(1)) write(b.image, banner(b, 1400, 220));

// Social icons for the footer.
for (const s of SOCIAL) {
    write(s.image, `
<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
  <circle cx="20" cy="20" r="20" fill="${s.color}"/>
  <text x="20" y="21" font-family="${FONT}" font-size="${s.letter.length > 1 ? 15 : 20}" font-weight="700" fill="#ffffff" text-anchor="middle" dominant-baseline="central">${esc(s.letter)}</text>
</svg>`);
}

copyFileSync(join(root, 'public', 'images', 'logo.png'), join(out, 'logo.png'));

console.log(`Mock images written to ${out}`);
