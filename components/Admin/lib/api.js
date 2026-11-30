import axios from 'axios';
import { API_URL } from '@/constant/apiEndpoint';

// The admin panel's API: /api/v1/admin/ on the v2 backend (backend-v2/docs/API_CONTRACT.md, "Admin").
export const ADMIN_API = `${API_URL}admin/`;

// Uploaded images, served by the backend. The admin always uses the real backend,
// even when the storefront runs in demo mode (NEXT_PUBLIC_USE_MOCK=true).
export const MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL || 'http://localhost:5000/media/').replace(/\/?$/, '/');
export const STOREFRONT_DEMO_MODE = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

export const mediaUrl = (path) => (path ? MEDIA_URL + path : null);

// "Remember Me" keeps the login in localStorage; otherwise it lasts until the browser closes.
const TOKEN_KEY = 'admin_token';

export const tokenStore = {
    get() {
        try {
            return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
        } catch {
            return null;
        }
    },
    set(token, remember) {
        try {
            this.clear();
            (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
        } catch {
            // Storage blocked: the login only lasts for this page.
        }
    },
    clear() {
        try {
            localStorage.removeItem(TOKEN_KEY);
            sessionStorage.removeItem(TOKEN_KEY);
        } catch {
            // Nothing stored.
        }
    },
};

export class ApiError extends Error {
    constructor(message, status, errors) {
        super(message);
        this.status = status;
        this.errors = errors || null;
    }
}

// Its own axios instance: the storefront's interceptors (shopper token) and
// demo-mode adapter are installed on the default instance, not this one.
const client = axios.create({ baseURL: ADMIN_API, adapter: ['xhr', 'fetch'], timeout: 120000 });

client.interceptors.request.use((config) => {
    const token = tokenStore.get();
    if (token) config.headers.set('Authorization', `Bearer ${token}`);
    return config;
});

let unauthorizedHandler = null;

// The admin shell sends the user to the login screen when a session expires.
export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler;
};

async function request(config) {
    try {
        const response = await client.request(config);
        return response.data;
    } catch (error) {
        const response = error.response;
        const apiError = response
            ? new ApiError(response.data?.message || `Request failed (${response.status}).`, response.status, response.data?.errors)
            : new ApiError('Could not reach the server. Check that the backend is running, then try again.', 0);
        if (apiError.status === 401 && !config.skipAuthRedirect && unauthorizedHandler) unauthorizedHandler();
        throw apiError;
    }
}

// GET resolves to the envelope's `data`; the others to the whole envelope ({status, message, data}).
export const api = {
    get: (url, params) => request({ method: 'get', url, params }).then((body) => body.data),
    post: (url, data, options = {}) => request({ method: 'post', url, data, ...options }),
    patch: (url, data) => request({ method: 'patch', url, data }),
    delete: (url) => request({ method: 'delete', url }),
};

/**
 * Body for a save. Plain JSON, unless files are attached: then multipart, with the
 * JSON in a `payload` part and each file in its own part (the backend's
 * adminpanel.common.request_payload). Use a `name[]` key for several files.
 */
export function toPayload(data, files = {}) {
    const attached = Object.entries(files).filter(([, value]) => (Array.isArray(value) ? value.length : value));
    if (!attached.length) return data;
    const form = new FormData();
    form.append('payload', JSON.stringify(data));
    attached.forEach(([key, value]) => {
        (Array.isArray(value) ? value : [value]).forEach((file) => form.append(key, file));
    });
    return form;
}

// The first message for a field from a 422 response, if any.
export const fieldError = (error, field) => {
    const value = error?.errors?.[field];
    if (!value) return null;
    if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : JSON.stringify(value[0]);
    return typeof value === 'string' ? value : null;
};
