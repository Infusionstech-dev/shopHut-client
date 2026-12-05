'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PictureOutlined, StarFilled } from '@ant-design/icons';
import { api, fieldError } from '../lib/api';
import { listDate, money, numberFormat } from '../lib/format';
import { useAdmin, useDocumentTitle } from '../lib/hooks';
import { CategoryOptions, useLookups } from '../lib/lookups';
import { ListScreen, useListScreen } from '../ui/ListTable';
import { Notice, Thumb } from '../ui/core';

export function StockMark({ product }) {
    if (product.stockStatus === 'outofstock') return <mark className="outofstock">Out of stock</mark>;
    if (product.stockStatus === 'lowstock') return <mark className="lowstock">Low stock ({numberFormat(product.stock)})</mark>;
    return <mark className="instock">In stock ({numberFormat(product.stock)})</mark>;
}

export function PriceHtml({ selling, offered }) {
    // Money comes as text ("690.00"): compared as text, "990.00" would be above "1250.00".
    if (Number(offered) < Number(selling)) {
        return (
            <span className="price">
                <del aria-label={`Regular price ${money(selling)}`}>{money(selling)}</del> <ins>{money(offered)}</ins>
            </span>
        );
    }
    return <span className="price">{money(offered)}</span>;
}

function QuickEdit({ product, span, categories, collections, onCancel, onSaved, onStale }) {
    const [form, setForm] = useState({
        title: product.title,
        slug: product.slug,
        sku: product.sku,
        selling: product.selling,
        offered: Number(product.offered) < Number(product.selling) ? product.offered : '',
        stock: product.stock,
        isActive: product.isActive,
        categoryId: product.category?.id || '',
        badge: product.badge || '',
        collectionIds: product.collectionIds,
    });
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const set = (field) => (event) => setForm({ ...form, [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value });

    const save = async () => {
        setBusy(true);
        setError(null);
        // v2 makes the slug from the title once and never changes it, so it is not sent.
        const { stock, slug, ...fields } = form;
        try {
            await api.patch(`products/${product.id}`, {
                ...fields,
                // Money and ids stay text: v2 takes "690.00" and 24-character hex ids.
                offered: fields.offered === '' ? null : fields.offered,
                sku: fields.sku || null,
                // A row without a category keeps it that way rather than sending an empty id.
                categoryId: fields.categoryId || undefined,
                isActive: fields.isActive === true || fields.isActive === 'true',
                // A changed stock goes with the number it replaces: orders may have changed it since.
                ...(Number(stock) !== product.stock ? { stock: Number(stock), originalStock: product.stock } : {}),
            });
            onSaved();
        } catch (failure) {
            setError(failure.message);
            setBusy(false);
            // Reload the row, so the next try starts from the current stock.
            if (fieldError(failure, 'stock')) onStale();
        }
    };

    return (
        <tr className="inline-edit-row inline-edit-row-post quick-edit-row inline-editor">
            <td colSpan={span} className="colspanchange">
                <div className="inline-edit-wrapper" role="region" aria-label="Quick Edit">
                    <fieldset className="inline-edit-col-left">
                        <legend className="inline-edit-legend">Quick Edit</legend>
                        <div className="inline-edit-col">
                            <label>
                                <span className="title">Title</span>
                                <span className="input-text-wrap"><input type="text" value={form.title} onChange={set('title')} /></span>
                            </label>
                            <label>
                                <span className="title">Slug</span>
                                <span className="input-text-wrap"><input type="text" value={form.slug} readOnly title="Made from the name when the product was created; it does not change." /></span>
                            </label>
                            <label>
                                <span className="title">SKU</span>
                                <span className="input-text-wrap"><input type="text" value={form.sku || ''} onChange={set('sku')} /></span>
                            </label>
                            <div className="inline-edit-group">
                                <label className="alignleft">
                                    <span className="title">Price</span>
                                    <span className="input-text-wrap"><input type="number" min="0.01" step="0.01" value={form.selling} onChange={set('selling')} /></span>
                                </label>
                                <label className="alignleft">
                                    <span className="title">Sale</span>
                                    <span className="input-text-wrap"><input type="number" min="0.01" step="0.01" placeholder="None" value={form.offered} onChange={set('offered')} /></span>
                                </label>
                            </div>
                        </div>
                    </fieldset>
                    <fieldset className="inline-edit-col-center">
                        <div className="inline-edit-col">
                            <span className="title inline-edit-categories-label">Category</span>
                            <select value={form.categoryId} onChange={set('categoryId')} className="wide-select">
                                <CategoryOptions categories={categories} />
                            </select>
                            <span className="title">Home page</span>
                            <ul className="cat-checklist">
                                {collections.map((collection) => (
                                    <li key={collection.id}>
                                        <label>
                                            <input
                                                type="checkbox"
                                                checked={form.collectionIds.includes(collection.id)}
                                                onChange={(event) =>
                                                    setForm({
                                                        ...form,
                                                        collectionIds: event.target.checked
                                                            ? [...form.collectionIds, collection.id]
                                                            : form.collectionIds.filter((id) => id !== collection.id),
                                                    })
                                                }
                                            />{' '}
                                            {collection.title}
                                        </label>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </fieldset>
                    <fieldset className="inline-edit-col-right">
                        <div className="inline-edit-col">
                            <label>
                                <span className="title">Stock qty</span>
                                <span className="input-text-wrap"><input type="number" min="0" step="1" value={form.stock} onChange={set('stock')} /></span>
                            </label>
                            <label>
                                <span className="title">Badge</span>
                                <span className="input-text-wrap"><input type="text" maxLength={30} placeholder="e.g. Hot, New" value={form.badge} onChange={set('badge')} /></span>
                            </label>
                            <label className="inline-edit-status">
                                <span className="title">Status</span>
                                <select value={String(form.isActive)} onChange={(event) => setForm({ ...form, isActive: event.target.value === 'true' })}>
                                    <option value="true">Published</option>
                                    <option value="false">Draft</option>
                                </select>
                            </label>
                        </div>
                    </fieldset>
                    <div className="submit inline-edit-save">
                        <button type="button" className="button button-primary save" onClick={save} disabled={busy}>Update</button>
                        <button type="button" className="button cancel" onClick={onCancel}>Cancel</button>
                        {busy && <span className="spinner is-active" />}
                        {error && <div className="notice notice-error notice-alt inline"><p className="error">{error}</p></div>}
                    </div>
                </div>
            </td>
        </tr>
    );
}

const PRICE_MODES = [
    { value: '', label: '— No change —' },
    { value: 'set', label: 'Change to:' },
    { value: 'increase', label: 'Increase existing price by (fixed amount or %):' },
    { value: 'decrease', label: 'Decrease existing price by (fixed amount or %):' },
];

function BulkEdit({ products, categories, brands, stores, shipping, collections, onCancel, onDone, onRemove }) {
    const [form, setForm] = useState({
        regularMode: '', regularValue: '', saleMode: '', saleValue: '', stock: '', isActive: '', categoryId: '', brandId: '',
        storeId: '', shippingRuleId: '', badgeMode: '', badge: '', collectionsAdd: [], collectionsRemove: [],
    });
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });

    const save = async () => {
        const data = {};
        // Ids stay text: v2's are 24-character hex strings.
        if (form.regularMode) data.regularPrice = { mode: form.regularMode, value: form.regularValue };
        if (form.saleMode) data.salePrice = { mode: form.saleMode, value: form.saleValue };
        if (form.stock !== '') data.stock = Number(form.stock);
        if (form.isActive !== '') data.isActive = form.isActive === 'true';
        if (form.categoryId) data.categoryId = form.categoryId;
        if (form.brandId) data.brandId = form.brandId === 'none' ? null : form.brandId;
        if (form.storeId) data.storeId = form.storeId === 'none' ? null : form.storeId;
        if (form.shippingRuleId) data.shippingRuleId = form.shippingRuleId;
        if (form.badgeMode) data.badge = form.badgeMode === 'clear' ? '' : form.badge;
        if (form.collectionsAdd.length) data.collectionsAdd = form.collectionsAdd;
        if (form.collectionsRemove.length) data.collectionsRemove = form.collectionsRemove;
        if (!Object.keys(data).length) {
            setError('Choose at least one change.');
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const body = await api.post('products/bulk', { action: 'edit', ids: products.map((product) => product.id), data });
            onDone(body.message);
        } catch (failure) {
            setError(failure.message);
            setBusy(false);
        }
    };

    const toggle = (field, id) => (event) =>
        setForm({ ...form, [field]: event.target.checked ? [...form[field], id] : form[field].filter((value) => value !== id) });

    return (
        <div id="bulk-edit" className="inline-edit-row bulk-edit-row bulk-edit-row-post inline-editor" role="region" aria-label="Bulk Edit">
            <div className="inline-edit-wrapper">
                <fieldset className="inline-edit-col-left">
                    <legend className="inline-edit-legend">Bulk Edit</legend>
                    <div className="inline-edit-col">
                        <div id="bulk-title-div">
                            <ul id="bulk-titles-list" aria-label="Selected products">
                                {products.map((product) => (
                                    <li key={product.id}>
                                        <button type="button" className="button-link ntdelbutton" onClick={() => onRemove(product.id)} aria-label={`Remove “${product.title}” from Bulk Edit`}>×</button>
                                        <span className="ntdeltitle">{product.title}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </fieldset>
                <fieldset className="inline-edit-col-center">
                    <div className="inline-edit-col">
                        <label>
                            <span className="title">Price</span>
                            <select value={form.regularMode} onChange={set('regularMode')}>
                                {PRICE_MODES.map((mode) => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
                            </select>
                        </label>
                        {form.regularMode && (
                            <label className="change-input">
                                <input type="text" placeholder="Enter price (৳) or %" value={form.regularValue} onChange={set('regularValue')} />
                            </label>
                        )}
                        <label>
                            <span className="title">Sale</span>
                            <select value={form.saleMode} onChange={set('saleMode')}>
                                {PRICE_MODES.map((mode) => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
                                <option value="regular_minus">Set to regular price decreased by (fixed amount or %):</option>
                                <option value="clear">Remove the sale price (sell at the regular price)</option>
                            </select>
                        </label>
                        {form.saleMode && form.saleMode !== 'clear' && (
                            <label className="change-input">
                                <input type="text" placeholder="Enter sale price (৳) or %" value={form.saleValue} onChange={set('saleValue')} />
                            </label>
                        )}
                        <label>
                            <span className="title">Stock qty</span>
                            <input type="number" min="0" step="1" placeholder="— No change —" value={form.stock} onChange={set('stock')} />
                        </label>
                        <label>
                            <span className="title">Badge</span>
                            <select value={form.badgeMode} onChange={set('badgeMode')}>
                                <option value="">— No change —</option>
                                <option value="set">Change to:</option>
                                <option value="clear">Remove badge</option>
                            </select>
                        </label>
                        {form.badgeMode === 'set' && (
                            <label className="change-input">
                                <input type="text" maxLength={30} placeholder="e.g. Sale" value={form.badge} onChange={set('badge')} />
                            </label>
                        )}
                    </div>
                </fieldset>
                <fieldset className="inline-edit-col-right">
                    <div className="inline-edit-col">
                        <label>
                            <span className="title">Status</span>
                            <select value={form.isActive} onChange={set('isActive')}>
                                <option value="">— No change —</option>
                                <option value="true">Published</option>
                                <option value="false">Draft</option>
                            </select>
                        </label>
                        <label>
                            <span className="title">Category</span>
                            <select value={form.categoryId} onChange={set('categoryId')}>
                                <option value="">— No change —</option>
                                <CategoryOptions categories={categories} />
                            </select>
                        </label>
                        <label>
                            <span className="title">Brand</span>
                            <select value={form.brandId} onChange={set('brandId')}>
                                <option value="">— No change —</option>
                                <option value="none">No brand</option>
                                {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.title}</option>)}
                            </select>
                        </label>
                        <label>
                            <span className="title">Store</span>
                            <select value={form.storeId} onChange={set('storeId')}>
                                <option value="">— No change —</option>
                                <option value="none">No store</option>
                                {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
                            </select>
                        </label>
                        <label>
                            <span className="title">Shipping</span>
                            <select value={form.shippingRuleId} onChange={set('shippingRuleId')}>
                                <option value="">— No change —</option>
                                {shipping.map((rule) => <option key={rule.id} value={rule.id}>{rule.title}</option>)}
                            </select>
                        </label>
                        <div className="bulk-collections">
                            <span className="title">Home page</span>
                            {collections.map((collection) => (
                                <span key={collection.id} className="bulk-collection">
                                    <span>{collection.title}</span>
                                    <label><input type="checkbox" checked={form.collectionsAdd.includes(collection.id)} onChange={toggle('collectionsAdd', collection.id)} /> Add</label>
                                    <label><input type="checkbox" checked={form.collectionsRemove.includes(collection.id)} onChange={toggle('collectionsRemove', collection.id)} /> Remove</label>
                                </span>
                            ))}
                        </div>
                    </div>
                </fieldset>
                <div className="submit inline-edit-save">
                    <button type="button" className="button button-primary" onClick={save} disabled={busy}>Update</button>
                    <button type="button" className="button cancel" onClick={onCancel}>Cancel</button>
                    {busy && <span className="spinner is-active" />}
                    {error && <div className="notice notice-error notice-alt inline"><p className="error">{error}</p></div>}
                </div>
            </div>
        </div>
    );
}

const Products = () => {
    useDocumentTitle('Products');
    const router = useRouter();
    const { can, meta } = useAdmin();
    const list = useListScreen({ endpoint: 'products', screen: 'products', filterKeys: ['category', 'stock', 'brand', 'store', 'collection'] });
    const { query, counts, notify, reload } = list;
    const lookups = useLookups('categories', 'brands', 'stores', 'shipping');
    const [quickEdit, setQuickEdit] = useState(null);
    const [bulkEdit, setBulkEdit] = useState(null);
    const [filters, setFilters] = useState({});
    useEffect(() => setFilters({ category: query.category || '', stock: query.stock || '', brand: query.brand || '' }), [query.category, query.stock, query.brand]);

    const canEdit = can('products.update');
    const canDelete = can('products.delete');

    const remove = async (product) => {
        if (!window.confirm(`You are about to permanently delete “${product.title}”. This cannot be undone. Past orders keep their copy of the product.`)) return;
        try {
            await api.delete(`products/${product.id}`);
            notify('success', `“${product.title}” deleted.`);
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const duplicate = async (product) => {
        try {
            const body = await api.post(`products/${product.id}/duplicate`);
            router.push(`/admin/products/edit?id=${body.data.id}&message=duplicated`);
        } catch (error) {
            notify('error', error.message);
        }
    };

    const columns = [
        {
            key: 'thumb',
            label: <PictureOutlined aria-label="Image" />,
            title: 'Image',
            width: 52,
            render: (product) => (
                <Link href={`/admin/products/edit?id=${product.id}`} tabIndex={-1}>
                    <Thumb path={product.image} size={40} alt="" />
                </Link>
            ),
        },
        {
            key: 'name',
            label: 'Name',
            primary: true,
            sortable: 'title',
            render: (product) => (
                <strong>
                    <Link className="row-title" href={`/admin/products/edit?id=${product.id}`}>{product.title}</Link>
                    {!product.isActive && <span className="post-state"> — Draft</span>}
                </strong>
            ),
        },
        { key: 'sku', label: 'SKU', sortable: 'sku', render: (product) => product.sku || <span className="na">–</span> },
        { key: 'stock', label: 'Stock', sortable: 'stock', render: (product) => <StockMark product={product} /> },
        { key: 'price', label: 'Price', sortable: 'price', render: (product) => <PriceHtml selling={product.selling} offered={product.offered} /> },
        {
            key: 'categories',
            label: 'Categories',
            render: (product) =>
                product.category ? (
                    <Link href={`/admin/products?category=${product.category.id}`}>{product.category.path}</Link>
                ) : (
                    <span className="na">–</span>
                ),
        },
        { key: 'brand', label: 'Brand', render: (product) => (product.brand ? <Link href={`/admin/products?brand=${product.brand.id}`}>{product.brand.title}</Link> : <span className="na">–</span>) },
        {
            key: 'featured',
            label: <StarFilled aria-label="Home page" />,
            title: 'Home page collections',
            width: 120,
            render: (product) =>
                product.collectionIds.length ? (
                    <span className="wpa-collection-tags">
                        {meta.collections
                            .filter((collection) => product.collectionIds.includes(collection.id))
                            .map((collection) => (
                                <span key={collection.id} className="wpa-tag">{collection.title}</span>
                            ))}
                    </span>
                ) : (
                    <span className="na">–</span>
                ),
        },
        {
            key: 'date',
            label: 'Date',
            sortable: 'date',
            firstOrder: 'desc',
            render: (product) => (
                <>
                    {product.isActive ? 'Published' : 'Last Modified'}
                    <br />
                    {listDate(product.isActive ? product.createdAt : product.updatedAt)}
                </>
            ),
        },
    ];

    const rowActions = (product) => [
        { label: `ID: ${product.id}`, className: 'id' },
        canEdit && { label: 'Edit', href: `/admin/products/edit?id=${product.id}`, className: 'edit' },
        canEdit && { label: 'Quick Edit', onClick: () => { setBulkEdit(null); setQuickEdit(product.id); }, className: 'inline' },
        canDelete && { label: 'Delete', onClick: () => remove(product), className: 'trash' },
        can('products.create') && { label: 'Duplicate', onClick: () => duplicate(product), className: 'duplicate' },
        product.isActive && { label: 'View', href: `/products/details?product_id=${product.id}`, external: true, className: 'view' },
    ];

    const bulkActions = [
        canEdit && { value: 'edit', label: 'Edit', handler: (ids) => { setQuickEdit(null); setBulkEdit(ids); } },
        canEdit && { value: 'publish', label: 'Publish' },
        canEdit && { value: 'draft', label: 'Move to Drafts' },
        canDelete && { value: 'delete', label: 'Delete permanently', confirm: 'You are about to permanently delete the selected products. This cannot be undone.' },
    ].filter(Boolean);

    const filterBar = (
        <>
            <label htmlFor="product_cat" className="screen-reader-text">Filter by category</label>
            <select id="product_cat" value={filters.category || ''} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>
                <option value="">Select a category</option>
                <CategoryOptions categories={lookups.categories} />
            </select>
            <label htmlFor="stock_status" className="screen-reader-text">Filter by stock status</label>
            <select id="stock_status" value={filters.stock || ''} onChange={(event) => setFilters({ ...filters, stock: event.target.value })}>
                <option value="">Filter by stock status</option>
                <option value="in">In stock</option>
                <option value="low">Low stock ({meta.lowStockThreshold} or fewer)</option>
                <option value="out">Out of stock</option>
            </select>
            {lookups.brands.length > 0 && (
                <>
                    <label htmlFor="brand_filter" className="screen-reader-text">Filter by brand</label>
                    <select id="brand_filter" value={filters.brand || ''} onChange={(event) => setFilters({ ...filters, brand: event.target.value })}>
                        <option value="">Filter by brand</option>
                        <option value="none">No brand</option>
                        {lookups.brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.title}</option>)}
                    </select>
                </>
            )}
            <button type="button" className="button" onClick={() => list.setFilters(filters)}>Filter</button>
        </>
    );

    const bulkProducts = bulkEdit ? list.rows.filter((product) => bulkEdit.includes(product.id)) : [];

    return (
        <ListScreen
            list={list}
            title="Products"
            action={can('products.create') ? { label: 'Add New Product', href: '/admin/products/new' } : null}
            views={[
                { key: '', label: 'All', count: counts.all },
                { key: 'publish', label: 'Published', count: counts.publish },
                { key: 'draft', label: 'Drafts', count: counts.draft },
            ]}
            searchLabel="Search products"
            bulkActions={bulkActions}
            filters={filterBar}
            columns={columns}
            emptyMessage={counts.all === 0 ? 'No products yet. Add your first product to start selling.' : 'No products found.'}
            beforeTable={
                bulkEdit && bulkProducts.length > 0 ? (
                    <BulkEdit
                        products={bulkProducts}
                        categories={lookups.categories}
                        brands={lookups.brands}
                        stores={lookups.stores}
                        shipping={lookups.shipping}
                        collections={meta.collections}
                        onRemove={(id) => setBulkEdit(bulkEdit.filter((value) => value !== id))}
                        onCancel={() => setBulkEdit(null)}
                        onDone={(message) => {
                            setBulkEdit(null);
                            list.setSelected([]);
                            notify('success', message);
                            reload();
                        }}
                    />
                ) : null
            }
            tableProps={{
                rowActions,
                rowClassName: (product) => (product.isActive ? '' : 'status-draft'),
                renderRow: (product, span) =>
                    quickEdit === product.id ? (
                        <QuickEdit
                            product={product}
                            span={span}
                            categories={lookups.categories}
                            collections={meta.collections}
                            onCancel={() => setQuickEdit(null)}
                            onSaved={() => {
                                setQuickEdit(null);
                                reload();
                            }}
                            onStale={reload}
                        />
                    ) : null,
            }}
        >
            {query.message === 'deleted' && <Notice type="success"><p>1 product permanently deleted.</p></Notice>}
        </ListScreen>
    );
};

export default Products;
