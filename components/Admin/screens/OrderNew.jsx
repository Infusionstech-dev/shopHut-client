'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CloseOutlined } from '@ant-design/icons';
import { api } from '../lib/api';
import { money } from '../lib/format';
import { useAdmin, useDocumentTitle, useUnsavedChanges } from '../lib/hooks';
import SearchPicker from '../ui/SearchPicker';
import { FieldError, Notice, NoticeArea, PageHeader, Postbox, Thumb, useNotice } from '../ui/core';
import { StockMark } from './Products';

const PHONE = /^01[3-9]\d{8}$/;

/**
 * WooCommerce's "Add new order": an order taken by phone, WhatsApp or in person. The totals
 * come from admin/orders/quote, which follows the same rules as creating the order (prices,
 * the delivery area's charge, the coupon), so what you see is what is charged.
 */
const OrderNew = () => {
    useDocumentTitle('Add new order');
    const router = useRouter();
    const { can, meta } = useAdmin();
    // The form keeps the API's own field names, so a 400 on a field finds its input.
    const [form, setForm] = useState({
        customerName: '',
        phone: '',
        address1: '',
        shippingState: meta.shippingAreas?.[0]?.value || 'M',
        shippingCharge: '',
        status: 1,
        paymentDone: false,
        note: '',
    });
    const [customer, setCustomer] = useState(null);
    // Lines: { key, product, quantity, options: {"Size": "L"} }.
    const [items, setItems] = useState([]);
    const lineKey = useRef(0);
    const [couponInput, setCouponInput] = useState('');
    const [coupon, setCoupon] = useState('');
    const [quote, setQuote] = useState(null);
    const [quoting, setQuoting] = useState(false);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [notice, notify, clearNotice] = useNotice();

    const set = (field) => (event) =>
        setForm({ ...form, [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value });
    useUnsavedChanges(Boolean(items.length || form.customerName || form.phone) && !busy);

    // Product and account ids are 24-character hex strings: sent as they came, never as numbers.
    const payload = (full) => ({
        items: items.map((item) => ({ product: item.product.id, quantity: Number(item.quantity) || 1, options: item.options })),
        shippingState: form.shippingState,
        shippingCharge: form.shippingCharge === '' ? null : Number(form.shippingCharge),
        couponCode: coupon,
        phone: form.phone.trim(),
        ...(full
            ? {
                  customerName: form.customerName.trim(),
                  address1: form.address1.trim(),
                  status: Number(form.status),
                  paymentDone: form.paymentDone,
                  note: form.note,
                  customer: customer?.id ?? null,
              }
            : {}),
    });

    // Live totals, as the server will charge them.
    const quoteKey = JSON.stringify(payload(false));
    useEffect(() => {
        if (!items.length) {
            setQuote(null);
            return undefined;
        }
        let current = true;
        setQuoting(true);
        const timer = setTimeout(() => {
            api.post('orders/quote', JSON.parse(quoteKey))
                .then((body) => current && setQuote(body.data))
                .catch((failure) => current && notify('error', failure.message))
                .finally(() => current && setQuoting(false));
        }, 300);
        return () => {
            current = false;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quoteKey]);

    // A product with options (size, colour...) gets a new line each time, so each choice is its own line.
    const addProduct = (product) =>
        setItems((list) =>
            !product.options?.length && list.some((item) => item.product.id === product.id)
                ? list.map((item) => (item.product.id === product.id ? { ...item, quantity: Number(item.quantity) + 1 } : item))
                : [...list, { key: (lineKey.current += 1), product, quantity: 1, options: {} }]
        );
    const updateItem = (key, change) => setItems((list) => list.map((item) => (item.key === key ? { ...item, ...change } : item)));

    const problem = () => {
        if (!items.length) return 'Add at least one product.';
        for (const item of items) {
            const missing = (item.product.options || []).find((option) => !item.options[option.title]);
            if (missing) return `Choose the ${missing.title.toLowerCase()} of “${item.product.title}”.`;
        }
        if (!form.customerName.trim()) return 'Enter the customer’s name.';
        if (!PHONE.test(form.phone.trim())) return 'Enter a valid phone number, e.g. 01712345678.';
        if (!form.address1.trim()) return 'Enter the delivery address.';
        if (coupon && quote?.couponError) return `The coupon cannot be used: ${quote.couponError}`;
        return null;
    };

    const create = async () => {
        const reason = problem();
        if (reason) {
            notify('error', reason);
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const body = await api.post('orders', payload(true));
            router.push(`/admin/orders/edit?id=${body.data.id}&message=created`);
        } catch (failure) {
            setError(failure);
            notify('error', failure.message);
            setBusy(false);
        }
    };

    // Before the first quote answers. Prices are money text ("490.00"), so read as numbers.
    const clientSubtotal = items.reduce((sum, item) => sum + Number(item.product.offered) * (Number(item.quantity) || 0), 0);

    return (
        <div className="wrap">
            <PageHeader title="Add new order" />
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            <p className="wpa-screen-intro">
                For orders taken by phone, WhatsApp or in person. Prices and stock work as on the website: the products’ current prices are
                charged and their stock is reduced when you create the order.
            </p>

            <div id="poststuff">
                <div id="post-body" className="metabox-holder columns-2">
                    <div id="postbox-container-2" className="postbox-container">
                        <div id="woocommerce-order-data" className="postbox">
                            <div className="inside">
                                <div id="order_data" className="panel woocommerce-order-data">
                                    <h2 className="woocommerce-order-data__heading">Order details</h2>
                                    <p className="woocommerce-order-data__meta">Payment via Cash on delivery.</p>
                                    <div className="order_data_column_container">
                                        <div className="order_data_column">
                                            <h3>General</h3>
                                            <p className="form-field">
                                                <label htmlFor="order_status">Status</label>
                                                <select id="order_status" value={form.status} onChange={set('status')}>
                                                    {meta.orderStatuses.map((status) => (
                                                        <option key={status.value} value={status.value}>{status.label}</option>
                                                    ))}
                                                </select>
                                            </p>
                                            <p className="form-field form-field-checkbox">
                                                <label htmlFor="order_paid">
                                                    <input id="order_paid" type="checkbox" checked={form.paymentDone} onChange={set('paymentDone')} /> Paid (cash received)
                                                </label>
                                            </p>
                                            <div className="form-field">
                                                <label htmlFor="customer_user">Customer account</label>
                                                {customer ? (
                                                    <span className="readonly-value wpa-linked-account">
                                                        {customer.name ? `${customer.name} · ` : ''}{customer.email}{' '}
                                                        <button type="button" className="button-link" onClick={() => setCustomer(null)}>Remove</button>
                                                    </span>
                                                ) : can('users.view') ? (
                                                    <SearchPicker
                                                        id="customer_user"
                                                        placeholder="Guest (search accounts by email or name)"
                                                        minLength={2}
                                                        search={(term) => api.get('users', { search: term, role: 'customer', limit: 8 })}
                                                        renderItem={(user) => (
                                                            <span className="picker-user">
                                                                <strong>{user.email}</strong>
                                                                {user.name && <span className="description"> {user.name}</span>}
                                                            </span>
                                                        )}
                                                        onPick={(user) => {
                                                            setCustomer(user);
                                                            if (!form.customerName.trim() && user.name) setForm({ ...form, customerName: user.name });
                                                        }}
                                                    />
                                                ) : (
                                                    <span className="readonly-value">Guest</span>
                                                )}
                                                <span className="description">Optional: the order then shows in that customer’s My Orders.</span>
                                            </div>
                                        </div>
                                        <div className="order_data_column">
                                            <h3>Billing</h3>
                                            <p className="form-field">
                                                <label htmlFor="billing_name">Name</label>
                                                <input id="billing_name" type="text" maxLength={120} value={form.customerName} onChange={set('customerName')} />
                                                <FieldError error={error} field="customerName" />
                                            </p>
                                            <p className="form-field">
                                                <label htmlFor="billing_phone">Phone</label>
                                                <input id="billing_phone" type="tel" placeholder="01712345678" value={form.phone} onChange={set('phone')} />
                                                <FieldError error={error} field="phone" />
                                            </p>
                                            <p className="form-field">
                                                <label htmlFor="billing_address">Address</label>
                                                <textarea id="billing_address" rows={3} maxLength={500} value={form.address1} onChange={set('address1')} />
                                                <FieldError error={error} field="address1" />
                                            </p>
                                        </div>
                                        <div className="order_data_column">
                                            <h3>Shipping</h3>
                                            <p className="form-field">
                                                <label htmlFor="shipping_state">Delivery area</label>
                                                <select id="shipping_state" value={form.shippingState} onChange={set('shippingState')}>
                                                    {meta.shippingAreas.map((area) => (
                                                        <option key={area.value} value={area.value}>{area.label}</option>
                                                    ))}
                                                </select>
                                            </p>
                                            <p className="form-field">
                                                <label htmlFor="shipping_charge">Delivery charge (৳)</label>
                                                <input
                                                    id="shipping_charge"
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    placeholder={quote?.areaCharge != null ? `${Number(quote.areaCharge)} (the area’s charge)` : 'The area’s charge'}
                                                    value={form.shippingCharge}
                                                    onChange={set('shippingCharge')}
                                                />
                                                <span className="description">Leave empty to charge the area’s rate from the first product’s shipping rule.</span>
                                                <FieldError error={error} field="shippingCharge" />
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <Postbox id="woocommerce-order-items" title="Items" closable={false}>
                            <div className="woocommerce_order_items_wrapper">
                                <table className="woocommerce_order_items">
                                    <thead>
                                        <tr>
                                            <th className="item" colSpan={2}>Item</th>
                                            <th className="item_cost num">Cost</th>
                                            <th className="quantity num">Qty</th>
                                            <th className="line_cost num">Total</th>
                                            <th className="wc-order-edit-line-item" aria-label="Remove" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {items.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="wpa-empty">No products yet. Search for one below.</td>
                                            </tr>
                                        )}
                                        {items.map((item) => (
                                            <tr key={item.key}>
                                                <td className="thumb"><Thumb path={item.product.image} size={40} /></td>
                                                <td className="name">
                                                    <span className="wc-order-item-name">{item.product.title}</span>
                                                    {item.product.options?.length > 0 && (
                                                        <div className="wc-order-item-options">
                                                            {item.product.options.map((option) => (
                                                                <select
                                                                    key={option.title}
                                                                    aria-label={`${option.title} of ${item.product.title}`}
                                                                    value={item.options[option.title] || ''}
                                                                    onChange={(event) => updateItem(item.key, { options: { ...item.options, [option.title]: event.target.value } })}
                                                                >
                                                                    <option value="">Choose {option.title.toLowerCase()}…</option>
                                                                    {option.values.map((value) => <option key={value} value={value}>{value}</option>)}
                                                                </select>
                                                            ))}
                                                        </div>
                                                    )}
                                                    <div className="wc-order-item-meta">
                                                        {item.product.sku && <span>SKU: {item.product.sku} · </span>}
                                                        <StockMark product={item.product} />
                                                        {!item.product.isActive && <span> · Draft (hidden from the shop)</span>}
                                                        {Number(item.quantity) > item.product.stock && (
                                                            <span className="wpa-field-error">Only {item.product.stock} in stock</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="item_cost num">{money(item.product.offered)}</td>
                                                <td className="quantity num">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="1000"
                                                        step="1"
                                                        className="small-text"
                                                        aria-label={`Quantity of ${item.product.title}`}
                                                        value={item.quantity}
                                                        onChange={(event) => updateItem(item.key, { quantity: event.target.value })}
                                                    />
                                                </td>
                                                <td className="line_cost num">{money(Number(item.product.offered) * (Number(item.quantity) || 0))}</td>
                                                <td className="wc-order-edit-line-item">
                                                    <button
                                                        type="button"
                                                        className="delete-order-item"
                                                        aria-label={`Remove ${item.product.title}`}
                                                        onClick={() => setItems(items.filter((other) => other.key !== item.key))}
                                                    >
                                                        <CloseOutlined />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="wc-order-data-row wc-order-add-item">
                                <label htmlFor="add_item" className="screen-reader-text">Add item</label>
                                <SearchPicker
                                    id="add_item"
                                    placeholder="Search for a product by name or SKU…"
                                    search={(term) => api.get('products', { search: term, limit: 8 })}
                                    renderItem={(product) => (
                                        <span className="picker-product">
                                            <Thumb path={product.image} size={28} />
                                            <span className="picker-product-name">
                                                {product.title}
                                                {!product.isActive && <span className="description"> — Draft</span>}
                                            </span>
                                            <span className="picker-product-meta">
                                                {money(product.offered)} · <StockMark product={product} />
                                            </span>
                                        </span>
                                    )}
                                    onPick={addProduct}
                                />
                            </div>
                            <div className="wc-order-data-row wc-order-totals-items">
                                <div className="wc-used-coupons wc-apply-coupon">
                                    {coupon ? (
                                        <ul className="wc_coupon_list">
                                            <li><strong>Coupon(s)</strong></li>
                                            <li className="code">
                                                <span className="coupon-code-chip">{coupon}</span>{' '}
                                                <button type="button" className="button-link" onClick={() => setCoupon('')}>Remove</button>
                                            </li>
                                        </ul>
                                    ) : (
                                        <form
                                            className="wpa-flex"
                                            onSubmit={(event) => {
                                                event.preventDefault();
                                                setCoupon(couponInput.trim().toUpperCase());
                                                setCouponInput('');
                                            }}
                                        >
                                            <label htmlFor="apply_coupon" className="screen-reader-text">Coupon code</label>
                                            <input id="apply_coupon" type="text" placeholder="Coupon code" value={couponInput} onChange={(event) => setCouponInput(event.target.value)} />
                                            <button type="submit" className="button" disabled={!couponInput.trim()}>Apply coupon</button>
                                        </form>
                                    )}
                                    {coupon && quote?.couponError && <p className="wpa-field-error">{quote.couponError}</p>}
                                </div>
                                <table className="wc-order-totals">
                                    <tbody>
                                        <tr>
                                            <td className="label">Items Subtotal:</td>
                                            <td className="total">{money(quote ? quote.subtotal : clientSubtotal)}</td>
                                        </tr>
                                        <tr>
                                            <td className="label">Delivery{quote?.shippingTitle ? ` (${quote.shippingTitle})` : ''}:</td>
                                            <td className="total">{quote ? money(quote.shippingCharge) : '—'}</td>
                                        </tr>
                                        {Number(quote?.discount) > 0 && (
                                            <tr>
                                                <td className="label">Coupon(s):</td>
                                                <td className="total">−{money(quote.discount)}</td>
                                            </tr>
                                        )}
                                        <tr>
                                            <td className="label">Order Total:</td>
                                            <td className="total">
                                                <strong>{quote ? money(quote.total) : '—'}</strong>
                                                {quoting && <span className="spinner is-active" />}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                                <div className="clear" />
                            </div>
                            {quote?.stockProblems?.length > 0 && (
                                <Notice type="warning" inline>
                                    <p>Not enough stock for: {quote.stockProblems.join(', ')}. Lower the quantity, or update the stock first.</p>
                                </Notice>
                            )}
                        </Postbox>
                    </div>

                    <div id="postbox-container-1" className="postbox-container">
                        <Postbox id="woocommerce-order-actions" title="Order actions" closable={false}>
                            <div className="submitbox" id="order-actions">
                                <div className="misc-pub-section">
                                    <label htmlFor="order_note">Note (optional)</label>
                                    <textarea id="order_note" rows={3} maxLength={2000} placeholder="e.g. Ordered by phone; deliver after 5pm" value={form.note} onChange={set('note')} />
                                    <span className="description">Saved as a private order note.</span>
                                </div>
                                <div id="major-publishing-actions">
                                    <div id="delete-action">
                                        <Link href="/admin/orders" className="submitdelete deletion">Cancel</Link>
                                    </div>
                                    <div id="publishing-action">
                                        {busy && <span className="spinner is-active" />}
                                        <button type="button" className="button button-primary" onClick={create} disabled={busy || !items.length}>
                                            Create
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </Postbox>
                    </div>
                </div>
                <br className="clear" />
            </div>
        </div>
    );
};

export default OrderNew;
