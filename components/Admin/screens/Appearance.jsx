'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CaretDownOutlined, CaretUpOutlined } from '@ant-design/icons';
import { api, mediaUrl, toPayload } from '../lib/api';
import { useAdmin, useDocumentTitle, useFetch, useQueryState, useUnsavedChanges } from '../lib/hooks';
import { FieldError, Modal, Notice, NoticeArea, PageHeader, Postbox, Spinner, cx, useNotice } from '../ui/core';
import { ImageField } from '../ui/media';

// v2 answers a 400 with "Validation failed" and puts the reason on the field; show the reason.
const problemOf = (failure) => Object.values(failure.errors || {})[0] || failure.message;

/* ------------------------------------------------------------------ banners */

function BannerForm({ banner, placements, defaultPlacement, onClose, onSaved }) {
    const isNew = !banner?.id;
    const [form, setForm] = useState({
        placement: banner?.placement || defaultPlacement || placements[0].value,
        title: banner?.title || '',
        sortOrder: banner?.sortOrder ?? 0,
        isActive: banner?.isActive ?? true,
    });
    const [image, setImage] = useState({ path: banner?.image || null, file: null });
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const placement = placements.find((item) => item.value === form.placement);

    const save = async () => {
        if (isNew && !image.file) {
            setError({ message: 'Choose an image for the banner.', errors: { image: ['Choose an image for the banner.'] } });
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const payload = toPayload({ ...form, sortOrder: Number(form.sortOrder) || 0 }, { image: image.file });
            if (isNew) await api.post('banners', payload);
            else await api.patch(`banners/${banner.id}`, payload);
            onSaved(isNew ? 'Banner added.' : 'Banner updated.');
        } catch (failure) {
            setError(failure);
            setBusy(false);
        }
    };

    return (
        <Modal
            title={isNew ? 'Add New Banner' : 'Edit Banner'}
            onClose={onClose}
            width={720}
            footer={
                <>
                    {busy && <span className="spinner is-active" />}
                    <button type="button" className="button button-large" onClick={onClose}>Cancel</button>
                    <button type="button" className="button button-primary button-large" onClick={save} disabled={busy}>
                        {isNew ? 'Add banner' : 'Save changes'}
                    </button>
                </>
            }
        >
            {error && !error.errors && <Notice type="error" inline><p>{error.message}</p></Notice>}
            <table className="form-table" role="presentation">
                <tbody>
                    <tr>
                        <th scope="row"><label htmlFor="banner-placement">Placement</label></th>
                        <td>
                            <select id="banner-placement" value={form.placement} onChange={(event) => setForm({ ...form, placement: event.target.value })}>
                                {placements.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                            </select>
                            <FieldError error={error} field="placement" />
                            <p className="description">Recommended size: {placement?.size}. JPG, PNG or WebP, ideally under 500 KB.</p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row">Image</th>
                        <td>
                            <ImageField value={image} onChange={setImage} setLabel="Choose image" removeLabel="Remove image" previewSize="wide" />
                            <FieldError error={error} field="image" />
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><label htmlFor="banner-title">Title</label></th>
                        <td>
                            <input id="banner-title" type="text" className="regular-text" maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
                            <FieldError error={error} field="title" />
                            <p className="description">For your reference, and the image’s alternative text.</p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><label htmlFor="banner-order">Sort order</label></th>
                        <td>
                            <input id="banner-order" type="number" min="0" className="small-text" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} />
                            <FieldError error={error} field="sortOrder" />
                        </td>
                    </tr>
                    <tr>
                        <th scope="row">Visibility</th>
                        <td>
                            <label>
                                <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Show on the home page
                            </label>
                        </td>
                    </tr>
                </tbody>
            </table>
        </Modal>
    );
}

