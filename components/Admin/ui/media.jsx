'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CloseOutlined } from '@ant-design/icons';
import { mediaUrl } from '../lib/api';

const MAX_BYTES = 5 * 1024 * 1024;

function checkFile(file) {
    if (!file.type.startsWith('image/')) return `“${file.name}” is not an image. Use a JPG, PNG, GIF or WebP file.`;
    if (file.size > MAX_BYTES) return `“${file.name}” is larger than 5 MB. Please use a smaller image.`;
    return null;
}

/** A browser URL for a picked file, released when no longer shown. */
function useObjectUrl(file) {
    const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
    useEffect(() => () => url && URL.revokeObjectURL(url), [url]);
    return url;
}

// A link the API can download: a full http(s) address.
function checkLink(text) {
    try {
        const url = new URL(text);
        if (url.protocol === 'https:' || url.protocol === 'http:') return null;
    } catch {
        // Not a URL at all.
    }
    return 'Enter a full link starting with https:// or http://';
}

/** "Or use an image link": a field and a button that hands the link to `onUse`. */
function LinkForm({ onUse, onCancel }) {
    const [text, setText] = useState('');
    const [error, setError] = useState(null);
    const use = () => {
        const link = text.trim();
        const problem = checkLink(link);
        setError(problem);
        if (!problem) onUse(link);
    };
    return (
        <div className="wpa-image-link">
            <label className="screen-reader-text" htmlFor="wpa-image-link-input">Image link</label>
            <input
                id="wpa-image-link-input"
                type="url"
                className="widefat"
                placeholder="https://example.com/image.jpg"
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                    // Enter would submit the whole product form.
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        use();
                    }
                }}
            />
            <p>
                <button type="button" className="button" onClick={use}>Use this link</button>{' '}
                <button type="button" className="button-link" onClick={onCancel}>Cancel</button>
            </p>
            {error && <p className="wpa-field-error">{error}</p>}
        </div>
    );
}

/**
 * One image, as WordPress's "Set featured image" box. `value` is
 * {path, file, link}: the stored path, a newly picked file, and (with `allowLink`) a link to an
 * image on another site, which the API downloads and stores when the record is saved.
 */
export function ImageField({ value, onChange, setLabel = 'Set image', removeLabel = 'Remove image', hint, previewSize = 'medium', allowLink = false }) {
    const input = useRef(null);
    const [error, setError] = useState(null);
    const [linking, setLinking] = useState(false);
    const fileUrl = useObjectUrl(value.file);
    // A link is shown from the other site until the save stores a copy.
    const preview = fileUrl || value.link || mediaUrl(value.path);

    const pick = (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        const problem = checkFile(file);
        setError(problem);
        if (!problem) onChange({ ...value, file, link: null });
    };

    const useLink = (link) => {
        setError(null);
        setLinking(false);
        onChange({ ...value, file: null, link });
    };

    const linkToggle = allowLink && !linking && (
        <p>
            <button type="button" className="button-link" onClick={() => setLinking(true)}>
                {preview ? 'Replace with an image link' : 'Or use an image link'}
            </button>
        </p>
    );

    return (
        <div className={`wpa-image-field size-${previewSize}`}>
            {preview ? (
                <>
                    <button type="button" className="image-preview" onClick={() => input.current?.click()} title="Replace image">
                        <img src={preview} alt="" />
                    </button>
                    <p className="howto">
                        {value.link ? 'The image from this link is stored with the shop when you save' : 'Click the image to replace it'}
                    </p>
                    <p>
                        <button type="button" className="button-link delete-link" onClick={() => onChange({ path: null, file: null, link: null })}>
                            {removeLabel}
                        </button>
                    </p>
                </>
            ) : (
                <p>
                    <button type="button" className="button-link" onClick={() => input.current?.click()}>{setLabel}</button>
                </p>
            )}
            {linkToggle}
            {linking && <LinkForm onUse={useLink} onCancel={() => setLinking(false)} />}
            {hint && <p className="description">{hint}</p>}
            {error && <p className="wpa-field-error">{error}</p>}
            <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
        </div>
    );
}

/** What to send for an ImageField: a new file, or null to clear a stored image. */
export function imageChange(original, current) {
    if (current.file) return { file: current.file };
    if (original && !current.path) return { clear: true };
    return {};
}

function GalleryThumb({ item }) {
    const fileUrl = useObjectUrl(item.file);
    return <img src={fileUrl || mediaUrl(item.path)} alt="" />;
}

/**
 * WooCommerce's product gallery: add several images, drag to reorder, x button to remove.
 * Items are {key, id?, path?, file?}: stored images have an id, new ones a file.
 */
export function GalleryField({ items, onChange }) {
    const input = useRef(null);
    const [error, setError] = useState(null);
    const [dragIndex, setDragIndex] = useState(null);

    const add = (event) => {
        const files = Array.from(event.target.files || []);
        event.target.value = '';
        const problems = files.map(checkFile).filter(Boolean);
        setError(problems[0] || null);
        const good = files.filter((file) => !checkFile(file));
        onChange([...items, ...good.map((file) => ({ key: `new-${file.name}-${file.lastModified}-${Math.random()}`, file }))]);
    };

    const drop = (index) => {
        if (dragIndex === null || dragIndex === index) return;
        const next = [...items];
        const [moved] = next.splice(dragIndex, 1);
        next.splice(index, 0, moved);
        onChange(next);
        setDragIndex(null);
    };

    return (
        <div className="wpa-gallery">
            {items.length > 0 && (
                <ul className="product_images">
                    {items.map((item, index) => (
                        <li
                            key={item.key}
                            className="image"
                            draggable
                            onDragStart={() => setDragIndex(index)}
                            onDragOver={(event) => event.preventDefault()}
                            onDrop={() => drop(index)}
                            title="Drag to reorder"
                        >
                            <GalleryThumb item={item} />
                            <button
                                type="button"
                                className="delete"
                                aria-label="Delete image"
                                onClick={() => onChange(items.filter((other) => other.key !== item.key))}
                            >
                                <CloseOutlined />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <p className="add_product_images">
                <button type="button" className="button-link" onClick={() => input.current?.click()}>
                    Add product gallery images
                </button>
            </p>
            {items.length > 1 && <p className="description">Drag images to change their order.</p>}
            {error && <p className="wpa-field-error">{error}</p>}
            <input ref={input} type="file" accept="image/*" multiple hidden onChange={add} />
        </div>
    );
}
