'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    AppstoreOutlined,
    CarOutlined,
    InboxOutlined,
    SettingOutlined,
    TagsOutlined,
} from '@ant-design/icons';
import { api, fieldError, toPayload } from '../lib/api';
import { dateTime, money } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch, useQueryState, useUnsavedChanges } from '../lib/hooks';
import { CategoryOptions, invalidateLookup, useLookups } from '../lib/lookups';
import ClassicEditor from '../ui/ClassicEditor';
import { AccessMessage, FieldError, Notice, NoticeArea, PageHeader, Postbox, Spinner, cx, useNotice } from '../ui/core';
import { GalleryField, ImageField } from '../ui/media';

const BLANK = {
    title: '',
    slug: '',
    sku: '',
    categoryId: '',
    brandId: '',
    storeId: '',
    shippingRuleId: '',
    collectionIds: [],
    selling: '',
    offered: '',
    stock: 0,
    rating: 0,
    badge: '',
    refundable: true,
    warranty: false,
    overview: '',
    description: '',
    sortOrder: 0,
    isActive: true,
    attributes: [],
};

const toForm = (product) => ({
    title: product.title,
    slug: product.slug,
    // v2 sends null for "none"; the inputs and selects want ''.
    sku: product.sku ?? '',
    categoryId: product.categoryId ?? '',
    brandId: product.brandId ?? '',
    storeId: product.storeId ?? '',
    shippingRuleId: product.shippingRuleId ?? '',
    collectionIds: product.collectionIds,
    selling: product.selling,
    // Money is text ("690.00"), so it is compared as numbers.
    offered: Number(product.offered) < Number(product.selling) ? product.offered : '',
    stock: product.stock,
    rating: product.rating,
    badge: product.badge ?? '',
    refundable: product.refundable,
    warranty: product.warranty,
    overview: product.overview ?? '',
    description: product.description ?? '',
    sortOrder: product.sortOrder,
    isActive: product.isActive,
    // v2 gives the values as a list; the form edits them as "S, M, L".
    attributes: product.attributes.map(({ title, values }, index) => ({
        key: `a${index}`,
        title,
        values: Array.isArray(values) ? values.join(', ') : values,
    })),
});

const toGallery = (product) => product.gallery.map((image) => ({ key: `id-${image.id}`, id: image.id, path: image.image }));

const DATA_TABS = [
    { key: 'general', label: 'General', icon: AppstoreOutlined },
    { key: 'inventory', label: 'Inventory', icon: InboxOutlined },
    { key: 'shipping', label: 'Shipping', icon: CarOutlined },
    { key: 'attributes', label: 'Attributes', icon: TagsOutlined },
    { key: 'advanced', label: 'Advanced', icon: SettingOutlined },
];

const MESSAGES = {
    published: 'Product published.',
    draft: 'Product draft saved. It is hidden from the shop until you publish it.',
    duplicated: 'Product duplicated. This copy is a draft: review it, then publish it.',
};

// Problems in the options come per row ("attributes.0.values"): the box shows the first one.
function AttributesError({ error }) {
    const field = Object.keys(error?.errors || {}).find((key) => key === 'attributes' || key.startsWith('attributes.'));
    return field ? <FieldError error={error} field={field} /> : null;
}

