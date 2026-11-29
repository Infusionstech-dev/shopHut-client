// Formatting in the store's time zone (the backend's TIME_ZONE, from /admin/meta).
let siteTimeZone = 'Asia/Dhaka';

export const setSiteTimeZone = (timeZone) => {
    if (timeZone) siteTimeZone = timeZone;
};

export const CURRENCY = '৳';

export function money(value) {
    const number = Number(value || 0);
    const digits = Number.isInteger(number) ? 0 : 2;
    return `${CURRENCY}${number.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

export const numberFormat = (value) => Number(value || 0).toLocaleString('en-US');

export function plural(count, singular, pluralForm) {
    return `${numberFormat(count)} ${count === 1 ? singular : pluralForm || `${singular}s`}`;
}

const format = (value, options) =>
    new Intl.DateTimeFormat('en-US', { timeZone: siteTimeZone, ...options }).format(new Date(value));

// Oct 18, 2026
export const shortDate = (value) => (value ? format(value, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

// October 18, 2026
export const longDate = (value) => (value ? format(value, { year: 'numeric', month: 'long', day: 'numeric' }) : '—');

// 3:15 pm
export const time = (value) =>
    value ? format(value, { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase() : '';

// October 18, 2026 at 3:15 pm (WordPress style)
export const dateTime = (value) => (value ? `${longDate(value)} at ${time(value)}` : '—');

// 2026/10/18 at 3:15 pm (the WordPress list-table date)
export function listDate(value) {
    if (!value) return '—';
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-US', { timeZone: siteTimeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
            .formatToParts(new Date(value))
            .map((part) => [part.type, part.value])
    );
    return `${parts.year}/${parts.month}/${parts.day} at ${time(value)}`;
}

// WooCommerce order dates: "5 mins ago" within a day, then the date.
export function timeAgo(value) {
    if (!value) return '—';
    const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
    if (seconds < 0 || seconds >= 86400) return shortDate(value);
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${plural(Math.floor(seconds / 60), 'min')} ago`;
    return `${plural(Math.floor(seconds / 3600), 'hour')} ago`;
}

// YYYY-MM-DD for "today" in the store's time zone.
export function todayISO() {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-US', { timeZone: siteTimeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
            .formatToParts(new Date())
            .map((part) => [part.type, part.value])
    );
    return `${parts.year}-${parts.month}-${parts.day}`;
}

// "2026-10" -> "October 2026"
export function monthLabel(value) {
    const [year, month] = value.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, 15)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// "2026-10-05" -> "Oct 5" (dates without a time, from reports)
export function dayLabel(value, withYear = false) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        ...(withYear ? { year: 'numeric' } : {}),
        timeZone: 'UTC',
    });
}

export const initials = (name) =>
    (name || '?')
        .split(/[\s@.]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');
