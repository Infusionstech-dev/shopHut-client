'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EditOutlined } from '@ant-design/icons';
import { api } from '../lib/api';
import { dateTime, money, plural } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch, useQueryState, useUnsavedChanges } from '../lib/hooks';
import { AccessMessage, FieldError, Notice, NoticeArea, OrderStatus, PageHeader, Postbox, Spinner, Thumb, useNotice } from '../ui/core';

function OrderNotes({ order, canChange, onChanged, notify }) {
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);

    const add = async () => {
        if (!text.trim()) return;
        setBusy(true);
        try {
            await api.post(`orders/${order.id}/notes`, { note: text });
            setText('');
            onChanged();
        } catch (error) {
            notify('error', error.message);
        } finally {
            setBusy(false);
        }
    };

    const remove = async (note) => {
        if (!window.confirm('Are you sure you wish to delete this note? This action cannot be undone.')) return;
        try {
            await api.delete(`orders/${order.id}/notes/${note.id}`);
            onChanged();
        } catch (error) {
            notify('error', error.message);
        }
    };

    // The order's own beginning closes the timeline, as WooCommerce's first note does.
    // Orders made with Add order already start with a note saying so.
    const notes = order.createdInAdmin
        ? order.notes
        : [
              ...order.notes,
              { id: 'placed', note: `Order placed on the storefront (${order.paymentMethod.toLowerCase()}).`, isSystem: true, createdAt: order.createdAt },
          ];

    return (
        <>
            <ul className="order_notes">
                {notes.map((note) => (
                    <li key={note.id} className={note.isSystem ? 'note system-note' : 'note'}>
                        <div className="note_content">
                            <p>{note.note}</p>
                        </div>
                        <p className="meta">
                            <abbr className="exact-date" title={note.createdAt}>{dateTime(note.createdAt)}</abbr>
                            {note.author && <> by {note.author}</>}
                            {canChange && note.id !== 'placed' && (
                                <>
                                    {' '}
                                    <button type="button" className="button-link delete_note" onClick={() => remove(note)}>Delete note</button>
                                </>
                            )}
                        </p>
                    </li>
                ))}
            </ul>
            {canChange && (
                <div className="add_note">
                    <p>
                        <label htmlFor="add_order_note">Add note</label>
                        <textarea id="add_order_note" rows={4} value={text} maxLength={2000} onChange={(event) => setText(event.target.value)} />
                    </p>
                    <p className="add_note_actions">
                        <span className="description">Private: only staff see notes.</span>
                        <button type="button" className="button" onClick={add} disabled={busy || !text.trim()}>Add</button>
                    </p>
                </div>
            )}
        </>
    );
}

