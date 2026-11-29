// The storefront talks to the Django backend in ../backend (see .env.example).
// Set NEXT_PUBLIC_USE_MOCK=true to run without it: API calls are then answered
// in the browser by the mock API in mock/.
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

const withSlash = (url) => url.replace(/\/?$/, "/");

export const API_URL = withSlash(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1/");
export const MEDIA_BASE = USE_MOCK ? "/mock/" : withSlash(process.env.NEXT_PUBLIC_MEDIA_URL || "http://localhost:8000/media/");
// The shop's own address, for the canonical URL, link previews, robots.txt and the sitemap.
export const FRONTEND_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5177").replace(/\/+$/, "");
export const URL_NAME = FRONTEND_URL.replace(/^https?:\/\/(www\.)?/, "");
// The shop's name in page titles, link previews and the shop's own text.
export const NAME = "Infusions Tech";
