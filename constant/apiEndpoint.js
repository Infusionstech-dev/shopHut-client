// The storefront talks to the v2 backend in ../backend-v2 (see .env.example).

const withSlash = (url) => url.replace(/\/?$/, "/");

export const API_URL = withSlash(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1/");
export const MEDIA_BASE = withSlash(process.env.NEXT_PUBLIC_MEDIA_URL || "http://localhost:5000/media/");
// The shop's own address, for the canonical URL, link previews, robots.txt and the sitemap.
export const FRONTEND_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5177").replace(/\/+$/, "");
export const URL_NAME = FRONTEND_URL.replace(/^https?:\/\/(www\.)?/, "");
// The shop's name in page titles, link previews and the shop's own text.
export const NAME = "Infusions Tech";
