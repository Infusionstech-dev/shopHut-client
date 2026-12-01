'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { StarFilled, StarOutlined } from '@ant-design/icons';
import { api } from '../lib/api';
import { numberFormat, shortDate } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch } from '../lib/hooks';
import { Notice, NoticeArea, Spinner, Thumb, useNotice } from '../ui/core';
import TermScreen from './TermScreen';

// v2 makes the slug from the name when the item is added and never changes it, so it is shown, not edited.
const SLUG_HELP = 'The “slug” is the URL-friendly version of the name. It is made from the name when the item is added and does not change.';

const visibleViews = (counts) => [
    { key: '', label: 'All', count: counts.all },
    { key: 'visible', label: 'Visible', count: counts.visible },
    { key: 'hidden', label: 'Hidden', count: counts.hidden },
];

const nameCell = (label, href, item, hiddenLabel = 'Hidden') => (
    <strong>
        <Link className="row-title" href={href}>{label}</Link>
        {item.isActive === false && <span className="post-state"> — {hiddenLabel}</span>}
    </strong>
);

export const CATEGORY_CONFIG = {
    endpoint: 'categories',
    lookup: 'categories',
    perm: 'categories',
    listHref: '/admin/products/categories',
    title: 'Product categories',
    singularTitle: 'Category',
    pluralTitle: 'Categories',
    plural: 'categories',
    perPage: 100,
    intro: 'Two levels: a category (e.g. Fashion) and its sub-categories (e.g. Men’s Clothing). Hiding a category also hides its sub-categories and all their products. The first five categories appear in the footer.',
    viewUrl: (item) => `/products?category=${item.slug}`,
    views: visibleViews,
    bulkActions: [
        { value: 'activate', label: 'Show in the shop' },
        { value: 'deactivate', label: 'Hide from the shop' },
    ],
    fields: [
        { name: 'title', label: 'Name', required: true, maxLength: 120, help: 'The name is how it appears on your site.' },
        { name: 'slug', label: 'Slug', type: 'readonly', help: SLUG_HELP },
        { name: 'parentId', label: 'Parent category', type: 'parent', help: 'Leave as None for a top-level category. Only two levels are supported.' },
        { name: 'image', label: 'Thumbnail', type: 'image', setLabel: 'Upload/Add image', help: 'Square, about 300 × 300 px. Shown on the Categories page and in search.' },
        { name: 'sortOrder', label: 'Sort order', type: 'number', default: 0, help: 'Lower numbers come first.' },
        { name: 'isActive', label: 'Visibility', type: 'checkbox', default: true, checkboxLabel: 'Show this category in the shop' },
    ],
    columns: () => [
        { key: 'thumb', label: 'Image', width: 60, render: (item) => <Thumb path={item.image} size={40} /> },
        {
            key: 'name',
            label: 'Name',
            primary: true,
            sortable: 'title',
            render: (item) => nameCell(`${item.parentId ? '— ' : ''}${item.title}`, `/admin/products/categories?edit=${item.id}`, item),
        },
        { key: 'slug', label: 'Slug', sortable: 'slug', render: (item) => item.slug },
        { key: 'sort_order', label: 'Order', sortable: 'sort_order', width: 90, render: (item) => item.sortOrder },
        {
            key: 'count',
            label: 'Count',
            sortable: 'count',
            width: 90,
            render: (item) => <Link href={`/admin/products?category=${item.id}`}>{numberFormat(item.productCount)}</Link>,
        },
    ],
};

