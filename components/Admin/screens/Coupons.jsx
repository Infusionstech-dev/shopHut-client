'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '../lib/api';
import { longDate, money, todayISO } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch, useQueryState, useUnsavedChanges } from '../lib/hooks';
import { ListScreen, useListScreen } from '../ui/ListTable';
import { AccessMessage, FieldError, Notice, NoticeArea, PageHeader, Postbox, Spinner, cx, useNotice } from '../ui/core';

const CHECKOUT_NOTE =
    'Shoppers enter coupon codes at checkout; the discount is taken off their order. Active coupons that are not used up are also listed on each customer’s Vouchers page.';

const STATUS_LABELS = { active: 'Active', expired: 'Expired', inactive: 'Inactive' };
const TYPE_LABELS = { fixed_cart: 'Fixed cart discount', percent: 'Percentage discount' };

// "৳100", "10%", plus free delivery. The amount is money text ("10.00"), so it is read as a number.
export const couponAmount = (coupon) => {
    const value = Number(coupon.amount);
    const off = coupon.discountType === 'percent' ? `${value}%` : money(value);
    if (!coupon.freeShipping) return off;
    return value > 0 ? `${off} + free delivery` : 'Free delivery';
};

export const Coupons = () => {
    useDocumentTitle('Coupons');
    const { can } = useAdmin();
    const list = useListScreen({ endpoint: 'coupons', screen: 'coupons' });
    const { counts, notify, reload } = list;
    const canChange = can('coupons.update');
    const canDelete = can('coupons.delete');

    const remove = async (coupon) => {
        if (!window.confirm(`You are about to permanently delete the coupon ${coupon.code}. This cannot be undone.`)) return;
        try {
            await api.delete(`coupons/${coupon.id}`);
            notify('success', `Coupon ${coupon.code} deleted.`);
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const columns = [
        {
            key: 'code',
            label: 'Code',
            primary: true,
            sortable: 'code',
            render: (coupon) => (
                <strong>
                    <Link className="row-title" href={`/admin/coupons/edit?id=${coupon.id}`}>{coupon.code}</Link>
                    {coupon.status !== 'active' && <span className="post-state"> — {STATUS_LABELS[coupon.status]}</span>}
                </strong>
            ),
        },
        { key: 'type', label: 'Coupon type', render: (coupon) => TYPE_LABELS[coupon.discountType] },
        { key: 'amount', label: 'Coupon amount', sortable: 'amount', firstOrder: 'desc', render: (coupon) => couponAmount(coupon) },
        { key: 'description', label: 'Description', render: (coupon) => coupon.title },
        { key: 'min_spend', label: 'Minimum spend', sortable: 'min_spend', render: (coupon) => (Number(coupon.minSpend) > 0 ? money(coupon.minSpend) : <span className="na">–</span>) },
        {
            key: 'usage',
            label: 'Usage / Limit',
            sortable: 'usage',
            firstOrder: 'desc',
            render: (coupon) => (
                <>
                    {coupon.usageCount > 0 ? <Link href={`/admin/orders?s=${coupon.code}`}>{coupon.usageCount}</Link> : 0} / {coupon.usageLimit ?? '∞'}
                </>
            ),
        },
        { key: 'expiry', label: 'Expiry date', sortable: 'expiry', render: (coupon) => longDate(`${coupon.validUntil}T12:00:00`) },
        { key: 'status', label: 'Status', render: (coupon) => <mark className={`coupon-status status-${coupon.status}`}>{STATUS_LABELS[coupon.status]}</mark> },
    ];

    return (
        <ListScreen
            list={list}
            title="Coupons"
            action={can('coupons.create') ? { label: 'Add coupon', href: '/admin/coupons/new' } : null}
            views={[
                { key: '', label: 'All', count: counts.all },
                { key: 'active', label: 'Active', count: counts.active },
                { key: 'expired', label: 'Expired', count: counts.expired },
                { key: 'inactive', label: 'Inactive', count: counts.inactive },
            ]}
            searchLabel="Search coupons"
            bulkActions={[
                ...(canChange ? [{ value: 'activate', label: 'Activate' }, { value: 'deactivate', label: 'Deactivate' }] : []),
                ...(canDelete ? [{ value: 'delete', label: 'Delete permanently', confirm: 'You are about to permanently delete the selected coupons. This cannot be undone.' }] : []),
            ]}
            columns={columns}
            emptyMessage={counts.all === 0 ? 'No coupons yet. Coupons are a great way to offer discounts and rewards to your customers.' : 'No coupons found.'}
            tableProps={{
                rowActions: (coupon) => [
                    canChange && { label: 'Edit', href: `/admin/coupons/edit?id=${coupon.id}`, className: 'edit' },
                    canDelete && { label: 'Delete permanently', onClick: () => remove(coupon), className: 'trash' },
                ],
                rowClassName: (coupon) => (coupon.status === 'active' ? '' : 'status-draft'),
            }}
        >
            <Notice type="info" inline>
                <p>{CHECKOUT_NOTE}</p>
            </Notice>
        </ListScreen>
    );
};

const randomCode = () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint32Array(8);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join('');
};

export const CouponEdit = ({ isNew = false }) => {
    const router = useRouter();
    const [query] = useQueryState();
    const id = isNew ? null : query.id;
    const { can } = useAdmin();
    const { data: coupon, error: loadError } = useFetch(() => (id ? api.get(`coupons/${id}`) : Promise.resolve(null)), [id]);
    // The form uses the API's field names, so it is sent as it is (after the conversions in save).
    const blank = {
        code: '', title: '', discountType: 'fixed_cart', amount: '', freeShipping: false, minSpend: 0,
        usageLimit: '', usageLimitPerCustomer: '', validUntil: '', isActive: true,
    };
    const fromCoupon = (coupon) => ({
        code: coupon.code, title: coupon.title, discountType: coupon.discountType, amount: coupon.amount,
        freeShipping: coupon.freeShipping, minSpend: coupon.minSpend, usageLimit: coupon.usageLimit ?? '',
        usageLimitPerCustomer: coupon.usageLimitPerCustomer ?? '', validUntil: coupon.validUntil, isActive: coupon.isActive,
    });
    const [form, setForm] = useState(isNew ? blank : null);
    const [initial, setInitial] = useState(isNew ? JSON.stringify(blank) : null);
    const [tab, setTab] = useState('general');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [notice, notify, clearNotice] = useNotice();
    useDocumentTitle(isNew ? 'Add coupon' : 'Edit coupon');

    useEffect(() => {
        if (coupon) {
            const next = fromCoupon(coupon);
            setForm(next);
            setInitial(JSON.stringify(next));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [coupon]);
    useUnsavedChanges(Boolean(form && initial !== JSON.stringify(form) && !busy));

    if (!isNew && !id) return <AccessMessage title="Edit coupon" message="No coupon was selected." />;
    if (loadError && !coupon) return <AccessMessage title="Edit coupon" message={loadError.message} />;
    if (!form) return <div className="wrap"><h1>Edit coupon</h1><Spinner label="Loading…" /></div>;

    const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });

    const save = async (event) => {
        event?.preventDefault();
        setBusy(true);
        setError(null);
        const limit = (value) => (value === '' || value === null ? null : Number(value));
        // Amounts go as typed: the API takes money as text, which keeps the paisa exact.
        const data = {
            ...form,
            amount: form.amount === '' ? (form.freeShipping ? '0' : null) : form.amount,
            minSpend: form.minSpend === '' || form.minSpend === null ? '0' : form.minSpend,
            usageLimit: limit(form.usageLimit),
            usageLimitPerCustomer: limit(form.usageLimitPerCustomer),
        };
        try {
            const body = isNew ? await api.post('coupons', data) : await api.patch(`coupons/${id}`, data);
            if (isNew) {
                setInitial(JSON.stringify(form));
                router.replace(`/admin/coupons/edit?id=${body.data.id}&message=created`);
                return;
            }
            const next = fromCoupon(body.data);
            setForm(next);
            setInitial(JSON.stringify(next));
            notify('success', 'Coupon updated.');
        } catch (failure) {
            setError(failure);
            notify('error', failure.message);
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!window.confirm(`You are about to permanently delete the coupon ${form.code}. This cannot be undone.`)) return;
        try {
            await api.delete(`coupons/${id}`);
            setInitial(JSON.stringify(form));
            router.push('/admin/coupons');
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    return (
        <div className="wrap">
            <PageHeader title={isNew ? 'Add coupon' : 'Edit coupon'} action={!isNew && can('coupons.create') ? { label: 'Add coupon', href: '/admin/coupons/new' } : null} />
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            {!notice && query.message === 'created' && <Notice type="success"><p>Coupon created.</p></Notice>}
            <Notice type="info" inline><p>{CHECKOUT_NOTE}</p></Notice>
            <form onSubmit={save}>
                <div id="poststuff">
                    <div id="post-body" className="metabox-holder columns-2">
                        <div id="post-body-content">
                            <div id="titlediv">
                                <div id="titlewrap">
                                    <label className="screen-reader-text" htmlFor="title">Coupon code</label>
                                    <input type="text" id="title" placeholder="Coupon code" autoComplete="off" maxLength={40} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} />
                                </div>
                                <div className="inside">
                                    <button type="button" className="button generate-coupon-code" onClick={() => setForm({ ...form, code: randomCode() })}>Generate coupon code</button>
                                    <span className="description"> Customers type this code. Letters, digits, dashes and underscores.</span>
                                    <FieldError error={error} field="code" />
                                </div>
                            </div>
                            <div id="woocommerce-coupon-description" className="postbox wpa-plain-box">
                                <label htmlFor="woocommerce-coupon-description-field" className="wpa-box-label">Description (shown to customers)</label>
                                <textarea id="woocommerce-coupon-description-field" rows={2} maxLength={120} placeholder="e.g. Eid special: ৳100 off orders over ৳1,000" value={form.title} onChange={set('title')} />
                                <FieldError error={error} field="title" />
                            </div>
                        </div>

                        <div id="postbox-container-1" className="postbox-container">
                            <Postbox id="submitdiv" title="Publish" closable={false}>
                                <div className="submitbox">
                                    <div id="misc-publishing-actions">
                                        <div className="misc-pub-section">
                                            <label htmlFor="coupon-status">Status:</label>{' '}
                                            <select id="coupon-status" value={String(form.isActive)} onChange={(event) => setForm({ ...form, isActive: event.target.value === 'true' })}>
                                                <option value="true">Active</option>
                                                <option value="false">Inactive</option>
                                            </select>
                                        </div>
                                        {coupon && (
                                            <div className="misc-pub-section">
                                                Currently: <strong>{STATUS_LABELS[coupon.status]}</strong>
                                            </div>
                                        )}
                                        {coupon && (
                                            <div className="misc-pub-section">
                                                Used in{' '}
                                                {coupon.usageCount > 0 ? (
                                                    <Link href={`/admin/orders?s=${coupon.code}`}>{coupon.usageCount} order{coupon.usageCount === 1 ? '' : 's'}</Link>
                                                ) : (
                                                    'no orders yet'
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <div id="major-publishing-actions">
                                        <div id="delete-action">
                                            {!isNew && can('coupons.delete') && (
                                                <button type="button" className="button-link submitdelete deletion" onClick={remove}>Delete permanently</button>
                                            )}
                                        </div>
                                        <div id="publishing-action">
                                            {busy && <span className="spinner is-active" />}
                                            <button type="submit" className="button button-primary button-large" disabled={busy}>{isNew ? 'Publish' : 'Update'}</button>
                                        </div>
                                        <div className="clear" />
                                    </div>
                                </div>
                            </Postbox>
                        </div>

                        <div id="postbox-container-2" className="postbox-container">
                            <Postbox id="woocommerce-coupon-data" title="Coupon data" closable={false}>
                                <div className="panel-wrap coupon_data">
                                    <ul className="coupon_data_tabs wc-tabs" role="tablist">
                                        {[
                                            ['general', 'General'],
                                            ['usage_restriction', 'Usage restriction'],
                                            ['usage_limit', 'Usage limits'],
                                        ].map(([key, label]) => (
                                            <li key={key} className={cx(tab === key && 'active')}>
                                                <button type="button" role="tab" onClick={() => setTab(key)} aria-selected={tab === key}>{label}</button>
                                            </li>
                                        ))}
                                    </ul>
                                    {tab === 'general' && (
                                        <div className="panel woocommerce_options_panel">
                                            <p className="form-field">
                                                <label htmlFor="discount_type">Discount type</label>
                                                <select id="discount_type" value={form.discountType} onChange={set('discountType')}>
                                                    <option value="fixed_cart">Fixed cart discount</option>
                                                    <option value="percent">Percentage discount</option>
                                                </select>
                                            </p>
                                            <p className="form-field">
                                                <label htmlFor="coupon_amount">Coupon amount {form.discountType === 'percent' ? '(%)' : '(৳)'}</label>
                                                <input type="number" id="coupon_amount" className="short" min="0" max={form.discountType === 'percent' ? 100 : undefined} step="0.01" value={form.amount} onChange={set('amount')} />
                                                <span className="description">
                                                    {form.discountType === 'percent'
                                                        ? 'Percentage taken off the products in the order.'
                                                        : 'Taka taken off the products in the order (never more than they cost).'}
                                                </span>
                                                <FieldError error={error} field="amount" />
                                            </p>
                                            <p className="form-field form-field-checkbox">
                                                <label htmlFor="free_shipping">Allow free shipping</label>
                                                <input type="checkbox" id="free_shipping" checked={form.freeShipping} onChange={(event) => setForm({ ...form, freeShipping: event.target.checked })} />
                                                <span className="description">The order’s delivery charge is waived. Use an amount of 0 for a free-delivery-only coupon.</span>
                                            </p>
                                            <p className="form-field">
                                                <label htmlFor="expiry_date">Coupon expiry date</label>
                                                <input type="date" id="expiry_date" className="short" min={isNew ? todayISO() : undefined} value={form.validUntil} onChange={set('validUntil')} />
                                                <span className="description">The last day the coupon can be used.</span>
                                                <FieldError error={error} field="validUntil" />
                                            </p>
                                        </div>
                                    )}
                                    {tab === 'usage_limit' && (
                                        <div className="panel woocommerce_options_panel">
                                            <p className="form-field">
                                                <label htmlFor="usage_limit">Usage limit per coupon</label>
                                                <input type="number" id="usage_limit" className="short" min="1" step="1" placeholder="Unlimited usage" value={form.usageLimit} onChange={set('usageLimit')} />
                                                <span className="description">How many orders can use this coupon in all. Cancelled orders give their use back.</span>
                                                <FieldError error={error} field="usageLimit" />
                                            </p>
                                            <p className="form-field">
                                                <label htmlFor="usage_limit_per_customer">Usage limit per customer</label>
                                                <input type="number" id="usage_limit_per_customer" className="short" min="1" step="1" placeholder="Unlimited usage" value={form.usageLimitPerCustomer} onChange={set('usageLimitPerCustomer')} />
                                                <span className="description">How many orders one customer (phone number) can use it for. Use 1 for one-time offers.</span>
                                                <FieldError error={error} field="usageLimitPerCustomer" />
                                            </p>
                                        </div>
                                    )}
                                    {tab === 'usage_restriction' && (
                                        <div className="panel woocommerce_options_panel">
                                            <p className="form-field">
                                                <label htmlFor="minimum_amount">Minimum spend (৳)</label>
                                                <input type="number" id="minimum_amount" className="short" min="0" step="0.01" placeholder="No minimum" value={form.minSpend} onChange={set('minSpend')} />
                                                <span className="description">The smallest order total the coupon is meant for.</span>
                                                <FieldError error={error} field="minSpend" />
                                            </p>
                                        </div>
                                    )}
                                    <div className="clear" />
                                </div>
                            </Postbox>
                        </div>
                    </div>
                    <br className="clear" />
                </div>
            </form>
        </div>
    );
};
