import axios, { AxiosError } from 'axios';
import { API_URL } from '@/constant/apiEndpoint';
import { handleMockRequest } from './api';

const LATENCY_MS = 250;

// Routes every axios request aimed at API_URL to the in-browser mock API.
// Requests to any other URL go through axios' normal adapter.
export function installMockApi() {
    if (axios.defaults.adapter?.isMockAdapter) return;

    const realAdapter = axios.getAdapter(axios.defaults.adapter);

    const mockAdapter = async (config) => {
        const url = new URL(axios.getUri(config), typeof window !== 'undefined' ? window.location.href : API_URL);
        const fullUrl = url.origin + url.pathname;
        if (!fullUrl.startsWith(API_URL)) return realAdapter(config);

        let body = config.data;
        if (typeof body === 'string') {
            try { body = JSON.parse(body); } catch { body = {}; }
        }

        await new Promise(resolve => setTimeout(resolve, LATENCY_MS));

        const { status, data } = handleMockRequest({
            method: config.method || 'get',
            path: fullUrl.slice(API_URL.length),
            query: Object.fromEntries(url.searchParams.entries()),
            body: body || {},
            headers: config.headers?.toJSON ? config.headers.toJSON() : (config.headers || {}),
        });

        const response = { data, status, statusText: status === 200 ? 'OK' : 'Error', headers: {}, config, request: {} };
        if (status >= 400) {
            throw new AxiosError(data?.message, AxiosError.ERR_BAD_REQUEST, config, response.request, response);
        }
        return response;
    };
    mockAdapter.isMockAdapter = true;

    axios.defaults.adapter = mockAdapter;
}
