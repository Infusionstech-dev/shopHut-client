'use client';

import React, { useEffect, useState } from 'react';
import { api } from './api';

// Lists used to fill dropdowns (categories, brands...). Cached briefly so moving
// between screens doesn't refetch them; screens that change them call invalidateLookup().
const ENDPOINTS = { categories: 'categories', brands: 'brands', stores: 'stores', shipping: 'shipping-rules' };
const TTL = 60 * 1000;
const cache = new Map();

export function invalidateLookup(name) {
    cache.delete(name);
}

// Every row of a list: the API gives at most 100 a page, so the other pages follow.
async function loadAll(endpoint) {
    const first = await api.page(endpoint, { limit: 100, page: 1 });
    const pages = first.meta?.totalPages || 1;
    const rest = await Promise.all(
        Array.from({ length: pages - 1 }, (_, index) => api.page(endpoint, { limit: 100, page: index + 2 }))
    );
    return [first, ...rest].flatMap((page) => page.rows);
}

function load(name) {
    const hit = cache.get(name);
    if (hit && Date.now() - hit.at < TTL) return hit.promise;
    const promise = loadAll(ENDPOINTS[name])
        .catch(() => {
            cache.delete(name);
            return []; // e.g. no permission to view brands: the dropdown stays empty
        });
    cache.set(name, { at: Date.now(), promise });
    return promise;
}

/** useLookups('categories', 'brands') -> { categories: [...], brands: [...], loaded } */
export function useLookups(...names) {
    const key = names.join();
    const [state, setState] = useState(() => ({ ...Object.fromEntries(names.map((name) => [name, []])), loaded: false }));
    const [tick, setTick] = useState(0);
    useEffect(() => {
        let active = true;
        Promise.all(names.map(load)).then((results) => {
            if (active) setState({ ...Object.fromEntries(names.map((name, index) => [name, results[index]])), loaded: true });
        });
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, tick]);
    return { ...state, refresh: (name) => { invalidateLookup(name); setTick((value) => value + 1); } };
}

/** <option>s for categories in tree order, sub-categories indented as in WordPress. */
export function CategoryOptions({ categories, topLevelOnly = false, exclude }) {
    return categories
        // Compared as text: `exclude` comes from the address, the ids from the API.
        .filter((category) => (!topLevelOnly || !category.parentId) && String(category.id) !== String(exclude))
        .map((category) => (
            <option key={category.id} value={category.id}>
                {category.parentId ? `   — ${category.title}` : category.title}
            </option>
        ));
}
