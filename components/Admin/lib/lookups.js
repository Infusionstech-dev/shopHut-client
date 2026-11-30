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

function load(name) {
    const hit = cache.get(name);
    if (hit && Date.now() - hit.at < TTL) return hit.promise;
    const promise = api
        .get(ENDPOINTS[name], { per_page: 200 })
        .then((page) => page.data)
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
        .filter((category) => (!topLevelOnly || !category.parent) && String(category.id) !== String(exclude))
        .map((category) => (
            <option key={category.id} value={category.id}>
                {category.parent ? `   — ${category.title}` : category.title}
            </option>
        ));
}
