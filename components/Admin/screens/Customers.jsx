'use client';

import React from 'react';
import Link from 'next/link';
import { dateTime, money, shortDate, timeAgo } from '../lib/format';
import { useDocumentTitle } from '../lib/hooks';
import { ListScreen, useListScreen } from '../ui/ListTable';
import { Notice, Thumb } from '../ui/core';

export const Customers = () => {
    useDocumentTitle('Customers');
    const list = useListScreen({ endpoint: 'customers', screen: 'customers' });

    const columns = [
        {
            key: 'name',
            label: 'Name',
            primary: true,
            sortable: 'name',
            render: (row) => (
                <>
                    <strong>
                        <Link href={`/admin/orders?phone=${encodeURIComponent(row.phone)}`}>{row.name}</Link>
                    </strong>
                    <span className="description block">{row.address}</span>
                </>
            ),
        },
        { key: 'phone', label: 'Phone', render: (row) => <a href={`tel:${row.phone}`}>{row.phone}</a> },
        {
            key: 'account',
            label: 'Account',
            render: (row) =>
                row.account ? <Link href={`/admin/users/edit?id=${row.account.id}`}>{row.account.email}</Link> : <span className="description">Guest</span>,
        },
        {
            key: 'orders',
            label: 'Orders',
            sortable: 'orders',
            firstOrder: 'desc',
            render: (row) => (
                <>
                    {row.orders}
                    {row.cancelledOrders > 0 && <span className="description"> (+{row.cancelledOrders} cancelled)</span>}
                </>
            ),
        },
        // The column keys stay as they were (saved screen options use them); `sortable` is the API's orderby.
        { key: 'total_spent', label: 'Total spend', sortable: 'total_spent', firstOrder: 'desc', render: (row) => money(row.totalSpent) },
        { key: 'average_order', label: 'AOV', title: 'Average order value', render: (row) => money(row.averageOrder) },
        {
            key: 'last_order',
            label: 'Last order',
            sortable: 'last_order',
            firstOrder: 'desc',
            render: (row) => <time title={dateTime(row.lastOrder)}>{timeAgo(row.lastOrder)}</time>,
        },
        { key: 'first_order', label: 'Customer since', sortable: 'first_order', render: (row) => shortDate(row.firstOrder) },
    ];

    return (
        <ListScreen
            list={list}
            title="Customers"
            searchLabel="Search customers"
            columns={columns}
            emptyMessage="No customers yet. Everyone who places an order appears here."
            tableProps={{ rowKey: 'phone' }}
        >
            <Notice type="info" inline>
                <p>
                    Everyone who has ordered, grouped by phone number, including guests who checked out without an account. Spend leaves out
                    cancelled orders. Registered accounts are under <Link href="/admin/users">Users</Link>.
                </p>
            </Notice>
        </ListScreen>
    );
};

export const Carts = () => {
    useDocumentTitle('Open Carts');
    const list = useListScreen({ endpoint: 'carts', screen: 'carts' });

    const columns = [
        {
            key: 'cart',
            label: 'Cart',
            primary: true,
            render: (row) => (
                <>
                    <strong>Cart …{row.id}</strong>
                    <ul className="cart-products">
                        {row.items.map((item) => (
                            <li key={`${item.productId}-${item.options}`}>
                                <Thumb path={item.image} size={24} />
                                <Link href={`/admin/products/edit?id=${item.productId}`}>{item.title}</Link>
                                {item.options && <span className="description"> ({item.options})</span>} × {item.quantity}
                            </li>
                        ))}
                    </ul>
                </>
            ),
        },
        {
            key: 'customer',
            label: 'Shopper',
            render: (row) =>
                row.customer ? (
                    <>
                        {row.customer.name}
                        <span className="description block">
                            <a href={`tel:${row.customer.phone}`}>{row.customer.phone}</a> (from an earlier order)
                        </span>
                    </>
                ) : (
                    <span className="description">Not known yet</span>
                ),
        },
        { key: 'units', label: 'Items', render: (row) => row.units },
        { key: 'value', label: 'Value', render: (row) => money(row.value) },
        { key: 'updated', label: 'Last activity', render: (row) => <time title={dateTime(row.updated)}>{timeAgo(row.updated)}</time> },
        { key: 'created', label: 'Started', render: (row) => shortDate(row.created) },
    ];

    return (
        <ListScreen list={list} title="Open Carts" searchLabel={null} columns={columns} emptyMessage="No open carts right now." tableProps={{ rowKey: 'key' }}>
            <Notice type="info" inline>
                <p>
                    What shoppers have in their carts but have not ordered yet, newest activity first. Carts that sit untouched for days are
                    abandoned: if you know the shopper from an earlier order, a call can win the sale.
                </p>
            </Notice>
        </ListScreen>
    );
};