export const Banners = () => {
    useDocumentTitle('Home Banners');
    const { can, meta } = useAdmin();
    const [query, setQuery] = useQueryState();
    // api.get resolves to the rows themselves; 100 is the most a page holds.
    const { data, error, reload } = useFetch(() => api.get('banners', { limit: 100 }), []);
    const [editing, setEditing] = useState(null);
    const [notice, notify, clearNotice] = useNotice();
    const placements = meta.bannerPlacements;
    const canChange = can('banners.update');

    useEffect(() => {
        if (query.new && can('banners.create')) {
            setEditing({ banner: null, placement: query.placement });
            setQuery({ new: undefined, placement: undefined }, { replace: true });
        }
    }, [query.new, query.placement, can, setQuery]);

    const grouped = useMemo(() => {
        const result = Object.fromEntries(placements.map((item) => [item.value, []]));
        (data || []).forEach((banner) => result[banner.placement]?.push(banner));
        return result;
    }, [data, placements]);

    const move = async (placement, index, step) => {
        const list = [...grouped[placement]];
        const target = index + step;
        if (target < 0 || target >= list.length) return;
        [list[index], list[target]] = [list[target], list[index]];
        try {
            await api.post('banners/reorder', { ids: list.map((banner) => banner.id) });
            reload();
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    const toggle = async (banner) => {
        try {
            await api.patch(`banners/${banner.id}`, { isActive: !banner.isActive });
            notify('success', banner.isActive ? 'Banner hidden.' : 'Banner shown on the home page.');
            reload();
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    const remove = async (banner) => {
        if (!window.confirm('You are about to permanently delete this banner. This cannot be undone.')) return;
        try {
            await api.delete(`banners/${banner.id}`);
            notify('success', 'Banner deleted.');
            reload();
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    return (
        <div className="wrap">
            <PageHeader title="Home Banners" action={can('banners.create') ? { label: 'Add New Banner', onClick: () => setEditing({ banner: null }) } : null} />
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            {error && <Notice type="error"><p>{error.message}</p></Notice>}
            <p className="wpa-screen-intro">
                The images on the shop’s home page. The hero slider shows all of its active banners in order; every other spot shows only its first
                active banner. <a href="/" target="_blank" rel="noopener noreferrer">View the home page →</a>
            </p>
            {!data ? (
                <Spinner />
            ) : (
                <div className="wpa-banner-groups">
                    {placements.map((placement) => {
                        const banners = grouped[placement.value];
                        const firstActive = banners.find((banner) => banner.isActive);
                        // Preview in the placement's aspect ratio (width x height from its size).
                        const [width, height] = (placement.size.match(/\d+/g) || [16, 9]).map(Number);
                        const wide = width / height > 4;
                        return (
                            <Postbox
                                key={placement.value}
                                id={`banners-${placement.value}`}
                                title={placement.label}
                                headerExtra={<span className="postbox-hint">{placement.size}</span>}
                            >
                                {banners.length === 0 ? (
                                    <p className="wpa-empty">
                                        No banner here yet; the shop shows a placeholder.{' '}
                                        {can('banners.create') && (
                                            <button type="button" className="button-link" onClick={() => setEditing({ banner: null, placement: placement.value })}>
                                                Add one
                                            </button>
                                        )}
                                    </p>
                                ) : (
                                    <ul className={cx('wpa-banner-list', placement.multiple && 'is-slider')}>
                                        {banners.map((banner, index) => {
                                            const live = banner.isActive && (placement.multiple || banner === firstActive);
                                            return (
                                                <li key={banner.id} className={cx('wpa-banner', !live && 'is-off', wide && 'is-wide')}>
                                                    <button
                                                        type="button"
                                                        className="wpa-banner-image"
                                                        style={{ aspectRatio: `${width} / ${height}` }}
                                                        onClick={() => canChange && setEditing({ banner })}
                                                        title="Edit banner"
                                                    >
                                                        <img src={mediaUrl(banner.image)} alt={banner.title} loading="lazy" />
                                                    </button>
                                                    <div className="wpa-banner-meta">
                                                        <strong>{banner.title || '(no title)'}</strong>
                                                        <span className={cx('wpa-banner-state', live ? 'is-live' : '')}>
                                                            {live ? 'Live' : banner.isActive ? 'Not shown (only the first banner here is used)' : 'Hidden'}
                                                        </span>
                                                        {canChange && (
                                                            <span className="row-actions visible">
                                                                <button type="button" className="button-link" onClick={() => setEditing({ banner })}>Edit</button> |{' '}
                                                                <button type="button" className="button-link" onClick={() => toggle(banner)}>{banner.isActive ? 'Hide' : 'Show'}</button>
                                                                {banners.length > 1 && (
                                                                    <>
                                                                        {' '}|{' '}
                                                                        <button type="button" className="button-link" disabled={index === 0} onClick={() => move(placement.value, index, -1)} aria-label="Move up">
                                                                            <CaretUpOutlined />
                                                                        </button>
                                                                        <button type="button" className="button-link" disabled={index === banners.length - 1} onClick={() => move(placement.value, index, 1)} aria-label="Move down">
                                                                            <CaretDownOutlined />
                                                                        </button>
                                                                    </>
                                                                )}
                                                                {can('banners.delete') && (
                                                                    <>
                                                                        {' '}|{' '}
                                                                        <button type="button" className="button-link submitdelete" onClick={() => remove(banner)}>Delete</button>
                                                                    </>
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </Postbox>
                        );
                    })}
                </div>
            )}
            {editing && (
                <BannerForm
                    banner={editing.banner}
                    placements={placements}
                    defaultPlacement={editing.placement}
                    onClose={() => setEditing(null)}
                    onSaved={(message) => {
                        setEditing(null);
                        notify('success', message);
                        reload();
                    }}
                />
            )}
        </div>
    );
};

/* -------------------------------------------------------------------- menus */

function MenuItemFields({ fields, item, onChange, prefix }) {
    return fields.map((field) => {
        const id = `${prefix}-${field.name}`;
        const value = item[field.name];
        if (field.type === 'checkbox') {
            return (
                <p key={field.name} className="field-checkbox description-wide">
                    <label htmlFor={id}>
                        <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => onChange({ [field.name]: event.target.checked })} /> {field.label}
                    </label>
                </p>
            );
        }
        if (field.type === 'image') {
            return (
                <div key={field.name} className="field-image description-wide">
                    <span className="label-like">{field.label}</span>
                    <ImageField value={value} onChange={(next) => onChange({ [field.name]: next })} setLabel="Upload icon" removeLabel="Remove icon" previewSize="icon" />
                </div>
            );
        }
        return (
            <p key={field.name} className={`field-${field.name} description description-wide`}>
                <label htmlFor={id}>
                    {field.label}
                    <br />
                    {field.type === 'select' ? (
                        <select id={id} className="widefat" value={value} onChange={(event) => onChange({ [field.name]: event.target.value })}>
                            {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                    ) : (
                        <input id={id} type="text" className="widefat" value={value} placeholder={field.placeholder} maxLength={field.maxLength} onChange={(event) => onChange({ [field.name]: event.target.value })} />
                    )}
                </label>
                {field.help && <span className="howto">{field.help}</span>}
            </p>
        );
    });
}

/**
 * WordPress's menu editor for one list of links: add items on the left, expand an
 * item to edit it, move or remove it, then "Save Menu" applies every change.
 */
function MenuEditor({ config, canChange, notify }) {
    const { endpoint, fields, blank, typeLabel } = config;
    // The rows themselves: each list of links holds at most 100.
    const { data, reload } = useFetch(() => api.get(endpoint, { limit: 100 }), [endpoint]);
    const [items, setItems] = useState(null);
    const [removed, setRemoved] = useState([]);
    const [open, setOpen] = useState({});
    const [draft, setDraft] = useState(blank);
    const [busy, setBusy] = useState(false);
    const [initial, setInitial] = useState('');

    const fromServer = (rows) =>
        rows.map((row) => ({
            ...row,
            key: `id-${row.id}`,
            ...Object.fromEntries(fields.filter((field) => field.type === 'image').map((field) => [field.name, { path: row[field.name], file: null }])),
        }));

    useEffect(() => {
        if (data) {
            const next = fromServer(data);
            setItems(next);
            setRemoved([]);
            setInitial(JSON.stringify(next));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    const dirty = items !== null && (removed.length > 0 || JSON.stringify(items) !== initial);
    useUnsavedChanges(dirty);
    if (!items) return <Spinner />;

    const update = (key, changes) => setItems(items.map((item) => (item.key === key ? { ...item, ...changes } : item)));
    const move = (index, step) => {
        const next = [...items];
        const target = index + step;
        if (target < 0 || target >= next.length) return;
        [next[index], next[target]] = [next[target], next[index]];
        setItems(next);
    };

    const payloadOf = (item) => {
        const data = {};
        const files = {};
        fields.forEach((field) => {
            if (field.type === 'image') {
                const value = item[field.name];
                if (value.file) files[field.name] = value.file;
                else if (item.id && !value.path) data[field.name] = null; // removed (or never set)
            } else {
                data[field.name] = item[field.name];
            }
        });
        return toPayload(data, files);
    };

    const save = async () => {
        setBusy(true);
        try {
            for (const item of removed) await api.delete(`${endpoint}/${item.id}`);
            const original = Object.fromEntries(JSON.parse(initial).map((item) => [item.key, JSON.stringify(item)]));
            const ids = [];
            for (const item of items) {
                if (!item.id) {
                    const body = await api.post(endpoint, payloadOf(item));
                    ids.push(body.data.id);
                } else {
                    if (original[item.key] !== JSON.stringify(item)) await api.patch(`${endpoint}/${item.id}`, payloadOf(item));
                    ids.push(item.id);
                }
            }
            if (ids.length) await api.post(`${endpoint}/reorder`, { ids });
            notify('success', `${config.title} saved.`);
            setOpen({});
            reload();
        } catch (failure) {
            notify('error', problemOf(failure));
            reload();
        } finally {
            setBusy(false);
        }
    };

    const add = () => {
        const missing = fields.find((field) => field.required && !String(draft[field.name] || '').trim());
        if (missing) {
            notify('error', `Enter the ${missing.label.toLowerCase()} of the new item.`);
            return;
        }
        setItems([...items, { ...draft, key: `new-${Date.now()}` }]);
        setDraft(blank);
    };

    return (
        <div className="wpa-menu-editor">
            {canChange && (
                <div className="menu-settings-column">
                    <Postbox id={`add-${endpoint}`} title="Add menu items" closable={false}>
                        <MenuItemFields fields={fields} item={draft} onChange={(changes) => setDraft({ ...draft, ...changes })} prefix={`new-${endpoint}`} />
                        <p className="button-controls">
                            <button type="button" className="button submit-add-to-menu right" onClick={add}>Add to Menu</button>
                        </p>
                    </Postbox>
                </div>
            )}
            <div className="menu-management">
                <div className="menu-edit">
                    <div id="nav-menu-header">
                        <h3>{config.title}</h3>
                        <p className="description">{config.description}</p>
                    </div>
                    <div id="post-body">
                        {items.length === 0 && <p className="wpa-empty">No items yet. Add some from the left.</p>}
                        <ul className="menu">
                            {items.map((item, index) => (
                                <li key={item.key} className={cx('menu-item', open[item.key] && 'menu-item-edit-active', !item.isActive && 'is-hidden')}>
                                    <div className="menu-item-bar">
                                        <div className="menu-item-handle">
                                            <span className="item-title">
                                                <span className="menu-item-title">{item.title || '(no title)'}</span>
                                                {!item.isActive && <span className="is-submenu">hidden</span>}
                                                {!item.id && <span className="is-submenu">not saved</span>}
                                            </span>
                                            <span className="item-controls">
                                                <span className="item-type">{typeLabel(item)}</span>
                                                <button
                                                    type="button"
                                                    className="item-edit"
                                                    aria-expanded={Boolean(open[item.key])}
                                                    onClick={() => setOpen({ ...open, [item.key]: !open[item.key] })}
                                                >
                                                    <span className="screen-reader-text">Edit {item.title}</span>
                                                    {open[item.key] ? <CaretUpOutlined /> : <CaretDownOutlined />}
                                                </button>
                                            </span>
                                        </div>
                                    </div>
                                    {open[item.key] && (
                                        <div className="menu-item-settings">
                                            <MenuItemFields fields={fields} item={item} onChange={(changes) => update(item.key, changes)} prefix={item.key} />
                                            {canChange && (
                                                <div className="menu-item-actions description-wide submitbox">
                                                    <span className="field-move">
                                                        Move{' '}
                                                        <button type="button" className="button-link" disabled={index === 0} onClick={() => move(index, -1)}>Up one</button>{' '}
                                                        <button type="button" className="button-link" disabled={index === items.length - 1} onClick={() => move(index, 1)}>Down one</button>
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="item-delete submitdelete deletion button-link"
                                                        onClick={() => {
                                                            if (item.id) setRemoved([...removed, item]);
                                                            setItems(items.filter((other) => other.key !== item.key));
                                                        }}
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                    {canChange && (
                        <div id="nav-menu-footer">
                            <div className="major-publishing-actions">
                                {dirty && <span className="description unsaved">You have unsaved changes.</span>}
                                {busy && <span className="spinner is-active" />}
                                <button type="button" className="button button-primary menu-save" onClick={save} disabled={busy || !dirty}>Save Menu</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export const Menus = () => {
    useDocumentTitle('Menus');
    const { can, meta } = useAdmin();
    const [query] = useQueryState();
    const [notice, notify, clearNotice] = useNotice();
    const tabs = [
        { key: 'header', label: 'Header menu', perm: 'menus.view' },
        { key: 'footer', label: 'Footer menu', perm: 'menus.view' },
        { key: 'social', label: 'Social links', perm: 'menus.view' },
    ].filter((tab) => can(tab.perm));
    const tab = tabs.find((item) => item.key === query.menu)?.key || tabs[0]?.key;

    const configs = {
        header: {
            endpoint: 'header-links',
            title: 'Header menu',
            description: 'The links in the bar under the logo. Use a shop path such as /products?category=fashion or /flash-sale, or a full https:// address.',
            blank: { title: '', url: '/', position: 'left', isActive: true },
            typeLabel: (item) => `${item.position === 'right' ? 'Right' : 'Left'} side`,
            fields: [
                { name: 'title', label: 'Navigation Label', required: true, maxLength: 60 },
                { name: 'url', label: 'URL', required: true, maxLength: 255, placeholder: '/products?category=…' },
                { name: 'position', label: 'Position', type: 'select', options: meta.headerPositions },
                { name: 'isActive', label: 'Show in the menu', type: 'checkbox' },
            ],
            perm: 'menus.update',
        },
        footer: {
            endpoint: 'footer-links',
            title: 'Footer menu',
            description: 'Links to the shop’s information pages, in the footer’s “Important links” and “About” columns.',
            blank: { title: '', page: meta.footerPages[0].value, group: meta.footerGroups[0].value, isActive: true },
            typeLabel: (item) => meta.footerGroups.find((group) => group.value === item.group)?.label || item.group,
            fields: [
                { name: 'title', label: 'Navigation Label', required: true, maxLength: 60 },
                { name: 'page', label: 'Page', type: 'select', options: meta.footerPages },
                { name: 'group', label: 'Column', type: 'select', options: meta.footerGroups },
                { name: 'isActive', label: 'Show in the footer', type: 'checkbox' },
            ],
            perm: 'menus.update',
        },
        social: {
            endpoint: 'social-links',
            title: 'Social links',
            description: 'The social icons in the footer. Use a small square icon and the full profile address.',
            blank: { title: '', url: 'https://', icon: { path: null, file: null }, isActive: true },
            typeLabel: (item) => {
                try {
                    return new URL(item.url).hostname.replace(/^www\./, '');
                } catch {
                    return 'Link';
                }
            },
            fields: [
                { name: 'title', label: 'Name', required: true, maxLength: 60 },
                { name: 'url', label: 'Profile URL', required: true, placeholder: 'https://facebook.com/yourshop' },
                { name: 'icon', label: 'Icon', type: 'image' },
                { name: 'isActive', label: 'Show in the footer', type: 'checkbox' },
            ],
            perm: 'menus.update',
        },
    };

    return (
        <div className="wrap">
            <h1 className="wp-heading-inline">Menus</h1>
            <hr className="wp-header-end" />
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            <nav className="nav-tab-wrapper wp-clearfix" aria-label="Menus">
                {tabs.map((item) => (
                    <Link key={item.key} href={`/admin/appearance/menus?menu=${item.key}`} className={cx('nav-tab', tab === item.key && 'nav-tab-active')}>
                        {item.label}
                    </Link>
                ))}
            </nav>
            {tab && <MenuEditor key={tab} config={configs[tab]} canChange={can(configs[tab].perm)} notify={notify} />}
        </div>
    );
};

/* ------------------------------------------------------------ site identity */

/** A form over /admin/settings for a subset of its fields (logos here, texts in Settings). */
export function SiteSettingsForm({ fields, notify, submitLabel = 'Save Changes' }) {
    const { can, refreshMeta } = useAdmin();
    const { data, error: loadError } = useFetch(() => api.get('settings'), []);
    const [values, setValues] = useState(null);
    const [initial, setInitial] = useState('');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const canChange = can('settings.update');

    const load = (settings) => {
        const next = Object.fromEntries(fields.map((field) => [field.name, field.type === 'image' ? { path: settings[field.name], file: null } : settings[field.name] ?? '']));
        setValues(next);
        setInitial(JSON.stringify(next));
    };
    useEffect(() => {
        if (data) load(data);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);
    useUnsavedChanges(Boolean(values && JSON.stringify(values) !== initial));

    if (loadError) return <Notice type="error"><p>{loadError.message}</p></Notice>;
    if (!values) return <Spinner />;

    const submit = async (event) => {
        event.preventDefault();
        const payload = {};
        const files = {};
        fields.forEach((field) => {
            const value = values[field.name];
            if (field.type === 'image') {
                if (value.file) files[field.name] = value.file;
                else if (data[field.name] && !value.path) payload[field.name] = null;
            } else {
                payload[field.name] = value;
            }
        });
        setBusy(true);
        setError(null);
        try {
            const body = await api.patch('settings', toPayload(payload, files));
            load(body.data);
            refreshMeta();
            notify('success', 'Settings saved.');
        } catch (failure) {
            setError(failure);
            notify('error', failure.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit}>
            <table className="form-table" role="presentation">
                <tbody>
                    {fields.map((field) => (
                        <tr key={field.name}>
                            <th scope="row">
                                <label htmlFor={`setting-${field.name}`}>{field.label}</label>
                            </th>
                            <td>
                                {field.type === 'image' ? (
                                    <ImageField value={values[field.name]} onChange={(next) => setValues({ ...values, [field.name]: next })} setLabel={field.setLabel || 'Select logo'} removeLabel="Remove" previewSize="logo" />
                                ) : (
                                    <input
                                        id={`setting-${field.name}`}
                                        type="text"
                                        className={field.className || 'regular-text'}
                                        maxLength={field.maxLength}
                                        placeholder={field.placeholder}
                                        value={values[field.name]}
                                        onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
                                        disabled={!canChange}
                                    />
                                )}
                                <FieldError error={error} field={field.name} />
                                {field.help && <p className="description">{field.help}</p>}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {canChange && (
                <p className="submit">
                    <input type="submit" className="button button-primary" value={submitLabel} disabled={busy} />
                    {busy && <span className="spinner is-active" />}
                </p>
            )}
        </form>
    );
}

export const SiteIdentity = () => {
    useDocumentTitle('Site Identity');
    const [notice, notify, clearNotice] = useNotice();
    return (
        <div className="wrap">
            <h1>Site Identity</h1>
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            <p className="wpa-screen-intro">The logos at the top and bottom of every page of the shop. The site title and copyright text are under Settings › General.</p>
            <SiteSettingsForm
                notify={notify}
                fields={[
                    { name: 'headerLogo', label: 'Header logo', type: 'image', help: 'Shown in the top bar. A wide PNG with a transparent background, at least 1000 px wide.' },
                    { name: 'footerLogo', label: 'Footer logo', type: 'image', help: 'Shown in the footer. Same format as the header logo.' },
                ]}
            />
        </div>
    );
};