export const BRAND_CONFIG = {
    endpoint: 'brands',
    lookup: 'brands',
    perm: 'brands',
    listHref: '/admin/products/brands',
    title: 'Brands',
    singularTitle: 'Brand',
    pluralTitle: 'Brands',
    plural: 'brands',
    intro: 'Featured brands appear in “Featured Brands” on the home page. Click a star to add or remove one.',
    viewUrl: (item) => `/products?brand=${item.id}`,
    views: (counts) => [
        { key: '', label: 'All', count: counts.all },
        { key: 'featured', label: 'Featured', count: counts.featured },
        { key: 'visible', label: 'Visible', count: counts.visible },
        { key: 'hidden', label: 'Hidden', count: counts.hidden },
    ],
    bulkActions: [
        { value: 'feature', label: 'Add to Featured Brands' },
        { value: 'unfeature', label: 'Remove from Featured Brands' },
        { value: 'activate', label: 'Show in the shop' },
        { value: 'deactivate', label: 'Hide from the shop' },
    ],
    fields: [
        { name: 'title', label: 'Name', required: true, maxLength: 120 },
        { name: 'slug', label: 'Slug', type: 'readonly', help: SLUG_HELP },
        { name: 'image', label: 'Logo', type: 'image', setLabel: 'Upload logo', help: 'Square, about 300 × 300 px.' },
        { name: 'isFeatured', label: 'Featured', type: 'checkbox', default: true, checkboxLabel: 'Show in “Featured Brands” on the home page' },
        { name: 'sortOrder', label: 'Sort order', type: 'number', default: 0, help: 'Lower numbers come first.' },
        { name: 'isActive', label: 'Visibility', type: 'checkbox', default: true, checkboxLabel: 'Show this brand in the shop' },
    ],
    columns: ({ patch, canChange }) => [
        { key: 'thumb', label: 'Logo', width: 60, render: (item) => <Thumb path={item.image} size={40} /> },
        { key: 'name', label: 'Name', primary: true, sortable: 'title', render: (item) => nameCell(item.title, `/admin/products/brands?edit=${item.id}`, item) },
        { key: 'slug', label: 'Slug', render: (item) => item.slug },
        {
            key: 'featured',
            label: <StarFilled aria-label="Featured" />,
            title: 'Featured',
            width: 60,
            render: (item) =>
                canChange ? (
                    <button
                        type="button"
                        className={`featured-toggle ${item.isFeatured ? 'is-featured' : ''}`}
                        title={item.isFeatured ? 'Featured — click to remove' : 'Click to feature'}
                        onClick={() => patch(item, { isFeatured: !item.isFeatured })}
                    >
                        {item.isFeatured ? <StarFilled /> : <StarOutlined />}
                        <span className="screen-reader-text">{item.isFeatured ? 'Yes' : 'No'}</span>
                    </button>
                ) : item.isFeatured ? (
                    <StarFilled />
                ) : null,
        },
        { key: 'sort_order', label: 'Order', sortable: 'sort_order', width: 90, render: (item) => item.sortOrder },
        { key: 'count', label: 'Count', sortable: 'count', width: 90, render: (item) => <Link href={`/admin/products?brand=${item.id}`}>{numberFormat(item.productCount)}</Link> },
    ],
};

export const STORE_CONFIG = {
    endpoint: 'stores',
    lookup: 'stores',
    perm: 'stores',
    listHref: '/admin/products/stores',
    title: 'Stores',
    singularTitle: 'Store',
    pluralTitle: 'Stores',
    plural: 'stores',
    labelField: 'name',
    intro: 'The sellers that ship your products. Each store has its own page in the shop; deactivating a store hides its products.',
    viewUrl: (item) => `/shop/details?slug=${item.slug}`,
    views: (counts) => [
        { key: '', label: 'All', count: counts.all },
        { key: 'active', label: 'Active', count: counts.active },
        { key: 'inactive', label: 'Inactive', count: counts.inactive },
    ],
    bulkActions: [
        { value: 'activate', label: 'Activate' },
        { value: 'deactivate', label: 'Deactivate' },
    ],
    fields: [
        { name: 'name', label: 'Name', required: true, maxLength: 150 },
        { name: 'slug', label: 'Slug', type: 'readonly', help: 'Used in the store page address, /shop/details?slug=…. It is made from the name when the store is added and does not change.' },
        { name: 'logo', label: 'Logo', type: 'image', setLabel: 'Upload logo', help: 'Square; shown in a circle on the store page.' },
        { name: 'whatsappNumber', label: 'WhatsApp number', inputType: 'tel', maxLength: 15, placeholder: '8801829003004', help: 'International format with digits only, no +. Powers the “WhatsApp Us” button on product pages.' },
        { name: 'whatsappDefaultMsg', label: 'WhatsApp message', type: 'textarea', maxLength: 255, default: 'Hi, I want to know more about this product', help: 'Pre-filled text when a shopper opens WhatsApp.' },
        { name: 'isActive', label: 'Status', type: 'checkbox', default: true, checkboxLabel: 'Active (show this store and its products)' },
    ],
    editInfo: (item) => (
        <span className="description">
            {numberFormat(item.productCount)} products · {numberFormat(item.followerCount)} followers · added {shortDate(item.createdAt)}
        </span>
    ),
    columns: () => [
        { key: 'thumb', label: 'Logo', width: 60, render: (item) => <Thumb path={item.logo} size={40} round /> },
        {
            key: 'name',
            label: 'Name',
            primary: true,
            sortable: 'name',
            render: (item) => nameCell(item.name, `/admin/products/stores?edit=${item.id}`, item, 'Inactive'),
        },
        { key: 'whatsapp', label: 'WhatsApp', render: (item) => item.whatsappNumber || <span className="na">–</span> },
        { key: 'count', label: 'Products', sortable: 'count', width: 90, render: (item) => <Link href={`/admin/products?store=${item.id}`}>{numberFormat(item.productCount)}</Link> },
        { key: 'followers', label: 'Followers', sortable: 'followers', width: 90, render: (item) => numberFormat(item.followerCount) },
    ],
};

