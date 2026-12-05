'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import { dayLabel, money, numberFormat } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch, useQueryState } from '../lib/hooks';
import { BarList, LineChart, StatTile, compactMoney, compactNumber } from '../ui/Charts';
import { ListScreen, useListScreen } from '../ui/ListTable';
import { NavTabs, Notice, Postbox, Spinner, Thumb } from '../ui/core';

const PERIODS = [
    ['today', 'Today'],
    ['yesterday', 'Yesterday'],
    ['week', 'Week to date'],
    ['last_week', 'Last week'],
    ['month', 'Month to date'],
    ['last_month', 'Last month'],
    ['quarter', 'Quarter to date'],
    ['year', 'Year to date'],
    ['last_year', 'Last year'],
    ['custom', 'Custom range'],
];

// Summary tiles, keyed by the report's totals (and chart points, for those with a chart).
// `upIsGood: false` colors a rise as bad (cancellations).
const METRICS = [
    { key: 'grossSales', label: 'Total sales', money: true },
    { key: 'netSales', label: 'Net sales', money: true, hint: 'Products after coupon discounts, without delivery charges' },
    { key: 'orders', label: 'Orders' },
    { key: 'averageOrderValue', label: 'Average order value', money: true, chart: false },
    { key: 'itemsSold', label: 'Items sold' },
    { key: 'shipping', label: 'Delivery charges', money: true, chart: false },
    { key: 'discounts', label: 'Coupon discounts', money: true, upIsGood: false },
    { key: 'newCustomers', label: 'New accounts', chart: false },
    { key: 'cancelledOrders', label: 'Cancelled orders', upIsGood: false, chart: false },
];

// Money comes as text ("690.00"); the tiles and the chart do arithmetic on it.
const amount = (value) => Number(value || 0);

// A bad custom range is a 400 "Validation failed" naming start or end: show what to fix.
const reportError = (error) => (error.details?.length ? error.details.map((problem) => problem.message).join(' ') : error.message);

const rangeText = (range) => {
    if (range.start === range.end) return dayLabel(range.start, true);
    return `${dayLabel(range.start, range.start.slice(0, 4) !== range.end.slice(0, 4))} – ${dayLabel(range.end, true)}`;
};

