'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { EyeOutlined } from '@ant-design/icons';
import { api } from '../lib/api';
import { dateTime, money, monthLabel, timeAgo } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch } from '../lib/hooks';
import { ListScreen, useListScreen } from '../ui/ListTable';
import { Modal, Notice, OrderStatus, Spinner, Thumb } from '../ui/core';

// The next step for an order, like WooCommerce's "Processing -> Completed" buttons.
export const NEXT_STEP = {
    pending: { status: 2, label: 'Confirm' },
    confirmed: { status: 3, label: 'Picked up' },
    picked_up: { status: 4, label: 'On the way' },
    on_the_way: { status: 5, label: 'Delivered' },
};

function OrderPreview({ id, onClose, onStatus, canChange }) {
    const { data: order, error } = useFetch(() => api.get(`orders/${id}`), [id]);
    const next = order && !order.cancelled ? NEXT_STEP[order.statusKey] : null;

    return (
        <Modal
            title={order ? `Order #${order.orderNumber}` : 'Order'}
            onClose={onClose}
            footer={
                order && (
                    <>
                        {canChange && next && (
                            <button type="button" className="button button-large" onClick={() => onStatus(order, next)}>
                                Mark as {next.label.toLowerCase() === 'confirm' ? 'confirmed' : next.label.toLowerCase()}
                            </button>
                        )}
                        <Link className="button button-primary button-large" href={`/admin/orders/edit?id=${order.id}`}>Edit</Link>
                    </>
                )
            }
        >
            {error && <Notice type="error"><p>{error.message}</p></Notice>}
            {!order && !error && <Spinner label="Loading order…" />}
            {order && (
                <>
                    <div className="wc-order-preview-status">
                        <OrderStatus status={order.statusKey} label={order.statusLabel} />
                    </div>
                    <div className="wc-order-preview-addresses">
                        <div className="wc-order-preview-address">
                            <h2>Billing details</h2>
                            <p>
                                {order.customerName}
                                <br />
                                {order.address1}
                            </p>
                            <strong>Phone</strong>
                            <a href={`tel:${order.phone}`}>{order.phone}</a>
                            {order.customer && (
                                <>
                                    <strong>Email</strong>
                                    <a href={`mailto:${order.customer.email}`}>{order.customer.email}</a>
                                </>
                            )}
                            <strong>Payment via</strong>
                            {order.paymentMethod} — {order.paymentDone ? 'paid' : 'not paid yet'}
                        </div>
                        <div className="wc-order-preview-address">
                            <h2>Shipping details</h2>
                            <p>{order.shippingTitle}</p>
                            <strong>Delivery charge</strong>
                            {money(order.shippingCharge)}
                            <strong>Placed</strong>
                            {dateTime(order.createdAt)}
                        </div>
                    </div>
                    <table className="wc-order-preview-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th className="num">Quantity</th>
                                <th className="num">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {order.items.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        <span className="wpa-flex">
                                            <Thumb path={item.productImage} size={32} />
                                            <span>
                                                {item.productTitle}
                                                {item.options && <span className="description"> — {item.options}</span>}
                                            </span>
                                        </span>
                                    </td>
                                    <td className="num">{item.quantity}</td>
                                    <td className="num">{money(item.lineTotal)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <th colSpan={2} className="num">Delivery</th>
                                <td className="num">{money(order.shippingCharge)}</td>
                            </tr>
                            {Number(order.discount) > 0 && (
                                <tr>
                                    <th colSpan={2} className="num">Coupon ({order.couponCode})</th>
                                    <td className="num">−{money(order.discount)}</td>
                                </tr>
                            )}
                            <tr>
                                <th colSpan={2} className="num">Total</th>
                                <td className="num"><strong>{money(order.total)}</strong></td>
                            </tr>
                        </tfoot>
                    </table>
                </>
            )}
        </Modal>
    );
}

const STATUS_VIEWS = [
    ['', 'All'],
    ['pending', 'Pending'],
    ['confirmed', 'Confirmed'],
    ['picked_up', 'Picked up'],
    ['on_the_way', 'On the way'],
    ['delivered', 'Delivered'],
    ['cancelled', 'Cancelled'],
];

const Orders = () => {
    useDocumentTitle('Orders');
    const { can } = useAdmin();
    const list = useListScreen({ endpoint: 'orders', screen: 'orders', filterKeys: ['month', 'paid', 'phone', 'customer'] });
    const { query, counts, notify, reload } = list;
    // The date filter's months: the months that have orders, sent with the list.
    const months = list.meta?.months;
    const [preview, setPreview] = useState(null);
    const [month, setMonth] = useState(query.month || '');
    const [paid, setPaid] = useState(query.paid || '');
    useEffect(() => {
        setMonth(query.month || '');
        setPaid(query.paid || '');
    }, [query.month, query.paid]);

    const canChange = can('orders.update');

    const setStatus = async (order, next) => {
        try {
            await api.patch(`orders/${order.id}`, { status: next.status });
            notify('success', `Order #${order.orderNumber} marked “${next.label === 'Confirm' ? 'Confirmed' : next.label}”.`);
            setPreview(null);
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const markPaid = async (order) => {
        try {
            await api.patch(`orders/${order.id}`, { paymentDone: true });
            notify('success', `Order #${order.orderNumber} marked as paid.`);
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const columns = [
        {
            key: 'order',
            label: 'Order',
            primary: true,
            sortable: 'number',
            width: '20%',
            render: (order) => (
                <>
                    <button type="button" className="order-preview" title="Preview" onClick={() => setPreview(order.id)}>
                        <EyeOutlined />
                        <span className="screen-reader-text">Preview</span>
                    </button>
                    <Link href={`/admin/orders/edit?id=${order.id}`} className="order-view">
                        <strong className="order-number">#{order.orderNumber}</strong>{' '}
                        <strong className="order-customer">{order.customerName}</strong>
                    </Link>
                </>
            ),
        },
        {
            key: 'date',
            label: 'Date',
            sortable: 'date',
            firstOrder: 'desc',
            render: (order) => <time dateTime={order.createdAt} title={dateTime(order.createdAt)}>{timeAgo(order.createdAt)}</time>,
        },
        { key: 'status', label: 'Status', render: (order) => <OrderStatus status={order.statusKey} label={order.statusLabel} /> },
        {
            key: 'billing',
            label: 'Billing',
            render: (order) => (
                <span className="address">
                    {order.address1}
                    <span className="description">{order.phone} · via {order.paymentMethod}</span>
                </span>
            ),
        },
        { key: 'shipping', label: 'Ship to', render: (order) => <span className="description">{order.shippingTitle}</span> },
        {
            key: 'total',
            label: 'Total',
            sortable: 'total',
            firstOrder: 'desc',
            render: (order) => (
                <span className="order-total">
                    <span className="amount">{money(order.total)}</span>
                    {Number(order.discount) > 0 && (
                        <span className="description block">−{money(order.discount)} with {order.couponCode}</span>
                    )}
                    <span className={`paid-mark ${order.paymentDone ? 'is-paid' : ''}`}>{order.paymentDone ? 'Paid' : 'Unpaid'}</span>
                </span>
            ),
        },
        {
            key: 'actions',
            label: 'Actions',
            render: (order) => {
                if (!canChange || order.cancelled) return null;
                const next = NEXT_STEP[order.statusKey];
                return (
                    <span className="wc-action-buttons">
                        {next && (
                            <button type="button" className="button button-small" onClick={() => setStatus(order, next)}>{next.label}</button>
                        )}
                        {order.statusKey === 'delivered' && !order.paymentDone && (
                            <button type="button" className="button button-small" onClick={() => markPaid(order)}>Mark paid</button>
                        )}
                    </span>
                );
            },
        },
    ];

    const bulkActions = canChange
        ? [
              {
                  label: 'Change status to',
                  options: [
                      { value: 'mark_pending', label: 'Change status to pending' },
                      { value: 'mark_confirmed', label: 'Change status to confirmed' },
                      { value: 'mark_picked_up', label: 'Change status to picked up' },
                      { value: 'mark_on_the_way', label: 'Change status to on the way' },
                      { value: 'mark_delivered', label: 'Change status to delivered' },
                  ],
              },
              { value: 'mark_paid', label: 'Mark as paid' },
              { value: 'mark_unpaid', label: 'Mark as unpaid' },
              {
                  value: 'cancel',
                  label: 'Cancel and put items back in stock',
                  confirm: 'Cancel the selected orders and put their items back in stock? This cannot be undone.',
              },
              ...(can('orders.delete')
                  ? [{ value: 'delete', label: 'Delete permanently', confirm: 'You are about to permanently delete the selected orders. This cannot be undone. Deleting does not put items back in stock: cancel orders first to restock.' }]
                  : []),
          ]
        : [];

    return (
        <>
            <ListScreen
                list={list}
                title="Orders"
                action={can('orders.create') ? { label: 'Add order', href: '/admin/orders/new' } : null}
                views={STATUS_VIEWS.map(([key, label]) => ({ key, label, count: counts[key || 'all'] }))}
                searchLabel="Search orders"
                bulkActions={bulkActions}
                columns={columns}
                emptyMessage={counts.all === 0 ? 'No orders yet. Orders placed on the storefront appear here.' : 'No orders found.'}
                tableProps={{ rowClassName: (order) => (order.cancelled ? 'is-cancelled' : order.statusKey === 'pending' ? 'is-new' : '') }}
                filters={
                    <>
                        <label htmlFor="filter-by-date" className="screen-reader-text">Filter by date</label>
                        <select id="filter-by-date" value={month} onChange={(event) => setMonth(event.target.value)}>
                            <option value="">All dates</option>
                            {(months || []).map((value) => (
                                <option key={value} value={value}>{monthLabel(value)}</option>
                            ))}
                        </select>
                        <label htmlFor="filter-by-payment" className="screen-reader-text">Filter by payment</label>
                        <select id="filter-by-payment" value={paid} onChange={(event) => setPaid(event.target.value)}>
                            <option value="">All payments</option>
                            <option value="1">Paid</option>
                            <option value="0">Unpaid</option>
                        </select>
                        <button type="button" className="button" onClick={() => list.setFilters({ month, paid })}>Filter</button>
                    </>
                }
            >
                {(query.phone || query.customer) && (
                    <Notice type="info" inline>
                        <p>
                            Showing the orders of {query.phone ? <>phone <strong>{query.phone}</strong></> : 'one customer account'}.{' '}
                            <Link href="/admin/orders">Show all orders</Link>
                        </p>
                    </Notice>
                )}
            </ListScreen>
            {preview && <OrderPreview id={preview} onClose={() => setPreview(null)} onStatus={setStatus} canChange={canChange} />}
        </>
    );
};

export default Orders;
