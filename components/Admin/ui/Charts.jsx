'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { CURRENCY } from '../lib/format';
import { cx } from './core';

// WordPress admin colors: blue for the current period, gray for the comparison.
const ACCENT = '#2271b1';
const CONTEXT = '#8c8f94';
const GRID = '#f0f0f1';
const BASELINE = '#c3c4c7';
const SURFACE = '#ffffff';

// 1284 -> "1,284", 12900 -> "12.9K", 4200000 -> "4.2M"
export function compactNumber(value) {
    const number = Number(value || 0);
    const abs = Math.abs(number);
    const trim = (n) => n.toFixed(1).replace(/\.0$/, '');
    if (abs >= 1e6) return `${trim(number / 1e6)}M`;
    if (abs >= 1e4) return `${trim(number / 1e3)}K`;
    return number.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export const compactMoney = (value) => `${CURRENCY}${compactNumber(value)}`;

// Axis ticks: 0 / 1K / 2K ...
function axisLabel(value, money) {
    const abs = Math.abs(value);
    const text = abs >= 1e6 ? `${value / 1e6}M` : abs >= 1e3 ? `${value / 1e3}K` : String(value);
    return money ? `${CURRENCY}${text}` : text;
}

function niceScale(max, count = 4) {
    if (!(max > 0)) return { top: 1, ticks: [0, 1] };
    const raw = max / count;
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw);
    const top = Math.ceil(max / step) * step;
    const ticks = [];
    for (let value = 0; value <= top + step / 2; value += step) ticks.push(Math.round(value * 100) / 100);
    return { top, ticks };
}

