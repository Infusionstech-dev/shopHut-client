import axios from 'axios';
import { API_URL } from '@/constant/apiEndpoint';

// The admin panel's API: /api/v1/admin/ on the v2 backend (backend-v2/docs/API_CONTRACT.md, "Admin").
export const ADMIN_API = `${API_URL}admin/`;

// Uploaded images, served by the backend (or the image bucket in production).
export const MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL || 'http://localhost:5000/media/').replace(/\/?$/, '/');

export const mediaUrl = (path) => (path ? MEDIA_URL + path : null);

// Signing in (backend-v2/docs/AUTHENTICATION.md): the access token lives 15 minutes and is kept in
// memory only, never in localStorage or a cookie JavaScript can read. The refresh token is an
// httpOnly cookie the browser sends to /api/v1/admin/auth by itself; "Remember Me" decides whether
// that cookie outlasts the browser. A page reload forgets the access token, and refreshSession()
// gets a new one from the cookie.
let accessToken = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token) => {
    accessToken = token || null;
};
export const clearAccessToken = () => {
    accessToken = null;
};

export class ApiError extends Error {
    constructor(message, status, errors, details) {
        super(message);
        this.status = status;
        // { field: message } from a 400 "Validation failed", for FieldError and fieldError().
        this.errors = errors || null;
        // The API's own list: [{ in, field, message }].
        this.details = details || null;
    }
}

// Its own axios instance: the storefront's interceptors (shopper token) are installed on the default
// instance, not this one. withCredentials: the refresh cookie goes with the auth requests.
const client = axios.create({ baseURL: ADMIN_API, adapter: ['xhr', 'fetch'], timeout: 120000, withCredentials: true });

client.interceptors.request.use((config) => {
    if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
    return config;
});

let unauthorizedHandler = null;

// The admin shell sends the user to the login screen when the session cannot be renewed.
export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler;
};

// v2's 400 answer lists the problems as [{ in, field, message }]; the screens look them up by field.
function toApiError(error) {
    const response = error.response;
    if (!response) {
        return new ApiError('Could not reach the server. Check that the backend is running, then try again.', 0);
    }
    const body = response.data || {};
    const details = Array.isArray(body.data) ? body.data : null;
    const errors = details
        ? details.reduce((map, problem) => {
              if (problem?.field && !map[problem.field]) map[problem.field] = problem.message;
              return map;
          }, {})
        : null;
    return new ApiError(body.message || `Request failed (${response.status}).`, response.status, errors, details);
}

// One refresh at a time: several requests that meet an expired token wait for the same renewal.
let refreshing = null;

// Gets a new access token from the refresh cookie. Resolves to the signed-in user, or null when the
// session is over (no cookie, expired, or signed out elsewhere).
export function refreshSession() {
    if (!refreshing) {
        refreshing = client
            .post('auth/refresh')
            .then((response) => {
                setAccessToken(response.data?.data?.accessToken);
                return response.data?.data?.user || null;
            })
            .catch(() => {
                clearAccessToken();
                return null;
            })
            .finally(() => {
                refreshing = null;
            });
    }
    return refreshing;
}

// Requests to these never trigger a refresh-and-retry: a failed sign-in is a wrong password, and a
// failed refresh means signed out.
const AUTH_PATHS = ['auth/login', 'auth/refresh', 'auth/logout'];

async function request(config) {
    try {
        const response = await client.request(config);
        return response.data;
    } catch (error) {
        // An expired access token: renew it once and send the request again.
        if (error.response?.status === 401 && !config.retried && !AUTH_PATHS.includes(config.url)) {
            const user = await refreshSession();
            if (user) return request({ ...config, retried: true });
        }
        const apiError = toApiError(error);
        if (apiError.status === 401 && !config.skipAuthRedirect && unauthorizedHandler) unauthorizedHandler();
        throw apiError;
    }
}

// The API answers { success, message, data, meta }. GET resolves to `data`; page() to a list page's
// rows and meta ({ page, limit, total, totalPages, counts }); the others to the whole answer.
export const api = {
    get: (url, params) => request({ method: 'get', url, params }).then((body) => body.data),
    page: (url, params) => request({ method: 'get', url, params }).then((body) => ({ rows: body.data || [], meta: body.meta || null })),
    post: (url, data, options = {}) => request({ method: 'post', url, data, ...options }),
    patch: (url, data) => request({ method: 'patch', url, data }),
    delete: (url) => request({ method: 'delete', url }),
};

// Signs in: the refresh cookie is set by the answer, the access token is kept here. Resolves to the
// user. `remember` keeps the cookie after the browser closes.
export async function signIn({ email, password, remember }) {
    const body = await request({ method: 'post', url: 'auth/login', data: { email, password, remember }, skipAuthRedirect: true });
    setAccessToken(body.data.accessToken);
    return body.data.user;
}

// Signs out on the server (the refresh cookie is revoked and cleared) and here.
export async function signOut() {
    try {
        await request({ method: 'post', url: 'auth/logout', data: {}, skipAuthRedirect: true });
    } finally {
        clearAccessToken();
    }
}

/**
 * Body for a save. Plain JSON, unless files are attached: then multipart, with the
 * JSON in a `payload` part and each file in its own part (backend-v2 middleware/upload.js).
 * Use a `name[]` key for several files.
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

// The message for a field from a 400 "Validation failed" answer, if any. `field` is the API's name
// for it (camelCase; "places.0.price" for a nested one).
export const fieldError = (error, field) => {
    const value = error?.errors?.[field];
    return typeof value === 'string' ? value : null;
};
