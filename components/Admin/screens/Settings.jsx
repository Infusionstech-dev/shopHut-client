'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import { money, numberFormat } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch, useQueryState } from '../lib/hooks';
import { invalidateLookup } from '../lib/lookups';
import { FieldError, Modal, NavTabs, Notice, NoticeArea, Spinner, useNotice } from '../ui/core';
import { SiteSettingsForm } from './Appearance';

function ShippingRuleForm({ rule, areas, onClose, onSaved }) {
    const isNew = !rule;
    const [title, setTitle] = useState(rule?.title || '');
    const [places, setPlaces] = useState(() =>
        areas.map((area) => {
            const place = rule?.places.find((item) => item.state === area.value);
            return { state: area.value, title: place?.title || area.label, price: place ? place.price : '' };
        })
    );
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const save = async () => {
        setBusy(true);
        setError(null);
        // Charges go as typed: the API takes money as text ("70.00"), which keeps the paisa exact.
        const data = { title, places: places.map((place) => ({ ...place, price: place.price === '' ? null : String(place.price) })) };
        try {
            if (isNew) await api.post('shipping-rules', data);
            else await api.patch(`shipping-rules/${rule.id}`, data);
            invalidateLookup('shipping');
            onSaved(isNew ? `Shipping rule “${title}” added.` : 'Shipping rule saved.');
        } catch (failure) {
            setError(failure);
            setBusy(false);
        }
    };

    return (
        <Modal
            title={isNew ? 'Add shipping rule' : `Edit “${rule.title}”`}
            onClose={onClose}
            footer={
                <>
                    {busy && <span className="spinner is-active" />}
                    <button type="button" className="button button-large" onClick={onClose}>Cancel</button>
                    <button type="button" className="button button-primary button-large" onClick={save} disabled={busy}>Save changes</button>
                </>
            }
        >
            {error && <Notice type="error" inline><p>{error.message}</p></Notice>}
            <table className="form-table" role="presentation">
                <tbody>
                    <tr>
                        <th scope="row"><label htmlFor="rule-title">Rule name</label></th>
                        <td>
                            <input id="rule-title" type="text" className="regular-text" maxLength={120} placeholder="e.g. Heavy items" value={title} onChange={(event) => setTitle(event.target.value)} />
                            <FieldError error={error} field="title" />
                        </td>
                    </tr>
                    {places.map((place, index) => (
                        <tr key={place.state}>
                            <th scope="row">{areas[index].label}</th>
                            <td>
                                <label className="wpa-inline-field">
                                    <span>Charge (৳)</span>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        className="small-text"
                                        value={place.price}
                                        onChange={(event) => setPlaces(places.map((item, i) => (i === index ? { ...item, price: event.target.value } : item)))}
                                    />
                                </label>
                                <FieldError error={error} field={`places.${index}.price`} />
                                <label className="wpa-inline-field">
                                    <span>Shown at checkout as</span>
                                    <input
                                        type="text"
                                        className="regular-text"
                                        maxLength={120}
                                        value={place.title}
                                        onChange={(event) => setPlaces(places.map((item, i) => (i === index ? { ...item, title: event.target.value } : item)))}
                                    />
                                </label>
                                <FieldError error={error} field={`places.${index}.title`} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <FieldError error={error} field="places" />
        </Modal>
    );
}

function ShippingSettings({ notify }) {
    const { can, meta } = useAdmin();
    // api.get resolves to the list itself; v2 pages hold at most 100 rules.
    const { data, error, reload } = useFetch(() => api.get('shipping-rules', { limit: 100 }), []);
    const [editing, setEditing] = useState(null);
    const areas = meta.shippingAreas;

    const remove = async (rule) => {
        if (!window.confirm(`Delete the shipping rule “${rule.title}”? This cannot be undone.`)) return;
        try {
            await api.delete(`shipping-rules/${rule.id}`);
            invalidateLookup('shipping');
            notify('success', 'Shipping rule deleted.');
            reload();
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    return (
        <>
            <h2 className="wc-shipping-zones-heading">
                Shipping rules
                {can('shippingRules.create') && (
                    <button type="button" className="page-title-action" onClick={() => setEditing({ rule: null })}>Add shipping rule</button>
                )}
            </h2>
            <p className="wc-shipping-zone-help-text">
                A rule holds one delivery charge per area. Shoppers pick their area at checkout and pay that charge once per order. Products use
                the default rule (the first one) unless you choose another in the product’s Shipping tab. If an order mixes rules, the rule of the
                first product in the cart decides the charge.
            </p>
            {error && <Notice type="error"><p>{error.message}</p></Notice>}
            {!data ? (
                <Spinner />
            ) : (
                <table className="wc-shipping-zones widefat striped">
                    <thead>
                        <tr>
                            <th className="wc-shipping-zone-name">Rule name</th>
                            {areas.map((area) => <th key={area.value} className="num">{area.label}</th>)}
                            <th className="num">Products</th>
                            <th className="wc-shipping-zone-actions" aria-label="Actions" />
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((rule) => (
                            <tr key={rule.id}>
                                <td className="wc-shipping-zone-name">
                                    <strong>{rule.title}</strong>
                                    {rule.isDefault && <span className="wpa-tag">Default</span>}
                                </td>
                                {areas.map((area) => {
                                    const place = rule.places.find((item) => item.state === area.value);
                                    return (
                                        <td key={area.value} className="num">
                                            {place ? money(place.price) : <span className="na">–</span>}
                                            {place && place.title !== area.label && <span className="description block">“{place.title}”</span>}
                                        </td>
                                    );
                                })}
                                <td className="num">
                                    <Link href="/admin/products">{numberFormat(rule.productCount)}</Link>
                                </td>
                                <td className="wc-shipping-zone-actions">
                                    {can('shippingRules.update') && (
                                        <button type="button" className="button-link" onClick={() => setEditing({ rule })}>Edit</button>
                                    )}
                                    {can('shippingRules.delete') && data.length > 1 && (
                                        <>
                                            {' | '}
                                            <button type="button" className="button-link submitdelete" onClick={() => remove(rule)}>Delete</button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {editing && (
                <ShippingRuleForm
                    rule={editing.rule}
                    areas={areas}
                    onClose={() => setEditing(null)}
                    onSaved={(message) => {
                        setEditing(null);
                        notify('success', message);
                        reload();
                    }}
                />
            )}
        </>
    );
}

const Settings = () => {
    const { can, meta } = useAdmin();
    const [query] = useQueryState();
    const [notice, notify, clearNotice] = useNotice();
    const tabs = [
        { key: 'general', label: 'General', href: '/admin/settings' },
        ...(can('shippingRules.view') ? [{ key: 'shipping', label: 'Shipping', href: '/admin/settings?tab=shipping' }] : []),
        { key: 'integration', label: 'Integration', href: '/admin/settings?tab=integration' },
    ];
    const tab = tabs.find((item) => item.key === query.tab)?.key || 'general';
    useDocumentTitle(`${tabs.find((item) => item.key === tab).label} Settings`);

    return (
        <div className="wrap woocommerce">
            <NavTabs tabs={tabs} current={tab} />
            <h1 className="screen-reader-text">{tabs.find((item) => item.key === tab).label}</h1>
            <NoticeArea notice={notice} onDismiss={clearNotice} />

            {tab === 'general' && (
                <>
                    <h2>Store</h2>
                    <SiteSettingsForm
                        notify={notify}
                        fields={[
                            { name: 'siteName', label: 'Site Title', maxLength: 100, help: 'Your store’s name, used across the admin and in the emails customers get.' },
                            { name: 'copyrightText', label: 'Copyright text', maxLength: 200, className: 'large-text', help: 'Shown at the bottom of every page of the shop.' },
                        ]}
                    />
                    <h2>Store details</h2>
                    <table className="form-table" role="presentation">
                        <tbody>
                            <tr>
                                <th scope="row">Currency</th>
                                <td>Bangladeshi taka ({meta.currency})</td>
                            </tr>
                            <tr>
                                <th scope="row">Time zone</th>
                                <td>
                                    {meta.timezone}
                                    <p className="description">Dates in the admin and the reports use this time zone (the backend’s TIME_ZONE setting).</p>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row">Payments</th>
                                <td>Cash on delivery</td>
                            </tr>
                            <tr>
                                <th scope="row">Low stock threshold</th>
                                <td>{meta.lowStockThreshold} or fewer items</td>
                            </tr>
                        </tbody>
                    </table>
                </>
            )}

            {tab === 'shipping' && <ShippingSettings notify={notify} />}

            {tab === 'integration' && (
                <>
                    <h2>Facebook Pixel</h2>
                    <p>Track visits from your Facebook and Instagram ads. Leave it empty to turn the pixel off.</p>
                    <SiteSettingsForm
                        notify={notify}
                        fields={[{ name: 'facebookPixelId', label: 'Pixel ID', maxLength: 20, placeholder: 'e.g. 123456789012345', help: 'Find it in Meta Events Manager. Digits only.' }]}
                    />
                </>
            )}
        </div>
    );
};

export default Settings;