function useWidth() {
    const ref = useRef(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const element = ref.current;
        if (!element) return undefined;
        const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    return [ref, width];
}

/**
 * Line chart over time. `series`: [{key, label, values, role: 'accent' | 'context', tooltipLabel?}],
 * all the same length. Hovering (or the arrow keys) shows the values at the nearest point;
 * "Table view" lists the same numbers in a table.
 */
export function LineChart({ series, xLabel, tooltipTitle, format, money = false, height = 240, title, loading = false }) {
    const [ref, width] = useWidth();
    const [active, setActive] = useState(null);
    const [table, setTable] = useState(false);
    const count = series[0]?.values.length || 0;

    const margin = { top: 12, right: 16, bottom: 28, left: money ? 56 : 40 };
    const plotWidth = Math.max(width - margin.left - margin.right, 10);
    const plotHeight = height - margin.top - margin.bottom;
    const max = Math.max(0, ...series.flatMap((s) => s.values));
    const { top, ticks } = niceScale(max);
    const x = (index) => margin.left + (count <= 1 ? plotWidth / 2 : (index * plotWidth) / (count - 1));
    const y = (value) => margin.top + plotHeight - (value / top) * plotHeight;

    const paths = useMemo(
        () =>
            series.map((s) => {
                const points = s.values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`);
                return { line: `M${points.join('L')}`, area: `M${x(0)},${y(0)}L${points.join('L')}L${x(count - 1)},${y(0)}Z` };
            }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [series, width, height, top]
    );

    const tickCount = Math.min(count, width < 480 ? 4 : 7);
    const xTicks = count <= 1 ? [0] : Array.from({ length: tickCount }, (_, i) => Math.round((i * (count - 1)) / (tickCount - 1)));

    const pick = (clientX) => {
        const box = ref.current.getBoundingClientRect();
        const position = clientX - box.left - margin.left;
        const index = count <= 1 ? 0 : Math.round((position / plotWidth) * (count - 1));
        setActive(Math.min(Math.max(index, 0), count - 1));
    };

    const onKeyDown = (event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            const step = event.key === 'ArrowLeft' ? -1 : 1;
            setActive((index) => Math.min(Math.max((index ?? count - 1) + step, 0), count - 1));
        }
    };

    const color = (s) => (s.role === 'context' ? CONTEXT : ACCENT);
    const tooltipLeft = active !== null ? Math.min(Math.max(x(active) + 12, 0), Math.max(width - 190, 0)) : 0;

    return (
        <figure className={cx('wpa-chart', loading && 'is-loading')}>
            <div className="wpa-chart-head">
                {series.length > 1 ? (
                    <ul className="wpa-chart-legend" aria-label="Legend">
                        {series.map((s) => (
                            <li key={s.key}>
                                <span className="line-key" style={{ background: color(s) }} aria-hidden="true" />
                                {s.label}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <span />
                )}
                <button type="button" className="button-link" onClick={() => setTable((value) => !value)}>
                    {table ? 'Chart view' : 'Table view'}
                </button>
            </div>
            {table ? (
                <div className="wpa-chart-table">
                    <table className="widefat striped">
                        <caption className="screen-reader-text">{title}</caption>
                        <thead>
                            <tr>
                                <th scope="col">Date</th>
                                {series.map((s) => (
                                    <th key={s.key} scope="col" className="num">{s.label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {Array.from({ length: count }, (_, index) => (
                                <tr key={index}>
                                    <th scope="row">{tooltipTitle(index)}</th>
                                    {series.map((s) => (
                                        <td key={s.key} className="num">{format(s.values[index])}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div
                    ref={ref}
                    className="wpa-chart-plot"
                    style={{ height }}
                    tabIndex={0}
                    role="img"
                    aria-label={`${title}. Use the left and right arrow keys to read each point, or switch to the table view.`}
                    onPointerMove={(event) => pick(event.clientX)}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(count - 1)}
                    onBlur={() => setActive(null)}
                    onKeyDown={onKeyDown}
                >
                    {width > 0 && (
                        <svg width={width} height={height} aria-hidden="true">
                            {ticks.map((tick) => (
                                <g key={tick}>
                                    <line x1={margin.left} x2={width - margin.right} y1={y(tick)} y2={y(tick)} stroke={tick === 0 ? BASELINE : GRID} strokeWidth="1" />
                                    <text x={margin.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="axis-label">
                                        {axisLabel(tick, money)}
                                    </text>
                                </g>
                            ))}
                            {xTicks.map((index) => (
                                <text
                                    key={index}
                                    x={x(index)}
                                    y={height - 8}
                                    textAnchor={count <= 1 ? 'middle' : index === 0 ? 'start' : index === count - 1 ? 'end' : 'middle'}
                                    className="axis-label"
                                >
                                    {xLabel(index)}
                                </text>
                            ))}
                            {series.map((s, i) =>
                                s.role !== 'context' && i === series.findIndex((other) => other.role !== 'context') ? (
                                    <path key={`${s.key}-area`} d={paths[i].area} fill={ACCENT} fillOpacity="0.1" />
                                ) : null
                            )}
                            {/* Context first, so the accent line is drawn on top. */}
                            {[...series.keys()]
                                .sort((a, b) => (series[a].role === 'context' ? -1 : 0) - (series[b].role === 'context' ? -1 : 0))
                                .map((i) => (
                                    <path
                                        key={series[i].key}
                                        d={paths[i].line}
                                        fill="none"
                                        stroke={color(series[i])}
                                        strokeWidth="2"
                                        strokeLinejoin="round"
                                        strokeLinecap="round"
                                    />
                                ))}
                            {active === null && count > 0 && series[0].role !== 'context' && (
                                <circle cx={x(count - 1)} cy={y(series[0].values[count - 1])} r="4" fill={ACCENT} stroke={SURFACE} strokeWidth="2" />
                            )}
                            {active !== null && (
                                <g>
                                    <line x1={x(active)} x2={x(active)} y1={margin.top} y2={margin.top + plotHeight} stroke={BASELINE} strokeWidth="1" />
                                    {series.map((s) => (
                                        <circle key={s.key} cx={x(active)} cy={y(s.values[active])} r="4" fill={color(s)} stroke={SURFACE} strokeWidth="2" />
                                    ))}
                                </g>
                            )}
                        </svg>
                    )}
                    {active !== null && width > 0 && (
                        <div className="wpa-chart-tooltip" style={{ left: tooltipLeft, top: margin.top }}>
                            <div className="tooltip-title">{tooltipTitle(active)}</div>
                            {series.map((s) => (
                                <div key={s.key} className="tooltip-row">
                                    <span className="line-key" style={{ background: color(s) }} aria-hidden="true" />
                                    <strong>{format(s.values[active])}</strong>
                                    <span className="tooltip-label">{s.tooltipLabel ? s.tooltipLabel(active) : s.label}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </figure>
    );
}

/** Horizontal bars for a single measure (one color for every bar), value at the tip. */
export function BarList({ items, format = (value) => value, label }) {
    const max = Math.max(1, ...items.map((item) => item.value));
    return (
        <ul className="wpa-bar-list" aria-label={label}>
            {items.map((item) => (
                <li key={item.key} title={`${item.label}: ${format(item.value)}`}>
                    <span className="bar-label">{item.label}</span>
                    <span className="bar-track">
                        <span className="bar" style={{ width: `${Math.max((item.value / max) * 100, item.value > 0 ? 1.5 : 0)}%` }} />
                        <span className="bar-value">{format(item.value)}</span>
                    </span>
                </li>
            ))}
        </ul>
    );
}

/**
 * A summary number (WooCommerce Analytics' summary tiles): label, value, change vs the
 * previous period (arrow + sign, colored by whether the change is good), and the
 * previous value. Clicking selects the metric the chart shows.
 */
export function StatTile({ label, value, previous, format, compact, upIsGood = true, selected = false, onSelect }) {
    const change = previous > 0 ? ((value - previous) / previous) * 100 : null;
    const direction = change === null || Math.abs(change) < 0.05 ? 'flat' : change > 0 ? 'up' : 'down';
    const good = direction === 'flat' ? null : (direction === 'up') === upIsGood;
    const Tag = onSelect ? 'button' : 'div';
    return (
        <Tag
            {...(onSelect ? { type: 'button', onClick: onSelect, 'aria-pressed': selected } : {})}
            className={cx('wpa-stat', selected && 'is-selected', onSelect && 'is-selectable')}
        >
            <span className="wpa-stat-label">{label}</span>
            <span className="wpa-stat-value" title={format(value)}>{(compact || format)(value)}</span>
            <span className="wpa-stat-meta">
                {change !== null ? (
                    <span className={cx('wpa-stat-delta', good === true && 'is-good', good === false && 'is-bad')}>
                        {direction === 'up' && <ArrowUpOutlined aria-label="Up" />}
                        {direction === 'down' && <ArrowDownOutlined aria-label="Down" />}
                        {direction === 'flat' ? '0%' : `${Math.abs(change).toFixed(1)}%`}
                    </span>
                ) : (
                    <span className="wpa-stat-delta">—</span>
                )}
                <span className="wpa-stat-previous">Previous: {format(previous)}</span>
            </span>
        </Tag>
    );
}