function CategoryBox({ categories, value, onChange, canAdd, onAdded }) {
    const [adding, setAdding] = useState(false);
    const [title, setTitle] = useState('');
    const [parent, setParent] = useState('');
    const [error, setError] = useState(null);

    const add = async () => {
        if (!title.trim()) return;
        try {
            const body = await api.post('categories', { title, parentId: parent || null });
            invalidateLookup('categories');
            onAdded(body.data);
            setTitle('');
            setParent('');
            setAdding(false);
            setError(null);
        } catch (failure) {
            setError(failure.message);
        }
    };

    const tree = categories.filter((category) => !category.parentId);
    return (
        <div id="taxonomy-product_cat" className="categorydiv">
            <div className="tabs-panel">
                <ul className="categorychecklist form-no-clear">
                    {tree.map((category) => (
                        <li key={category.id}>
                            <label className="selectit">
                                <input type="radio" name="product_category" checked={String(value) === String(category.id)} onChange={() => onChange(category.id)} />{' '}
                                {category.title}
                                {!category.isActive && <span className="description"> (hidden)</span>}
                            </label>
                            {categories.some((child) => child.parentId === category.id) && (
                                <ul className="children">
                                    {categories
                                        .filter((child) => child.parentId === category.id)
                                        .map((child) => (
                                            <li key={child.id}>
                                                <label className="selectit">
                                                    <input type="radio" name="product_category" checked={String(value) === String(child.id)} onChange={() => onChange(child.id)} />{' '}
                                                    {child.title}
                                                    {!child.isActive && <span className="description"> (hidden)</span>}
                                                </label>
                                            </li>
                                        ))}
                                </ul>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
            <p className="howto">Pick the most specific category, e.g. a sub-category.</p>
            {canAdd && (
                <div id="product_cat-adder" className="wp-hidden-children">
                    <button type="button" className="button-link taxonomy-add-new" onClick={() => setAdding((open) => !open)} aria-expanded={adding}>
                        + Add new category
                    </button>
                    {adding && (
                        <div className="category-add wp-hidden-child">
                            <label className="screen-reader-text" htmlFor="newproduct_cat">Add new category</label>
                            <input type="text" id="newproduct_cat" className="form-required" placeholder="New category name" value={title} onChange={(event) => setTitle(event.target.value)} />
                            <label className="screen-reader-text" htmlFor="newproduct_cat_parent">Parent category:</label>
                            <select id="newproduct_cat_parent" value={parent} onChange={(event) => setParent(event.target.value)}>
                                <option value="">— Parent category —</option>
                                <CategoryOptions categories={categories} topLevelOnly />
                            </select>
                            <button type="button" className="button category-add-submit" onClick={add}>Add new category</button>
                            {error && <p className="wpa-field-error">{error}</p>}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function AttributesPanel({ attributes, onChange }) {
    const update = (key, field, value) => onChange(attributes.map((item) => (item.key === key ? { ...item, [field]: value } : item)));
    return (
        <div className="woocommerce_options_panel product_attributes">
            <div className="toolbar toolbar-top">
                <span className="description">Options shoppers choose from on the product page, such as Size or Color.</span>
                <button
                    type="button"
                    className="button add_attribute"
                    onClick={() => onChange([...attributes, { key: `n${Date.now()}`, title: '', values: '' }])}
                >
                    Add new
                </button>
            </div>
            {attributes.length === 0 && <p className="wpa-empty">No attributes yet.</p>}
            {attributes.map((item, index) => (
                <div key={item.key} className="woocommerce_attribute wc-metabox">
                    <div className="attribute-fields">
                        <p className="form-field">
                            <label htmlFor={`attribute_name_${index}`}>Name</label>
                            <input id={`attribute_name_${index}`} type="text" maxLength={60} placeholder="e.g. Size" value={item.title} onChange={(event) => update(item.key, 'title', event.target.value)} />
                        </p>
                        <p className="form-field">
                            <label htmlFor={`attribute_values_${index}`}>Value(s)</label>
                            <textarea
                                id={`attribute_values_${index}`}
                                rows={2}
                                maxLength={500}
                                placeholder="Separate values with commas, e.g. S, M, L"
                                value={item.values}
                                onChange={(event) => update(item.key, 'values', event.target.value)}
                            />
                        </p>
                    </div>
                    <div className="attribute-actions">
                        <button type="button" className="button-link delete" onClick={() => onChange(attributes.filter((other) => other.key !== item.key))}>
                            Remove
                        </button>
                        {index > 0 && (
                            <button
                                type="button"
                                className="button-link"
                                onClick={() => {
                                    const next = [...attributes];
                                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                                    onChange(next);
                                }}
                            >
                                Move up
                            </button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}

const ProductEdit = ({ isNew = false }) => {
    const router = useRouter();
    const [query] = useQueryState();
    const id = isNew ? null : query.id;
    const { can, meta } = useAdmin();
    const lookups = useLookups('categories', 'brands', 'stores', 'shipping');
    const { data: product, error: loadError } = useFetch(() => (id ? api.get(`products/${id}`) : Promise.resolve(null)), [id]);
    const [form, setForm] = useState(isNew ? BLANK : null);
    // The main image: the stored path, a picked file, or a link the API downloads on save.
    const [image, setImage] = useState({ path: null, file: null, link: null });
    const [gallery, setGallery] = useState([]);
    const [snapshot, setSnapshot] = useState(isNew ? JSON.stringify([BLANK, null, []]) : null);
    // The stock the form started from. Orders change the stock while the editor is open.
    const [stockBase, setStockBase] = useState(null);
    const [tab, setTab] = useState('general');
    const [editStatus, setEditStatus] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [notice, notify, clearNotice] = useNotice();

    useDocumentTitle(isNew ? 'Add new product' : product ? `Edit “${product.title}”` : 'Edit product');

    // Duplicate opens the copy in this same screen: the last save's notice and errors were about
    // the original, and would hide the "Product duplicated" message.
    useEffect(() => {
        clearNotice();
        setSaveError(null);
    }, [id, clearNotice]);

    useEffect(() => {
        if (!product) return;
        const next = toForm(product);
        const nextGallery = toGallery(product);
        setForm(next);
        setImage({ path: product.image, file: null, link: null });
        setGallery(nextGallery);
        setStockBase(product.stock);
        setSnapshot(JSON.stringify([next, product.image, nextGallery.map((item) => item.id)]));
    }, [product]);

    const current = form ? JSON.stringify([form, image.file ? 'new-file' : image.link || image.path, gallery.map((item) => item.id || item.key)]) : null;
    const dirty = Boolean(form && snapshot && current !== snapshot);
    useUnsavedChanges(dirty && !busy);

    const shippingRule = useMemo(
        () => lookups.shipping.find((rule) => rule.id === form?.shippingRuleId) || lookups.shipping.find((rule) => rule.isDefault),
        [lookups.shipping, form?.shippingRuleId]
    );

    if (!isNew && !id) return <AccessMessage title="Edit product" message="No product was selected." />;
    if (loadError && !product) return <AccessMessage title="Edit product" message={loadError.message} />;
    if (!form) return <div className="wrap"><h1>Edit product</h1><Spinner label="Loading product…" /></div>;

    const set = (field) => (event) => setForm({ ...form, [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value });
    const selling = Number(form.selling) || 0;
    const offered = form.offered === '' ? selling : Number(form.offered) || 0;
    const stockStatus = Number(form.stock) <= 0 ? 'Out of stock' : Number(form.stock) <= meta.lowStockThreshold ? 'Low stock' : 'In stock';

    const validate = () => {
        if (!form.title.trim()) return 'Enter a product name.';
        if (!form.categoryId) return 'Choose a category in the Product categories box.';
        if (!(Number(form.selling) > 0)) return 'Enter a regular price greater than 0 (Product data › General).';
        if (form.offered !== '' && Number(form.offered) > Number(form.selling)) return 'The sale price cannot be higher than the regular price.';
        return null;
    };

    const save = async (publish) => {
        const problem = validate();
        if (problem) {
            notify('error', problem);
            return;
        }
        const isActive = publish === undefined ? form.isActive : publish;
        // The gallery images kept, in their order. Sent on edits only: a new product has none yet.
        const galleryIds = gallery.filter((item) => item.id).map((item) => item.id);
        // v2 makes the slug from the title and never changes it, so it is not sent. Ids stay text
        // (24 hex characters) and prices go as typed: v2 takes money as "690.00".
        const data = {
            title: form.title.trim(),
            sku: form.sku || null,
            categoryId: form.categoryId,
            brandId: form.brandId || null,
            storeId: form.storeId || null,
            shippingRuleId: form.shippingRuleId || null,
            collectionIds: form.collectionIds,
            selling: String(form.selling).trim(),
            offered: form.offered === '' ? null : String(form.offered).trim(),
            rating: Number(form.rating) || 0,
            badge: form.badge,
            refundable: form.refundable,
            warranty: form.warranty,
            overview: form.overview,
            description: form.description,
            sortOrder: Number(form.sortOrder) || 0,
            isActive,
            attributes: form.attributes.filter((item) => item.title.trim() || item.values.trim()).map(({ title, values }) => ({ title, values })),
            ...(isNew ? {} : { galleryIds }),
        };
        // Send the stock only when it was changed here, with the number it replaces, so the
        // server can refuse it if orders have changed the stock in the meantime.
        const stock = Number(form.stock) || 0;
        if (isNew) data.stock = stock;
        else if (stock !== stockBase) Object.assign(data, { stock, originalStock: stockBase });
        if (image.link) data.imageUrl = image.link;
        else if (!image.file && product?.image && !image.path) data.image = null;
        const uploads = gallery.filter((item) => item.file);
        const payload = toPayload(data, { image: image.file, 'gallery_add[]': uploads.map((item) => item.file) });

        setBusy(true);
        setSaveError(null);
        try {
            let saved = (isNew ? await api.post('products', payload) : await api.patch(`products/${id}`, payload)).data;
            // New images are added after the existing ones; put them where they were dropped.
            if (uploads.length) {
                const added = saved.gallery.slice(galleryIds.length).map((item) => item.id);
                const wanted = gallery.map((item) => (item.id ? item.id : added.shift())).filter(Boolean);
                if (wanted.join() !== saved.gallery.map((item) => item.id).join()) {
                    saved = (await api.patch(`products/${saved.id}`, { galleryIds: wanted })).data;
                }
            }
            if (isNew) {
                setSnapshot(current); // leaving without a warning
                router.replace(`/admin/products/edit?id=${saved.id}&message=${isActive ? 'published' : 'draft'}`);
                return;
            }
            const next = toForm(saved);
            setForm(next);
            setImage({ path: saved.image, file: null, link: null });
            const nextGallery = toGallery(saved);
            setGallery(nextGallery);
            setStockBase(saved.stock);
            setSnapshot(JSON.stringify([next, saved.image, nextGallery.map((item) => item.id)]));
            setEditStatus(false);
            notify('success', isActive ? 'Product updated.' : 'Product draft updated. It is hidden from the shop.');
        } catch (failure) {
            setSaveError(failure);
            notify('error', failure.message);
            if (fieldError(failure, 'stock') && !isNew) {
                // The stock moved while editing: show the field, and take the current
                // number as the new starting point so the next save goes through.
                setTab('inventory');
                api.get(`products/${id}`).then((fresh) => setStockBase(fresh.stock)).catch(() => {});
            }
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!window.confirm(`You are about to permanently delete “${form.title}”. This cannot be undone. Past orders keep their copy of the product.`)) return;
        try {
            await api.delete(`products/${id}`);
            setSnapshot(current);
            router.push('/admin/products?message=deleted');
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    const duplicate = async () => {
        try {
            const body = await api.post(`products/${id}/duplicate`);
            router.push(`/admin/products/edit?id=${body.data.id}&message=duplicated`);
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    const storefrontUrl = id ? `/products/details?product_id=${id}` : null;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const published = product?.isActive;
    const canSave = isNew ? can('products.create') : can('products.update');

    return (
        <div className="wrap">
            <PageHeader
                title={isNew ? 'Add new product' : 'Edit product'}
                action={!isNew && can('products.create') ? { label: 'Add New Product', href: '/admin/products/new' } : null}
            />
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            {!notice && MESSAGES[query.message] && (
                <Notice type="success">
                    <p>
                        {MESSAGES[query.message]}{' '}
                        {published && storefrontUrl && <a href={storefrontUrl} target="_blank" rel="noopener noreferrer">View product</a>}
                    </p>
                </Notice>
            )}
            {notice?.type === 'success' && published && storefrontUrl && (
                <p className="wpa-after-notice">
                    <a href={storefrontUrl} target="_blank" rel="noopener noreferrer">View product in the shop →</a>
                </p>
            )}

            <form
                id="post"
                onSubmit={(event) => {
                    event.preventDefault();
                    save(isNew ? true : undefined);
                }}
            >
                <div id="poststuff">
                    <div id="post-body" className="metabox-holder columns-2">
                        <div id="post-body-content">
                            <div id="titlediv">
                                <div id="titlewrap">
                                    <label className="screen-reader-text" htmlFor="title">Product name</label>
                                    <input type="text" id="title" size={30} value={form.title} placeholder="Product name" autoComplete="off" maxLength={255} onChange={set('title')} />
                                </div>
                                <FieldError error={saveError} field="title" />
                                {!isNew && (
                                    <div className="inside">
                                        <div id="edit-slug-box">
                                            <strong>Permalink:</strong>{' '}
                                            {published ? (
                                                <a href={storefrontUrl} target="_blank" rel="noopener noreferrer">{origin}{storefrontUrl}</a>
                                            ) : (
                                                <span>{origin}{storefrontUrl} (shown once published)</span>
                                            )}
                                            <span className="slug-sep">·</span>
                                            <strong>Slug:</strong>{' '}
                                            {/* v2 makes the slug from the name once and never changes it. */}
                                            <span id="editable-post-name">{form.slug || '(from the name)'}</span>
                                            <FieldError error={saveError} field="slug" />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div id="postdivrich" className="postarea">
                                <ClassicEditor id="content" label="Description" value={form.description} onChange={(value) => setForm({ ...form, description: value })} height={300} />
                            </div>
                        </div>

                        <div id="postbox-container-1" className="postbox-container">
                            <Postbox id="submitdiv" title={isNew ? 'Publish' : 'Publish'} closable={false}>
                                <div className="submitbox" id="submitpost">
                                    <div id="minor-publishing">
                                        {(isNew || !form.isActive) && (
                                            <div id="minor-publishing-actions">
                                                <div id="save-action">
                                                    <button type="button" className="button" onClick={() => save(false)} disabled={busy || !canSave}>Save Draft</button>
                                                </div>
                                                <div className="clear" />
                                            </div>
                                        )}
                                        <div id="misc-publishing-actions">
                                            <div className="misc-pub-section misc-pub-post-status">
                                                Status: <strong id="post-status-display">{isNew ? 'Not saved yet' : form.isActive ? 'Published' : 'Draft'}</strong>{' '}
                                                {!isNew && !editStatus && (
                                                    <button type="button" className="edit-post-status button-link" onClick={() => setEditStatus(true)}>Edit</button>
                                                )}
                                                {editStatus && (
                                                    <div id="post-status-select">
                                                        <select value={String(form.isActive)} onChange={(event) => setForm({ ...form, isActive: event.target.value === 'true' })}>
                                                            <option value="true">Published</option>
                                                            <option value="false">Draft</option>
                                                        </select>{' '}
                                                        <button type="button" className="button" onClick={() => setEditStatus(false)}>OK</button>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="misc-pub-section misc-pub-visibility">
                                                Catalog visibility: <strong>{form.isActive ? 'Shop and search results' : 'Hidden'}</strong>
                                            </div>
                                            <div className="misc-pub-section curtime misc-pub-curtime">
                                                {isNew ? <>Publish <strong>immediately</strong></> : <>Created on: <strong>{dateTime(product.createdAt)}</strong></>}
                                            </div>
                                            {!isNew && (
                                                <div className="misc-pub-section misc-pub-revisions">
                                                    Last modified: <strong>{dateTime(product.updatedAt)}</strong>
                                                </div>
                                            )}
                                            {!isNew && can('products.create') && (
                                                <div className="misc-pub-section">
                                                    <button type="button" className="button-link" onClick={duplicate}>Copy to a new draft</button>
                                                </div>
                                            )}
                                        </div>
                                        <div className="clear" />
                                    </div>
                                    <div id="major-publishing-actions">
                                        <div id="delete-action">
                                            {!isNew && can('products.delete') && (
                                                <button type="button" className="button-link submitdelete deletion" onClick={remove}>Delete permanently</button>
                                            )}
                                        </div>
                                        <div id="publishing-action">
                                            {busy && <span className="spinner is-active" />}
                                            {isNew || !form.isActive ? (
                                                <button type="button" className="button button-primary button-large" onClick={() => save(true)} disabled={busy || !canSave}>
                                                    Publish
                                                </button>
                                            ) : (
                                                <button type="submit" className="button button-primary button-large" disabled={busy || !canSave}>Update</button>
                                            )}
                                        </div>
                                        <div className="clear" />
                                    </div>
                                </div>
                            </Postbox>

                            <Postbox id="product_catdiv" title="Product categories">
                                <CategoryBox
                                    categories={lookups.categories}
                                    value={form.categoryId}
                                    onChange={(categoryId) => setForm({ ...form, categoryId })}
                                    canAdd={can('categories.create')}
                                    onAdded={(category) => {
                                        lookups.refresh('categories');
                                        setForm((state) => ({ ...state, categoryId: category.id }));
                                    }}
                                />
                                <FieldError error={saveError} field="categoryId" />
                            </Postbox>

                            <Postbox id="product_branddiv" title="Brand">
                                <select className="widefat" value={form.brandId} onChange={set('brandId')} aria-label="Brand">
                                    <option value="">— No brand —</option>
                                    {lookups.brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.title}</option>)}
                                </select>
                                {can('brands.view') && <p className="howto"><Link href="/admin/products/brands">Manage brands</Link></p>}
                            </Postbox>

                            <Postbox id="product_storediv" title="Store">
                                <select className="widefat" value={form.storeId} onChange={set('storeId')} aria-label="Store">
                                    <option value="">— No store —</option>
                                    {lookups.stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
                                </select>
                                <p className="howto">The seller that ships this product. Its WhatsApp number shows on the product page.</p>
                            </Postbox>

                            <Postbox id="postimagediv" title="Product image">
                                <ImageField
                                    value={image}
                                    onChange={setImage}
                                    setLabel="Set product image"
                                    removeLabel="Remove product image"
                                    hint="Square, at least 600 × 600 px. Shown on product cards. Without one, a placeholder is shown."
                                    allowLink
                                />
                                <FieldError error={saveError} field="image" />
                                <FieldError error={saveError} field="imageUrl" />
                            </Postbox>

                            <Postbox id="woocommerce-product-images" title="Product gallery">
                                <GalleryField items={gallery} onChange={setGallery} />
                                <FieldError error={saveError} field="gallery_add[]" />
                                <FieldError error={saveError} field="galleryIds" />
                            </Postbox>

                            <Postbox id="product_collections" title="Home page">
                                <p className="howto">Show this product in these rails on the home page:</p>
                                <ul className="categorychecklist">
                                    {meta.collections.map((collection) => (
                                        <li key={collection.id}>
                                            <label className="selectit">
                                                <input
                                                    type="checkbox"
                                                    checked={form.collectionIds.includes(collection.id)}
                                                    onChange={(event) =>
                                                        setForm({
                                                            ...form,
                                                            collectionIds: event.target.checked
                                                                ? [...form.collectionIds, collection.id]
                                                                : form.collectionIds.filter((value) => value !== collection.id),
                                                        })
                                                    }
                                                />{' '}
                                                {collection.title}
                                            </label>
                                        </li>
                                    ))}
                                </ul>
                                <FieldError error={saveError} field="collectionIds" />
                            </Postbox>
                        </div>

                        <div id="postbox-container-2" className="postbox-container">
                            <Postbox
                                id="woocommerce-product-data"
                                title={<>Product data <span className="type_box">— Simple product</span></>}
                                closable={false}
                            >
                                <div className="panel-wrap product_data">
                                    <ul className="product_data_tabs wc-tabs" role="tablist">
                                        {DATA_TABS.map((item) => (
                                            <li key={item.key} className={cx(`${item.key}_options`, tab === item.key && 'active')}>
                                                <button type="button" role="tab" aria-selected={tab === item.key} onClick={() => setTab(item.key)}>
                                                    <item.icon /> <span>{item.label}</span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>

                                    {tab === 'general' && (
                                        <div className="panel woocommerce_options_panel">
                                            <div className="options_group pricing">
                                                <p className="form-field">
                                                    <label htmlFor="_regular_price">Regular price (৳)</label>
                                                    <input type="number" id="_regular_price" className="short wc_input_price" min="0.01" step="0.01" value={form.selling} onChange={set('selling')} />
                                                    <FieldError error={saveError} field="selling" />
                                                </p>
                                                <p className="form-field">
                                                    <label htmlFor="_sale_price">Sale price (৳)</label>
                                                    <input type="number" id="_sale_price" className="short wc_input_price" min="0.01" step="0.01" placeholder="No discount" value={form.offered} onChange={set('offered')} />
                                                    <span className="description">
                                                        {form.offered !== '' && offered < selling && selling > 0
                                                            ? `Customers pay ${money(offered)} instead of ${money(selling)} (${Math.round(((selling - offered) / selling) * 100)}% off).`
                                                            : 'Leave empty to sell at the regular price.'}
                                                    </span>
                                                    <FieldError error={saveError} field="offered" />
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {tab === 'inventory' && (
                                        <div className="panel woocommerce_options_panel">
                                            <div className="options_group">
                                                <p className="form-field">
                                                    <label htmlFor="_sku">SKU</label>
                                                    <input type="text" id="_sku" className="short" maxLength={64} value={form.sku} onChange={set('sku')} />
                                                    <span className="description">Optional. Your own stock code; it must be unique.</span>
                                                    <FieldError error={saveError} field="sku" />
                                                </p>
                                            </div>
                                            <div className="options_group">
                                                <p className="form-field">
                                                    <label htmlFor="_stock">Stock quantity</label>
                                                    <input type="number" id="_stock" className="short" min="0" step="1" value={form.stock} onChange={set('stock')} />
                                                    <FieldError error={saveError} field="stock" />
                                                </p>
                                                <p className="form-field">
                                                    <label>Stock status</label>
                                                    <span className="readonly-value">
                                                        <strong>{stockStatus}</strong> — at 0 the product shows “Out of stock” and cannot be bought. Low stock means{' '}
                                                        {meta.lowStockThreshold} or fewer.
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {tab === 'shipping' && (
                                        <div className="panel woocommerce_options_panel">
                                            <div className="options_group">
                                                <p className="form-field">
                                                    <label htmlFor="_shipping_rule">Shipping rule</label>
                                                    <select id="_shipping_rule" value={form.shippingRuleId} onChange={set('shippingRuleId')}>
                                                        <option value="">Default (the store’s standard charges)</option>
                                                        {lookups.shipping.map((rule) => (
                                                            <option key={rule.id} value={rule.id}>{rule.title}{rule.isDefault ? ' (default)' : ''}</option>
                                                        ))}
                                                    </select>
                                                    <FieldError error={saveError} field="shippingRuleId" />
                                                </p>
                                                {shippingRule && (
                                                    <p className="form-field">
                                                        <label>Delivery charges</label>
                                                        <span className="readonly-value">
                                                            {shippingRule.places.map((place) => `${place.title}: ${money(place.price)}`).join(' · ')}
                                                        </span>
                                                    </p>
                                                )}
                                                <p className="form-field">
                                                    <label />
                                                    <span className="description">
                                                        Charged once per order; if an order mixes rules, the first product’s rule applies.{' '}
                                                        {can('shippingRules.view') && <Link href="/admin/settings?tab=shipping">Edit shipping rules</Link>}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {tab === 'attributes' && (
                                        <div className="panel">
                                            <AttributesPanel attributes={form.attributes} onChange={(attributes) => setForm({ ...form, attributes })} />
                                            <AttributesError error={saveError} />
                                        </div>
                                    )}

                                    {tab === 'advanced' && (
                                        <div className="panel woocommerce_options_panel">
                                            <div className="options_group">
                                                <p className="form-field">
                                                    <label htmlFor="_badge">Badge</label>
                                                    <input type="text" id="_badge" className="short" maxLength={30} placeholder="e.g. Hot, Sale, New" value={form.badge} onChange={set('badge')} />
                                                    <span className="description">A short label on the product card.</span>
                                                    <FieldError error={saveError} field="badge" />
                                                </p>
                                                <p className="form-field">
                                                    <label htmlFor="_rating">Rating</label>
                                                    <input type="number" id="_rating" className="short" min="0" max="5" step="0.1" value={form.rating} onChange={set('rating')} />
                                                    <span className="description">0 to 5, shown as stars.</span>
                                                    <FieldError error={saveError} field="rating" />
                                                </p>
                                                <p className="form-field">
                                                    <label htmlFor="_menu_order">Menu order</label>
                                                    <input type="number" id="_menu_order" className="short" min="0" step="1" value={form.sortOrder} onChange={set('sortOrder')} />
                                                    <span className="description">Lower numbers come first when shoppers sort by “Featured”.</span>
                                                    <FieldError error={saveError} field="sortOrder" />
                                                </p>
                                            </div>
                                            <div className="options_group">
                                                <p className="form-field form-field-checkbox">
                                                    <label htmlFor="_refundable">Refundable</label>
                                                    <input type="checkbox" id="_refundable" checked={form.refundable} onChange={set('refundable')} />
                                                    <span className="description">Show “Refundable” in the product details.</span>
                                                </p>
                                                <p className="form-field form-field-checkbox">
                                                    <label htmlFor="_warranty">Warranty</label>
                                                    <input type="checkbox" id="_warranty" checked={form.warranty} onChange={set('warranty')} />
                                                    <span className="description">Show that the product has a warranty.</span>
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                    <div className="clear" />
                                </div>
                            </Postbox>

                            <Postbox id="postexcerpt" title="Product short description">
                                <ClassicEditor id="excerpt" value={form.overview} onChange={(value) => setForm({ ...form, overview: value })} height={160} />
                                <p className="howto">Key points shown next to the product photo, e.g. a bulleted list.</p>
                            </Postbox>
                        </div>
                    </div>
                    <br className="clear" />
                </div>
            </form>
        </div>
    );
};

export default ProductEdit;