const OrderEdit = () => {
    const router = useRouter();
    const [query] = useQueryState();
    const id = query.id;
    const { can } = useAdmin();
    const canChange = can('orders.update');
    const { data: order, error, reload, setData } = useFetch(() => api.get(`orders/${id}`), [id]);
    const [notice, notify, clearNotice] = useNotice();
    const [form, setForm] = useState(null);
    const [editBilling, setEditBilling] = useState(false);
    const [orderAction, setOrderAction] = useState('');
    const [reason, setReason] = useState('');
    const [saveError, setSaveError] = useState(null);
    const [busy, setBusy] = useState(false);

    useDocumentTitle(order ? `Edit Order #${order.orderNumber}` : 'Edit Order');

    useEffect(() => {
        if (order) {
            setForm({ status: order.status, paymentDone: order.paymentDone, customerName: order.customerName, phone: order.phone, address1: order.address1 });
        }
    }, [order]);

    const changes = form && order ? Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== order[key])) : {};
    const dirty = Object.keys(changes).length > 0 || Boolean(orderAction);
    useUnsavedChanges(dirty);

    if (!id) return <AccessMessage title="Edit Order" message="No order was selected." />;
    if (error && !order) return <AccessMessage title="Edit Order" message={error.message} />;
    if (!order || !form) return <div className="wrap"><h1>Edit Order</h1><Spinner label="Loading order…" /></div>;

    const set = (field) => (event) => {
        const { type, checked, value } = event.target;
        setForm({ ...form, [field]: type === 'checkbox' ? checked : field === 'status' ? Number(value) : value });
    };

    const save = async () => {
        setBusy(true);
        setSaveError(null);
        try {
            let updated = order;
            if (Object.keys(changes).length) {
                updated = (await api.patch(`orders/${order.id}`, changes)).data;
            }
            if (orderAction === 'cancel') {
                updated = (await api.post(`orders/${order.id}/cancel`, { reason })).data;
            }
            setData(updated);
            setOrderAction('');
            setReason('');
            setEditBilling(false);
            notify('success', orderAction === 'cancel' ? 'Order cancelled. Its items were put back in stock.' : 'Order updated.');
        } catch (failure) {
            setSaveError(failure);
            notify('error', failure.message);
            // A 409: the order was cancelled or changed by someone else since this page loaded.
            // Load it again so the form shows what is saved now, as the message asks.
            if (failure.status === 409) reload();
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!window.confirm(`You are about to permanently delete order #${order.orderNumber}. This cannot be undone.${order.cancelled ? '' : ' Its items will NOT be put back in stock: cancel it first to restock.'}`)) return;
        try {
            await api.delete(`orders/${order.id}`);
            router.push('/admin/orders');
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    const locked = order.cancelled || !canChange;
    const history = order.customerHistory;

    return (
        <div className="wrap">
            <PageHeader title="Edit Order" action={can('orders.create') ? { label: 'Add order', href: '/admin/orders/new' } : null} />
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            {!notice && query.message === 'created' && (
                <Notice type="success">
                    <p>Order created. The products’ stock has been reduced.</p>
                </Notice>
            )}
            {order.cancelled && (
                <Notice type="warning">
                    <p>
                        <strong>This order was cancelled</strong> on {dateTime(order.cancelledAt)}
                        {order.cancellationTitle ? ` (${order.cancellationTitle})` : ''}. Its items were put back in stock.
                        {order.cancellationMessage && <><br />Reason: “{order.cancellationMessage}”</>}
                    </p>
                </Notice>
            )}

            <div id="poststuff">
                <div id="post-body" className="metabox-holder columns-2">
                    <div id="postbox-container-2" className="postbox-container">
                        <div id="woocommerce-order-data" className="postbox">
                            <div className="inside">
                                <div className="panel-wrap woocommerce">
                                    <div id="order_data" className="panel woocommerce-order-data">
                                        <h2 className="woocommerce-order-data__heading">Order #{order.orderNumber} details</h2>
                                        <p className="woocommerce-order-data__meta order_number">
                                            Payment via {order.paymentMethod}. {order.paymentDone ? 'Paid.' : 'Not paid yet.'} Placed {dateTime(order.createdAt)}.
                                        </p>
                                        <div className="order_data_column_container">
                                            <div className="order_data_column">
                                                <h3>General</h3>
                                                <p className="form-field">
                                                    <label>Date created</label>
                                                    <span className="readonly-value">{dateTime(order.createdAt)}</span>
                                                </p>
                                                <p className="form-field">
                                                    <label htmlFor="order_status">Status</label>
                                                    {order.cancelled ? (
                                                        <span className="readonly-value"><OrderStatus status="cancelled" /></span>
                                                    ) : (
                                                        <select id="order_status" value={form.status} onChange={set('status')} disabled={locked}>
                                                            <option value={1}>Pending</option>
                                                            <option value={2}>Confirmed</option>
                                                            <option value={3}>Picked up</option>
                                                            <option value={4}>On the way</option>
                                                            <option value={5}>Delivered</option>
                                                        </select>
                                                    )}
                                                </p>
                                                <p className="form-field form-field-checkbox">
                                                    <label htmlFor="order_paid">
                                                        <input id="order_paid" type="checkbox" checked={form.paymentDone} onChange={set('paymentDone')} disabled={locked} /> Paid (cash received)
                                                    </label>
                                                </p>
                                                <p className="form-field">
                                                    <label>Customer</label>
                                                    <span className="readonly-value">
                                                        {order.customer ? (
                                                            <Link href={`/admin/users/edit?id=${order.customer.id}`}>{order.customer.name || order.customer.email}</Link>
                                                        ) : (
                                                            'Guest'
                                                        )}
                                                        {history.orders + history.cancelledOrders > 1 && (
                                                            <> · <Link href={`/admin/orders?phone=${encodeURIComponent(order.phone)}`}>View other orders →</Link></>
                                                        )}
                                                    </span>
                                                </p>
                                            </div>
                                            <div className="order_data_column">
                                                <h3>
                                                    Billing
                                                    {!locked && (
                                                        <button type="button" className="edit_address" onClick={() => setEditBilling((value) => !value)} aria-label="Edit billing details">
                                                            <EditOutlined />
                                                        </button>
                                                    )}
                                                </h3>
                                                {editBilling ? (
                                                    <div className="edit_address_fields">
                                                        <p className="form-field">
                                                            <label htmlFor="billing_name">Name</label>
                                                            <input id="billing_name" type="text" value={form.customerName} maxLength={120} onChange={set('customerName')} />
                                                            <FieldError error={saveError} field="customerName" />
                                                        </p>
                                                        <p className="form-field">
                                                            <label htmlFor="billing_phone">Phone</label>
                                                            <input id="billing_phone" type="tel" value={form.phone} onChange={set('phone')} />
                                                            <FieldError error={saveError} field="phone" />
                                                        </p>
                                                        <p className="form-field">
                                                            <label htmlFor="billing_address">Address</label>
                                                            <textarea id="billing_address" rows={3} value={form.address1} maxLength={500} onChange={set('address1')} />
                                                            <FieldError error={saveError} field="address1" />
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="address">
                                                        <p>
                                                            {form.customerName}
                                                            <br />
                                                            {form.address1}
                                                        </p>
                                                        <p>
                                                            <strong>Phone:</strong> <a href={`tel:${form.phone}`}>{form.phone}</a>
                                                        </p>
                                                        {order.customer && (
                                                            <p>
                                                                <strong>Email:</strong> <a href={`mailto:${order.customer.email}`}>{order.customer.email}</a>
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="order_data_column">
                                                <h3>Shipping</h3>
                                                <div className="address">
                                                    <p>{order.shippingTitle}</p>
                                                    <p><strong>Delivery charge:</strong> {money(order.shippingCharge)}</p>
                                                    <p className="description">The delivery area is part of the order’s price and cannot be changed after checkout.</p>
                                                </div>
                                            </div>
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
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {order.items.map((item) => (
                                            <tr key={item.id}>
                                                <td className="thumb"><Thumb path={item.productImage} size={40} /></td>
                                                <td className="name">
                                                    {item.product ? (
                                                        <Link href={`/admin/products/edit?id=${item.product}`} className="wc-order-item-name">{item.productTitle}</Link>
                                                    ) : (
                                                        <span className="wc-order-item-name">{item.productTitle}</span>
                                                    )}
                                                    {item.options && <div className="wc-order-item-options">{item.options}</div>}
                                                    <div className="wc-order-item-meta">
                                                        {item.product ? (
                                                            <>
                                                                {item.sku && <span>SKU: {item.sku} · </span>}
                                                                <span>In stock now: {item.stock}</span>
                                                            </>
                                                        ) : (
                                                            <span>This product has since been deleted.</span>
                                                        )}
                                                        {/* Money is text ("690.00"): compare it as numbers, not strings. */}
                                                        {Number(item.regularPrice) > Number(item.unitPrice) && <span> · Regular price {money(item.regularPrice)}</span>}
                                                    </div>
                                                </td>
                                                <td className="item_cost num">{money(item.unitPrice)}</td>
                                                <td className="quantity num">× {item.quantity}</td>
                                                <td className="line_cost num">{money(item.lineTotal)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="wc-order-data-row wc-order-totals-items">
                                {order.couponCode && (
                                    <div className="wc-used-coupons">
                                        <ul className="wc_coupon_list">
                                            <li><strong>Coupon(s)</strong></li>
                                            <li className="code">
                                                <Link href={`/admin/coupons?s=${order.couponCode}`} title="Find this coupon">{order.couponCode}</Link>
                                            </li>
                                        </ul>
                                    </div>
                                )}
                                <table className="wc-order-totals">
                                    <tbody>
                                        <tr>
                                            <td className="label">Items Subtotal:</td>
                                            <td className="total">{money(order.subtotal)}</td>
                                        </tr>
                                        <tr>
                                            <td className="label">Delivery:</td>
                                            <td className="total">{money(order.shippingCharge)}</td>
                                        </tr>
                                        {Number(order.discount) > 0 && (
                                            <tr>
                                                <td className="label">Coupon(s):</td>
                                                <td className="total">−{money(order.discount)}</td>
                                            </tr>
                                        )}
                                        <tr>
                                            <td className="label">Order Total:</td>
                                            <td className="total"><strong>{money(order.total)}</strong></td>
                                        </tr>
                                    </tbody>
                                </table>
                                <div className="clear" />
                                <table className="wc-order-totals paid">
                                    <tbody>
                                        <tr>
                                            <td className={`label ${order.paymentDone ? 'label-highlight' : ''}`}>{order.paymentDone ? 'Paid:' : 'To collect on delivery:'}</td>
                                            <td className="total">{money(order.total)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                <div className="clear" />
                            </div>
                        </Postbox>
                    </div>

                    <div id="postbox-container-1" className="postbox-container">
                        <Postbox id="woocommerce-order-actions" title="Order actions" closable={false}>
                            <div className="submitbox" id="order-actions">
                                {!locked && (
                                    <div className="misc-pub-section">
                                        <label htmlFor="wc_order_action" className="screen-reader-text">Order action</label>
                                        <select id="wc_order_action" value={orderAction} onChange={(event) => setOrderAction(event.target.value)}>
                                            <option value="">Choose an action…</option>
                                            <option value="cancel">Cancel order and put items back in stock</option>
                                        </select>
                                        {orderAction === 'cancel' && (
                                            <p>
                                                <label htmlFor="cancel_reason">Reason (optional, kept with the order)</label>
                                                <textarea id="cancel_reason" rows={2} value={reason} maxLength={2000} onChange={(event) => setReason(event.target.value)} />
                                            </p>
                                        )}
                                    </div>
                                )}
                                <div id="major-publishing-actions">
                                    {can('orders.delete') && (
                                        <div id="delete-action">
                                            <button type="button" className="button-link submitdelete deletion" onClick={remove}>Delete permanently</button>
                                        </div>
                                    )}
                                    <div id="publishing-action">
                                        {busy && <span className="spinner is-active" />}
                                        <button type="button" className="button button-primary" onClick={save} disabled={locked || busy || !dirty}>Update</button>
                                    </div>
                                    <div className="clear" />
                                </div>
                            </div>
                        </Postbox>

                        <Postbox id="woocommerce-order-notes" title="Order notes">
                            <OrderNotes order={order} canChange={canChange} onChanged={reload} notify={notify} />
                        </Postbox>

                        <Postbox id="woocommerce-customer-history" title="Customer history">
                            <div className="customer-history">
                                <p>Orders with the phone number {order.phone}:</p>
                                <dl>
                                    <dt>Total orders</dt>
                                    <dd>{history.orders}{history.cancelledOrders ? ` (+${history.cancelledOrders} cancelled)` : ''}</dd>
                                    <dt>Total spent</dt>
                                    <dd>{money(history.totalSpent)}</dd>
                                    <dt>Average order value</dt>
                                    <dd>{history.orders ? money(Math.round((Number(history.totalSpent) / history.orders) * 100) / 100) : '—'}</dd>
                                </dl>
                                {history.orders + history.cancelledOrders > 1 && (
                                    <p><Link href={`/admin/orders?phone=${encodeURIComponent(order.phone)}`}>{plural(history.orders + history.cancelledOrders, 'order')} by this customer →</Link></p>
                                )}
                            </div>
                        </Postbox>
                    </div>
                </div>
                <br className="clear" />
            </div>
        </div>
    );
};

export default OrderEdit;
