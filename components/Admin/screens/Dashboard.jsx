'use client';

import React from 'react';
import Link from 'next/link';
import {
    AppstoreOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    DollarOutlined,
    ExclamationCircleOutlined,
    FolderOutlined,
    GiftOutlined,
    InboxOutlined,
    ShopOutlined,
    ShoppingCartOutlined,
    TagsOutlined,
    TeamOutlined,
} from '@ant-design/icons';
import { api } from '../lib/api';
import { dayLabel, money, plural, shortDate, timeAgo } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch, useStoredState } from '../lib/hooks';
import { LineChart } from '../ui/Charts';
import { Notice, OrderStatus, Postbox, Spinner, Thumb } from '../ui/core';

function WelcomePanel({ onDismiss, can }) {
    return (
        <div id="welcome-panel" className="welcome-panel">
            <button type="button" className="welcome-panel-close" onClick={onDismiss}>Dismiss</button>
            <div className="welcome-panel-content">
                <div className="welcome-panel-header">
                    <h2>Welcome to your store admin!</h2>
                    <p>Everything you change here shows on the website straight away.</p>
                </div>
                <div className="welcome-panel-column-container">
                    <div className="welcome-panel-column">
                        <AppstoreOutlined className="welcome-icon" />
                        <div className="welcome-panel-column-content">
                            <h3>Sell something new</h3>
                            <p>Add products with photos, prices, stock and options such as size or colour.</p>
                            {can('products.create') && <Link href="/admin/products/new">Add a product</Link>}
                        </div>
                    </div>
                    <div className="welcome-panel-column">
                        <ShoppingCartOutlined className="welcome-icon" />
                        <div className="welcome-panel-column-content">
                            <h3>Handle orders</h3>
                            <p>Confirm new orders, move them along to delivery and record cash payments.</p>
                            {can('orders.view') && <Link href="/admin/orders?status=pending">See new orders</Link>}
                        </div>
                    </div>
                    <div className="welcome-panel-column">
                        <ShopOutlined className="welcome-icon" />
                        <div className="welcome-panel-column-content">
                            <h3>Make the shop yours</h3>
                            <p>Change the home page banners, the menu links and your delivery charges.</p>
                            {can('banners.view') && <Link href="/admin/appearance/banners">Customize home banners</Link>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StoreStatus({ sales, orders, stock }) {
    const cells = [
        orders && { href: '/admin/orders?status=pending', icon: ClockCircleOutlined, tone: 'warning', strong: plural(orders.pending, 'order'), text: 'awaiting confirmation' },
        orders && { href: '/admin/orders?status=confirmed', icon: InboxOutlined, tone: 'info', strong: plural(orders.confirmed, 'order'), text: 'confirmed, to pick up' },
        stock && { href: '/admin/products?stock=low', icon: ExclamationCircleOutlined, tone: 'warning', strong: plural(stock.low, 'product'), text: 'low in stock' },
        stock && { href: '/admin/products?stock=out', icon: ExclamationCircleOutlined, tone: 'error', strong: plural(stock.out, 'product'), text: 'out of stock' },
    ].filter(Boolean);

    return (
        <ul className="wc_status_list">
            {sales && (
                <>
                    <li className="sales-this-month">
                        <Link href="/admin/analytics?period=month">
                            <DollarOutlined className="status-icon" />
                            <strong title={money(sales.month)}>{money(sales.month)}</strong> sales this month
                            <span className="status-sub">{plural(sales.monthOrders, 'order')}</span>
                        </Link>
                    </li>
                    <li className="sales-today">
                        <Link href="/admin/analytics?period=today">
                            <CheckCircleOutlined className="status-icon" />
                            <strong>{money(sales.today)}</strong> today
                            <span className="status-sub">{plural(sales.todayOrders, 'order')}</span>
                        </Link>
                    </li>
                    <li className="best-seller-this-month">
                        {sales.topSeller ? (
                            <Link href={`/admin/products/edit?id=${sales.topSeller.productId}`}>
                                <GiftOutlined className="status-icon" />
                                <strong>{sales.topSeller.title}</strong> top seller this month
                                <span className="status-sub">{plural(sales.topSeller.quantity, 'item')} sold</span>
                            </Link>
                        ) : (
                            <span className="status-empty">
                                <GiftOutlined className="status-icon" />
                                No sales yet this month
                            </span>
                        )}
                    </li>
                </>
            )}
            {cells.map((cell) => (
                <li key={cell.href} className={`status-cell tone-${cell.tone}`}>
                    <Link href={cell.href}>
                        <cell.icon className="status-icon" />
                        <strong>{cell.strong}</strong> {cell.text}
                    </Link>
                </li>
            ))}
            {/* v2 counts the cash to collect with the orders (orders.view), not the sales. */}
            {orders && orders.unpaidDelivered > 0 && (
                <li className="status-cell tone-info wide">
                    <Link href="/admin/orders?status=delivered&paid=0">
                        <DollarOutlined className="status-icon" />
                        <strong>{plural(orders.unpaidDelivered, 'delivered order')}</strong> not marked as paid yet (cash to collect)
                    </Link>
                </li>
            )}
        </ul>
    );
}

function AtAGlance({ glance }) {
    const items = [
        glance.products !== undefined && { icon: AppstoreOutlined, href: '/admin/products', text: plural(glance.products, 'Product'), sub: glance.drafts ? `${glance.drafts} draft${glance.drafts === 1 ? '' : 's'}` : null },
        glance.categories !== undefined && { icon: FolderOutlined, href: '/admin/products/categories', text: plural(glance.categories, 'Category', 'Categories') },
        glance.brands !== undefined && { icon: TagsOutlined, href: '/admin/products/brands', text: plural(glance.brands, 'Brand') },
        glance.stores !== undefined && { icon: ShopOutlined, href: '/admin/products/stores', text: plural(glance.stores, 'Store') },
        glance.orders !== undefined && { icon: ShoppingCartOutlined, href: '/admin/orders', text: plural(glance.orders, 'Order') },
        glance.customers !== undefined && { icon: TeamOutlined, href: '/admin/users?role=customer', text: plural(glance.customers, 'Customer account') },
        glance.coupons !== undefined && { icon: GiftOutlined, href: '/admin/coupons?status=active', text: plural(glance.coupons, 'Active coupon') },
    ].filter(Boolean);
    return (
        <div className="main">
            <ul className="glance-list">
                {items.map((item) => (
                    <li key={item.href}>
                        <Link href={item.href}>
                            <item.icon className="glance-icon" />
                            {item.text}
                        </Link>
                        {item.sub && <span className="glance-sub"> ({item.sub})</span>}
                    </li>
                ))}
            </ul>
        </div>
    );
}

function RecentOrders({ orders }) {
    if (!orders.length) return <p className="wpa-empty">No orders yet. They will appear here as soon as shoppers check out.</p>;
    return (
        <>
            <ul className="wpa-activity-list">
                {orders.map((order) => (
                    <li key={order.id}>
                        <div className="activity-main">
                            <Link href={`/admin/orders/edit?id=${order.id}`} className="activity-title">
                                #{order.orderNumber} {order.customerName}
                            </Link>
                            <span className="activity-meta">{timeAgo(order.createdAt)} · {plural(order.itemCount || 0, 'item')}</span>
                        </div>
                        <OrderStatus status={order.statusKey} label={order.statusLabel} />
                        <span className="activity-amount">{money(order.total)}</span>
                    </li>
                ))}
            </ul>
            <p className="community-events-footer">
                <Link href="/admin/orders">View all orders</Link>
            </p>
        </>
    );
}

function StockAlerts({ stock }) {
    if (!stock.products.length) return <p className="wpa-empty">Every product has more than a few left in stock.</p>;
    return (
        <>
            <ul className="wpa-activity-list">
                {stock.products.map((product) => (
                    <li key={product.id}>
                        <Thumb path={product.image} size={32} />
                        <div className="activity-main">
                            <Link href={`/admin/products/edit?id=${product.id}`} className="activity-title">{product.title}</Link>
                            <span className="activity-meta">{product.category?.path || 'No category'}</span>
                        </div>
                        <span className={`stock-mark ${product.stockStatus}`}>
                            {product.stock === 0 ? 'Out of stock' : `${product.stock} left`}
                        </span>
                    </li>
                ))}
            </ul>
            <p className="community-events-footer">
                <Link href="/admin/analytics?tab=stock">Stock report</Link>
            </p>
        </>
    );
}

function RecentMessages({ messages }) {
    if (!messages.recent.length) return <p className="wpa-empty">No messages from the Contact page yet.</p>;
    return (
        <>
            <ul className="wpa-activity-list messages">
                {messages.recent.map((message) => (
                    <li key={message.id} className={message.isRead ? '' : 'unread'}>
                        <div className="activity-main">
                            <Link href={`/admin/messages?open=${message.id}`} className="activity-title">{message.subject}</Link>
                            <span className="activity-meta">From {message.name} · {shortDate(message.createdAt)}</span>
                            <span className="activity-excerpt">{message.message.slice(0, 110)}{message.message.length > 110 ? '…' : ''}</span>
                        </div>
                    </li>
                ))}
            </ul>
            <p className="community-events-footer">
                <Link href="/admin/messages">All messages</Link>
                {messages.unread > 0 && <> · <Link href="/admin/messages?status=unread">{messages.unread} unread</Link></>}
            </p>
        </>
    );
}

const Dashboard = () => {
    useDocumentTitle('Dashboard');
    const { can } = useAdmin();
    const [welcome, setWelcome] = useStoredState('welcome-panel', true);
    const { data, loading, error } = useFetch(() => api.get('dashboard'), []);

    if (!data) {
        return (
            <div className="wrap">
                <h1>Dashboard</h1>
                {error ? <Notice type="error"><p>{error.message}</p></Notice> : <Spinner label="Loading…" />}
            </div>
        );
    }

    const chart = data.sales?.chart || [];
    return (
        <div className="wrap">
            <h1>Dashboard</h1>
            {welcome && <WelcomePanel onDismiss={() => setWelcome(false)} can={can} />}
            <div id="dashboard-widgets-wrap" className={loading ? 'is-loading' : ''}>
                <div id="dashboard-widgets" className="metabox-holder">
                    <div className="postbox-container">
                        {(data.sales || data.orders || data.stock) && (
                            <Postbox id="wc_status_widget" title="Store Status">
                                <StoreStatus sales={data.sales} orders={data.orders} stock={data.stock} />
                            </Postbox>
                        )}
                        <Postbox id="dashboard_right_now" title="At a Glance">
                            <AtAGlance glance={data.glance} />
                        </Postbox>
                        {data.messages && (
                            <Postbox id="dashboard_messages" title="Recent Messages">
                                <RecentMessages messages={data.messages} />
                            </Postbox>
                        )}
                    </div>
                    <div className="postbox-container">
                        {data.sales && (
                            <Postbox id="dashboard_sales_chart" title="Sales — last 30 days">
                                <LineChart
                                    title="Sales per day for the last 30 days"
                                    money
                                    height={220}
                                    format={money}
                                    series={[
                                        {
                                            key: 'sales',
                                            label: 'Sales',
                                            role: 'accent',
                                            // Money is text ("690.00"): the chart needs numbers.
                                            values: chart.map((day) => Number(day.grossSales)),
                                            tooltipLabel: (index) => `Sales · ${plural(chart[index].orders, 'order')}`,
                                        },
                                    ]}
                                    xLabel={(index) => dayLabel(chart[index].date)}
                                    tooltipTitle={(index) => dayLabel(chart[index].date, true)}
                                />
                            </Postbox>
                        )}
                        {data.recentOrders && (
                            <Postbox id="dashboard_recent_orders" title="Recent Orders">
                                <RecentOrders orders={data.recentOrders} />
                            </Postbox>
                        )}
                        {data.stock && (
                            <Postbox id="dashboard_stock" title="Stock Alerts">
                                <StockAlerts stock={data.stock} />
                            </Postbox>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
