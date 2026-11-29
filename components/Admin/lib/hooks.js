'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export const AdminContext = createContext(null);

// { user, meta, can(perm), refreshUser(), refreshMeta() } from the admin shell.
export const useAdmin = () => useContext(AdminContext);

/** Load data with `loader`; keeps the previous data while reloading. */
export function useFetch(loader, deps = []) {
    const [state, setState] = useState({ data: null, loading: true, error: null });
    const [tick, setTick] = useState(0);
    const loaderRef = useRef(loader);
    loaderRef.current = loader;

    useEffect(() => {
        let active = true;
        setState((current) => ({ ...current, loading: true, error: null }));
        loaderRef
            .current()
            .then((data) => active && setState({ data, loading: false, error: null }))
            .catch((error) => active && setState((current) => ({ ...current, loading: false, error })));
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, tick]);

    const reload = useCallback(() => setTick((value) => value + 1), []);
    const setData = useCallback(
        (update) => setState((current) => ({ ...current, data: typeof update === 'function' ? update(current.data) : update })),
        []
    );
    return { ...state, reload, setData };
}

/** The page's query string as an object, and a setter that navigates (like WordPress list filters). */
export function useQueryState() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const query = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);

    const setQuery = useCallback(
        (changes, { replace = false } = {}) => {
            const next = new URLSearchParams(searchParams.toString());
            Object.entries(changes).forEach(([key, value]) => {
                if (value === undefined || value === null || value === '') next.delete(key);
                else next.set(key, value);
            });
            const search = next.toString();
            const href = search ? `${pathname}?${search}` : pathname;
            if (replace) router.replace(href, { scroll: false });
            else router.push(href, { scroll: false });
        },
        [searchParams, router, pathname]
    );
    return [query, setQuery];
}

// Browser tab title in WordPress's format: page, site name, "Admin".
export function useDocumentTitle(title) {
    const admin = useAdmin();
    const site = admin?.meta?.site_name || 'Store';
    useEffect(() => {
        if (title) document.title = `${title} ‹ ${site} — Admin`;
    }, [title, site]);
}

/** Warn before leaving a form with unsaved changes. */
export function useUnsavedChanges(dirty) {
    useEffect(() => {
        if (!dirty) return undefined;
        const warn = (event) => {
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);
}

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** A per-browser preference (screen options, collapsed boxes...). Admin screens
 * render only in the browser (after the login check), so it is read straight away. */
export function useStoredState(key, initial) {
    const [value, setValue] = useState(() => {
        if (typeof window === 'undefined') return initial;
        try {
            const stored = localStorage.getItem(`wpa:${key}`);
            if (stored === null) return initial;
            const parsed = JSON.parse(stored);
            // Objects merge over the defaults, so options added later get their default.
            return isPlainObject(initial) && isPlainObject(parsed) ? { ...initial, ...parsed } : parsed;
        } catch {
            return initial;
        }
    });
    const update = useCallback(
        (next) =>
            setValue((current) => {
                const resolved = typeof next === 'function' ? next(current) : next;
                try {
                    localStorage.setItem(`wpa:${key}`, JSON.stringify(resolved));
                } catch {
                    // Storage unavailable: the change lasts for this page only.
                }
                return resolved;
            }),
        [key]
    );
    return [value, update];
}
