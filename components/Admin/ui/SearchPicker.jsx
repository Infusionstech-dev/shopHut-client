'use client';

import React, { useEffect, useRef, useState } from 'react';
import { SearchOutlined } from '@ant-design/icons';
import { cx } from './core';

/**
 * A search box with a results dropdown (like WooCommerce's "Search for a product...").
 * `search(term)` resolves to items; `renderItem(item)` draws one; `onPick(item)` adds it.
 */
export default function SearchPicker({ id, placeholder, search, renderItem, onPick, itemKey = (item) => item.id, minLength = 1 }) {
    const [term, setTerm] = useState('');
    const [items, setItems] = useState([]);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [active, setActive] = useState(0);
    const box = useRef(null);
    const searchRef = useRef(search);
    searchRef.current = search;

    useEffect(() => {
        if (term.trim().length < minLength) {
            setItems([]);
            return undefined;
        }
        let current = true;
        setLoading(true);
        const timer = setTimeout(() => {
            searchRef
                .current(term.trim())
                .then((results) => current && (setItems(results), setActive(0)))
                .catch(() => current && setItems([]))
                .finally(() => current && setLoading(false));
        }, 250);
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [term, minLength]);

    useEffect(() => {
        const close = (event) => box.current && !box.current.contains(event.target) && setOpen(false);
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, []);

    const pick = (item) => {
        onPick(item);
        setTerm('');
        setItems([]);
        setOpen(false);
    };

    const onKeyDown = (event) => {
        if (!items.length) return;
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((index) => Math.min(index + 1, items.length - 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((index) => Math.max(index - 1, 0));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            pick(items[active]);
        } else if (event.key === 'Escape') {
            setOpen(false);
        }
    };

    const listId = `${id}-results`;
    return (
        <div className="wpa-search-picker" ref={box}>
            <span className="picker-input">
                <SearchOutlined aria-hidden="true" />
                <input
                    id={id}
                    type="search"
                    role="combobox"
                    aria-expanded={open && items.length > 0}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    placeholder={placeholder}
                    value={term}
                    autoComplete="off"
                    onChange={(event) => {
                        setTerm(event.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={onKeyDown}
                />
            </span>
            {open && term.trim().length >= minLength && (
                <ul className="picker-results" id={listId} role="listbox">
                    {loading && !items.length && <li className="picker-note">Searching…</li>}
                    {!loading && !items.length && <li className="picker-note">No matches found</li>}
                    {items.map((item, index) => (
                        <li
                            key={itemKey(item)}
                            role="option"
                            aria-selected={index === active}
                            className={cx('picker-item', index === active && 'is-active')}
                            onMouseEnter={() => setActive(index)}
                            onMouseDown={(event) => {
                                event.preventDefault();
                                pick(item);
                            }}
                        >
                            {renderItem(item)}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