export const Categories = () => <TermScreen config={CATEGORY_CONFIG} />;
export const Brands = () => <TermScreen config={BRAND_CONFIG} />;
export const Stores = () => <TermScreen config={STORE_CONFIG} />;

/** The three home-page rails: rename them; products are added from each product. */
export const Collections = () => {
    useDocumentTitle('Home Collections');
    const { can, refreshMeta } = useAdmin();
    // The rows themselves (api.get resolves to `data`): the three rails, in home page order.
    const { data, error, reload } = useFetch(() => api.get('collections'), []);
    const [titles, setTitles] = useState({});
    const [notice, notify, clearNotice] = useNotice();
    const canChange = can('collections.update');

    const save = async (collection) => {
        try {
            await api.patch(`collections/${collection.id}`, { title: titles[collection.id] });
            notify('success', `Renamed to “${titles[collection.id]}”.`);
            setTitles((state) => ({ ...state, [collection.id]: undefined }));
            refreshMeta();
            reload();
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    return (
        <div className="wrap">
            <h1>Home Collections</h1>
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            {error && <Notice type="error"><p>{error.message}</p></Notice>}
            <p className="wpa-screen-intro">
                The three product rails on the home page. Rename them here; add products to a rail from the product’s “Home page” box, or with
                Quick Edit / Bulk Edit on the products screen.
            </p>
            {!data ? (
                <Spinner />
            ) : (
                <table className="wp-list-table widefat striped fixed">
                    <thead>
                        <tr>
                            <th className="column-primary">Name</th>
                            <th style={{ width: 120 }}>Position</th>
                            <th style={{ width: 120 }}>Products</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((collection, index) => {
                            const value = titles[collection.id] ?? collection.title;
                            return (
                                <tr key={collection.id}>
                                    <td className="column-primary">
                                        {canChange ? (
                                            <form
                                                className="wpa-inline-rename"
                                                onSubmit={(event) => {
                                                    event.preventDefault();
                                                    save(collection);
                                                }}
                                            >
                                                <label className="screen-reader-text" htmlFor={`collection-${collection.id}`}>Name</label>
                                                <input id={`collection-${collection.id}`} type="text" className="regular-text" maxLength={120} value={value} onChange={(event) => setTitles({ ...titles, [collection.id]: event.target.value })} />
                                                <button type="submit" className="button" disabled={!value.trim() || value === collection.title}>Rename</button>
                                            </form>
                                        ) : (
                                            <strong>{collection.title}</strong>
                                        )}
                                    </td>
                                    <td>Rail {index + 1}</td>
                                    <td>
                                        <Link href={`/admin/products?collection=${collection.id}`}>{numberFormat(collection.productCount)}</Link>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </div>
    );
};
