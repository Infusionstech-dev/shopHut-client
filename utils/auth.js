// The shop's sign-in session (backend-v2/docs/AUTHENTICATION.md, "Frontend").
//
// The access token lives in this module's memory only: never in localStorage, sessionStorage or a
// cookie written from JavaScript, so a script injected into the page cannot carry it away. It lasts
// 15 minutes. The refresh token is an httpOnly cookie the browser keeps and sends to /api/v1/auth
// by itself; JavaScript never sees it. Reloading the page forgets the access token, and refresh()
// gets a new one from the cookie.
import axios from 'axios';
import { API_URL } from '@/constant/apiEndpoint';

let accessToken = null;
let refreshing = null;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
    accessToken = token || null;
};

export const clearAccessToken = () => {
    accessToken = null;
};

// The auth endpoints that must not trigger a refresh-and-retry when they answer 401: a failed
// sign-in is a wrong password, and a failed refresh means signed out.
const AUTH_PATHS = ['auth/signin', 'auth/signup', 'auth/verify', 'auth/refresh', 'auth/logout', 'auth/forgot-password', 'auth/reset-password'];
export const isAuthRequest = (url = '') => AUTH_PATHS.some((path) => url.startsWith(`${API_URL}${path}`));

// Swaps the refresh cookie for a new access token. Resolves to the signed-in user
// ({ id, email, name, role }), or null when nobody is signed in (no cookie, or it expired or was
// revoked). Calls made while one is running share it, so several requests failing with 401 at the
// same moment cause a single refresh: the server would treat a second use of the same refresh
// token as theft and sign the account out everywhere.
export const refreshSession = () => {
    if (!refreshing) {
        refreshing = axios
            .post(`${API_URL}auth/refresh`, null, { withCredentials: true })
            .then((response) => {
                setAccessToken(response?.data?.data?.accessToken);
                return response?.data?.data?.user || null;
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
};

// Signs this browser out: the server revokes its refresh token and clears the cookie. The token in
// memory is dropped whatever the answer, so signing out always works on this side.
export const signOut = async () => {
    try {
        await axios.post(`${API_URL}auth/logout`, null, { withCredentials: true });
    } finally {
        clearAccessToken();
    }
};