function Leaderboard({ title, columns, rows, empty }) {
    return (
        <Postbox id={`leaderboard-${title.toLowerCase().replace(/\s+/g, '-')}`} title={title}>
            {rows.length ? (
                <table className="widefat striped wpa-leaderboard">
                    <thead>
                        <tr>
                            {columns.map((column) => (
                                <th key={column.label} className={column.num ? 'num' : ''}>{column.label}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, index) => (
                            <tr key={index}>
                                {columns.map((column) => (
                                    <td key={column.label} className={column.num ? 'num' : ''}>{column.render(row)}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="wpa-empty">{empty}</p>
            )}
        </Postbox>
    );
}

function Overview() {
    const { meta } = useAdmin();
    const [query, setQuery] = useQueryState();
    const period = query.period || 'month';
    const compare = query.compare || 'previous_period';
    const metric = METRICS.find((item) => item.key === query.metric && item.chart !== false) || METRICS[0];
    const [start, setStart] = useState(query.start || '');
    const [end, setEnd] = useState(query.end || '');
    useEffect(() => {
        setStart(query.start || '');
        setEnd(query.end || '');
    }, [query.start, query.end]);

    const params = { period, compare, interval: query.interval, ...(period === 'custom' ? { start: query.start, end: query.end } : {}) };
    const ready = period !== 'custom' || (query.start && query.end);
    const { data, loading, error } = useFetch(() => (ready ? api.get('reports', params) : Promise.resolve(null)), [JSON.stringify(params), ready]);

    const format = (item) => (item.money ? money : (value) => numberFormat(value));
    const compact = (item) => (item.money ? compactMoney : compactNumber);
    const statuses = meta.orderStatuses;

    return (
        <>
            <div className="wpa-report-filters" role="group" aria-label="Report filters">
                <div className="filter">
                    <label htmlFor="report-period">Date range</label>
                    <select id="report-period" value={period} onChange={(event) => setQuery({ period: event.target.value, start: undefined, end: undefined })}>
                        {PERIODS.map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </div>
                {period === 'custom' && (
                    <div className="filter custom-range">
                        <label htmlFor="report-start">From</label>
                        <input id="report-start" type="date" value={start} onChange={(event) => setStart(event.target.value)} />
                        <label htmlFor="report-end">To</label>
                        <input id="report-end" type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
                        <button type="button" className="button" onClick={() => setQuery({ start, end })} disabled={!start || !end}>Update</button>
                    </div>
                )}
                <div className="filter">
                    <label htmlFor="report-compare">Compare to</label>
                    <select id="report-compare" value={compare} onChange={(event) => setQuery({ compare: event.target.value })}>
                        <option value="previous_period">Previous period</option>
                        <option value="previous_year">Previous year</option>
                    </select>
                </div>
                <div className="filter">
                    <label htmlFor="report-interval">Show</label>
                    <select id="report-interval" value={query.interval || data?.interval || 'day'} onChange={(event) => setQuery({ interval: event.target.value })}>
                        <option value="day">By day</option>
                        <option value="week">By week</option>
                        <option value="month">By month</option>
                    </select>
                </div>
            </div>

            {error && <Notice type="error"><p>{reportError(error)}</p></Notice>}
            {!ready && <p className="description">Choose a start and an end date, then click Update.</p>}
            {ready && !data && !error && <Spinner label="Loading the report…" />}

            {data && (
                <div className={loading ? 'is-loading wpa-report' : 'wpa-report'}>
                    <p className="wpa-report-range">
                        <strong>{rangeText(data.range)}</strong> compared with {rangeText(data.previousRange)}. Sales leave out cancelled orders.
                    </p>

                    <div className="wpa-stat-grid" role="group" aria-label="Summary">
                        {METRICS.map((item) => (
                            <StatTile
                                key={item.key}
                                label={item.label}
                                value={amount(data.totals[item.key])}
                                previous={amount(data.previousTotals[item.key])}
                                format={format(item)}
                                compact={compact(item)}
                                upIsGood={item.upIsGood !== false}
                                selected={metric.key === item.key}
                                onSelect={item.chart === false ? undefined : () => setQuery({ metric: item.key })}
                            />
                        ))}
                    </div>

                    <Postbox id="report-chart" title={`${metric.label} — by ${data.interval}`} closable={false}>
                        <LineChart
                            title={`${metric.label} by ${data.interval}, this period compared with the previous one`}
                            money={Boolean(metric.money)}
                            format={format(metric)}
                            height={280}
                            loading={loading}
                            series={[
                                {
                                    key: 'current',
                                    label: rangeText(data.range),
                                    role: 'accent',
                                    values: data.series.map((point) => amount(point[metric.key])),
                                    tooltipLabel: (index) => `${data.series[index] ? dayLabel(data.series[index].date, true) : ''}`,
                                },
                                {
                                    key: 'previous',
                                    label: rangeText(data.previousRange),
                                    role: 'context',
                                    values: data.series.map((_, index) => amount(data.previousSeries[index]?.[metric.key])),
                                    tooltipLabel: (index) => (data.previousSeries[index] ? dayLabel(data.previousSeries[index].date, true) : 'No matching date'),
                                },
                            ]}
                            xLabel={(index) => dayLabel(data.series[index].date)}
                            tooltipTitle={(index) =>
                                data.interval === 'day' ? dayLabel(data.series[index].date, true) : `${data.interval === 'week' ? 'Week of' : 'Month of'} ${dayLabel(data.series[index].date, true)}`
                            }
                        />
                    </Postbox>

                    <div className="wpa-report-columns">
                        <Postbox id="report-statuses" title="Orders by status">
                            <BarList
                                label="Orders by status in this period"
                                items={[
                                    ...statuses.map((status) => ({ key: status.key, label: status.label, value: data.statuses[status.key] || 0 })),
                                    { key: 'cancelled', label: 'Cancelled', value: data.statuses.cancelled || 0 },
                                ]}
                                format={(value) => numberFormat(value)}
                            />
                        </Postbox>
                        <Leaderboard
                            title="Top categories"
                            rows={data.leaderboards.categories}
                            empty="No sales in this period."
                            columns={[
                                { label: 'Category', render: (row) => <Link href={`/admin/products?category=${row.categoryId}`}>{row.title}</Link> },
                                { label: 'Items sold', num: true, render: (row) => numberFormat(row.itemsSold) },
                                { label: 'Net sales', num: true, render: (row) => money(row.netSales) },
                            ]}
                        />
                    </div>
                    <div className="wpa-report-columns">
                        <Leaderboard
                            title="Top products"
                            rows={data.leaderboards.products}
                            empty="No sales in this period."
                            columns={[
                                {
                                    label: 'Product',
                                    render: (row) => (
                                        <span className="wpa-flex">
                                            <Thumb path={row.image} size={28} />
                                            {row.productId ? <Link href={`/admin/products/edit?id=${row.productId}`}>{row.title}</Link> : row.title}
                                        </span>
                                    ),
                                },
                                { label: 'Items sold', num: true, render: (row) => numberFormat(row.itemsSold) },
                                { label: 'Orders', num: true, render: (row) => numberFormat(row.orders) },
                                { label: 'Net sales', num: true, render: (row) => money(row.netSales) },
                            ]}
                        />
                        <Leaderboard
                            title="Top customers"
                            rows={data.leaderboards.customers}
                            empty="No orders in this period."
                            columns={[
                                {
                                    label: 'Customer',
                                    render: (row) => (
                                        <>
                                            <Link href={`/admin/orders?phone=${encodeURIComponent(row.phone)}`}>{row.name}</Link>
                                            <span className="description block">{row.email || row.phone}</span>
                                        </>
                                    ),
                                },
                                { label: 'Orders', num: true, render: (row) => numberFormat(row.orders) },
                                { label: 'Total spend', num: true, render: (row) => money(row.totalSpent) },
                            ]}
                        />
                    </div>
                </div>
            )}
        </>
    );
}

const TABS = [
    { key: 'overview', label: 'Overview', href: '/admin/analytics' },
    { key: 'stock', label: 'Stock', href: '/admin/analytics?tab=stock' },
];

function StockReport() {
    const { meta } = useAdmin();
    const list = useListScreen({ endpoint: 'products', screen: 'stock', filterKeys: ['stock'], defaults: { orderby: 'stock', order: 'asc' } });
    const counts = list.counts;
    const columns = [
        {
            key: 'product',
            label: 'Product',
            primary: true,
            sortable: 'title',
            render: (product) => (
                <span className="wpa-flex">
                    <Thumb path={product.image} size={32} />
                    <Link href={`/admin/products/edit?id=${product.id}`}><strong>{product.title}</strong></Link>
                </span>
            ),
        },
        { key: 'sku', label: 'SKU', sortable: 'sku', render: (product) => product.sku || <span className="na">–</span> },
        { key: 'category', label: 'Category', render: (product) => product.category?.path || <span className="na">–</span> },
        {
            key: 'status',
            label: 'Status',
            render: (product) => (
                <mark className={product.stockStatus}>
                    {product.stockStatus === 'outofstock' ? 'Out of stock' : product.stockStatus === 'lowstock' ? 'Low stock' : 'In stock'}
                </mark>
            ),
        },
        { key: 'stock', label: 'Stock', sortable: 'stock', render: (product) => numberFormat(product.stock) },
        { key: 'visibility', label: 'Visibility', render: (product) => (product.isActive ? 'Published' : 'Draft') },
    ];
    return (
        <ListScreen
            list={list}
            title="Analytics"
            viewParam="stock"
            views={[
                { key: '', label: 'All products', count: counts.all },
                { key: 'out', label: 'Out of stock', count: counts.outOfStock },
                { key: 'low', label: 'Low stock', count: counts.lowStock },
                { key: 'in', label: 'In stock' },
            ]}
            searchLabel="Search products"
            columns={columns}
            emptyMessage="No products match."
            screenOptions={false}
        >
            <NavTabs current="stock" tabs={TABS} />
            <p className="description wpa-tab-intro">
                Products with {meta.lowStockThreshold} or fewer left count as low stock. Change stock with Quick Edit on the{' '}
                <Link href="/admin/products">products screen</Link>, or in each product.
            </p>
        </ListScreen>
    );
}

const Analytics = () => {
    const [query] = useQueryState();
    const tab = query.tab === 'stock' ? 'stock' : 'overview';
    useDocumentTitle(tab === 'stock' ? 'Stock' : 'Analytics');
    if (tab === 'stock') return <StockReport />;
    return (
        <div className="wrap wpa-analytics">
            <h1>Analytics</h1>
            <NavTabs current="overview" tabs={TABS} />
            <Overview />
        </div>
    );
};

export default Analytics;
