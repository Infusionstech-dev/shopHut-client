'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import { numberFormat, plural } from '../lib/format';
import { useFetch, useQueryState, useStoredState } from '../lib/hooks';
import { Notice, NoticeArea, PageHeader, cx, useNotice } from './core';

/**
 * State for a WordPress-style list screen. The table's state lives in the URL
 * (?status=draft&s=shirt&orderby=title&order=asc&paged=2), as in WordPress,
 * so filters survive reloads and the Back button works.
 *
 * `filterKeys` are further query keys passed through to the API (category, stock...).
 */
export function useListScreen({ endpoint, screen, filterKeys = [], defaultPerPage = 20, defaults = {} }) {
    const [query, setQuery] = useQueryState();
    const [options, setOptions] = useStoredState(`screen:${screen}`, { perPage: defaultPerPage, hidden: [] });
    const [notice, notify, clearNotice] = useNotice();
    const [selected, setSelected] = useState([]);

    const params = useMemo(() => {
        const result = {
            ...defaults,
            page: query.paged,
            // At most 100 a page in v2 (Django allowed 200).
            limit: Math.min(Number(options.perPage) || defaultPerPage, 100),
            search: query.s,
            status: query.status,
            orderby: query.orderby,
            order: query.order,
        };
        filterKeys.forEach((key) => {
            if (query[key] !== undefined) result[key] = query[key];
        });
        ['orderby', 'order', 'status'].forEach((key) => {
            if (result[key] === undefined && defaults[key] !== undefined) result[key] = defaults[key];
        });
        return Object.fromEntries(Object.entries(result).filter(([, value]) => value !== undefined && value !== ''));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, options.perPage, filterKeys.join()]);

    const paramsKey = JSON.stringify(params);
    // { rows, meta }: meta is { page, limit, total, totalPages, counts }.
    const result = useFetch(() => api.page(endpoint, params), [endpoint, paramsKey]);

    useEffect(() => setSelected([]), [paramsKey]);

    // The page number resets whenever a filter changes.
    const setFilters = (changes) => setQuery({ ...changes, paged: undefined });

    return {
        endpoint,
        query,
        setQuery,
        setFilters,
        params,
        options,
        setOptions,
        notice,
        notify,
        clearNotice,
        selected,
        setSelected,
        // For <Pagination>: the page shown, the number of pages and of rows.
        page: result.data?.meta
            ? { total: result.data.meta.total, currentPage: result.data.meta.page, lastPage: result.data.meta.totalPages }
            : null,
        rows: result.data?.rows || [],
        counts: result.data?.meta?.counts || {},
        // The whole meta, for screens with extras of their own (the orders' months).
        meta: result.data?.meta || null,
        loading: result.loading,
        error: result.error,
        reload: result.reload,
        setData: result.setData,
    };
}

export function StatusLinks({ views, current = '', onSelect }) {
    const shown = views.filter((view) => !view.key || view.key === current || view.count === undefined || view.count > 0);
    return (
        <ul className="subsubsub">
            {shown.map((view, index) => (
                <li key={view.key || 'all'} className={view.key || 'all'}>
                    <a
                        href="#"
                        className={current === view.key ? 'current' : ''}
                        aria-current={current === view.key ? 'page' : undefined}
                        onClick={(event) => {
                            event.preventDefault();
                            onSelect(view.key);
                        }}
                    >
                        {view.label} {view.count !== undefined && <span className="count">({numberFormat(view.count)})</span>}
                    </a>
                    {index < shown.length - 1 && ' |'}
                </li>
            ))}
        </ul>
    );
}

export function SearchBox({ value, onSearch, label = 'Search', id = 'post-search-input' }) {
    const [term, setTerm] = useState(value || '');
    useEffect(() => setTerm(value || ''), [value]);
    return (
        <form
            className="search-box"
            role="search"
            onSubmit={(event) => {
                event.preventDefault();
                onSearch(term.trim());
            }}
        >
            <label className="screen-reader-text" htmlFor={id}>{label}:</label>
            <input type="search" id={id} value={term} onChange={(event) => setTerm(event.target.value)} />
            <input type="submit" className="button" value={label} />
        </form>
    );
}

export function BulkActions({ actions, onApply, position = 'top' }) {
    const [value, setValue] = useState('');
    if (!actions?.length) return null;
    const id = `bulk-action-selector-${position}`;
    return (
        <div className="alignleft actions bulkactions">
            <label htmlFor={id} className="screen-reader-text">Select bulk action</label>
            <select id={id} value={value} onChange={(event) => setValue(event.target.value)}>
                <option value="">Bulk actions</option>
                {actions.map((action) =>
                    action.options ? (
                        <optgroup key={action.label} label={action.label}>
                            {action.options.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </optgroup>
                    ) : (
                        <option key={action.value} value={action.value}>{action.label}</option>
                    )
                )}
            </select>
            <button
                type="button"
                className="button action"
                onClick={() => {
                    if (value) onApply(value);
                }}
            >
                Apply
            </button>
        </div>
    );
}

export function Pagination({ page, onPage }) {
    const current = page?.currentPage || 1;
    const last = page?.lastPage || 1;
    const [input, setInput] = useState(String(current));
    useEffect(() => setInput(String(current)), [current]);
    if (!page) return null;

    const nav = (target, label, symbol, disabled) =>
        disabled ? (
            <span className="tablenav-pages-navspan button disabled" aria-hidden="true">{symbol}</span>
        ) : (
            <button type="button" className="button" onClick={() => onPage(target)}>
                <span className="screen-reader-text">{label}</span>
                <span aria-hidden="true">{symbol}</span>
            </button>
        );

    return (
        <div className={cx('tablenav-pages', last <= 1 && 'one-page')}>
            <span className="displaying-num">{plural(page.total, 'item')}</span>
            {last > 1 && (
                <span className="pagination-links">
                    {nav(1, 'First page', '«', current <= 1)} {nav(current - 1, 'Previous page', '‹', current <= 1)}{' '}
                    <span className="paging-input">
                        <label htmlFor="current-page-selector" className="screen-reader-text">Current Page</label>
                        <input
                            className="current-page"
                            id="current-page-selector"
                            type="text"
                            inputMode="numeric"
                            value={input}
                            size={String(last).length}
                            onChange={(event) => setInput(event.target.value.replace(/\D/g, ''))}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    onPage(Math.min(Math.max(Number(input) || 1, 1), last));
                                }
                            }}
                        />
                        <span className="tablenav-paging-text"> of <span className="total-pages">{last}</span></span>
                    </span>{' '}
                    {nav(current + 1, 'Next page', '›', current >= last)} {nav(last, 'Last page', '»', current >= last)}
                </span>
            )}
        </div>
    );
}

function RowActions({ actions }) {
    const list = actions.filter(Boolean);
    if (!list.length) return null;
    return (
        <div className="row-actions">
            {list.map((action, index) => (
                <span key={action.label} className={action.className}>
                    {action.href ? (
                        action.external ? (
                            <a href={action.href} target="_blank" rel="noopener noreferrer">{action.label}</a>
                        ) : action.plain ? (
                            <a href={action.href}>{action.label}</a>
                        ) : (
                            <Link href={action.href}>{action.label}</Link>
                        )
                    ) : action.onClick ? (
                        <button type="button" className="button-link" onClick={action.onClick}>{action.label}</button>
                    ) : (
                        action.label
                    )}
                    {index < list.length - 1 && ' | '}
                </span>
            ))}
        </div>
    );
}

/**
 * The table itself. Columns: {key, label, title?, primary?, sortable? (orderby
 * value), firstOrder?, width?, render?(row), hideable?}.
 */
export function ListTable({
    columns,
    rows,
    rowKey = 'id',
    selectable = false,
    selected = [],
    onSelect,
    orderby,
    order,
    onSort,
    rowActions,
    rowClassName,
    renderRow,
    emptyMessage = 'No items found.',
    loading = false,
    hidden = [],
    fixed = true,
}) {
    const visible = columns.filter((column) => !hidden.includes(column.key));
    const [expanded, setExpanded] = useState({});
    const ids = rows.map((row) => row[rowKey]);
    const allChecked = ids.length > 0 && ids.every((id) => selected.includes(id));
    const span = visible.length + (selectable ? 1 : 0);

    const header = (position) => (
        <tr>
            {selectable && (
                <td className="manage-column column-cb check-column">
                    <input
                        id={`cb-select-all-${position}`}
                        type="checkbox"
                        checked={allChecked}
                        onChange={(event) => onSelect(event.target.checked ? ids : [])}
                    />
                    <label htmlFor={`cb-select-all-${position}`}><span className="screen-reader-text">Select All</span></label>
                </td>
            )}
            {visible.map((column) => {
                const sorted = column.sortable && orderby === column.sortable;
                const next = sorted ? (order === 'asc' ? 'desc' : 'asc') : column.firstOrder || 'asc';
                return (
                    <th
                        key={column.key}
                        scope="col"
                        className={cx(
                            'manage-column',
                            `column-${column.key}`,
                            column.primary && 'column-primary',
                            column.sortable && (sorted ? `sorted ${order === 'asc' ? 'asc' : 'desc'}` : `sortable ${next === 'asc' ? 'desc' : 'asc'}`)
                        )}
                        style={column.width ? { width: column.width } : undefined}
                        aria-sort={sorted ? (order === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                        {column.sortable ? (
                            <a
                                href="#"
                                onClick={(event) => {
                                    event.preventDefault();
                                    onSort(column.sortable, next);
                                }}
                            >
                                <span>{column.label}</span>
                                <span className="sorting-indicators">
                                    <span className="sorting-indicator asc" aria-hidden="true" />
                                    <span className="sorting-indicator desc" aria-hidden="true" />
                                </span>
                            </a>
                        ) : (
                            column.label
                        )}
                    </th>
                );
            })}
        </tr>
    );

    return (
        <table className={cx('wp-list-table widefat striped table-view-list', fixed && 'fixed', loading && 'is-loading')}>
            <thead>{header('top')}</thead>
            <tbody id="the-list">
                {rows.length === 0 ? (
                    <tr className="no-items">
                        <td className="colspanchange" colSpan={span}>{loading ? 'Loading…' : emptyMessage}</td>
                    </tr>
                ) : (
                    rows.map((row) => {
                        const id = row[rowKey];
                        const override = renderRow?.(row, span);
                        if (override) return <React.Fragment key={id}>{override}</React.Fragment>;
                        const isSelected = selected.includes(id);
                        return (
                            <tr key={id} className={cx(rowClassName?.(row), expanded[id] && 'is-expanded', isSelected && 'is-selected')}>
                                {selectable && (
                                    <th scope="row" className="check-column">
                                        <input
                                            id={`cb-select-${id}`}
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={(event) =>
                                                onSelect(event.target.checked ? [...selected, id] : selected.filter((value) => value !== id))
                                            }
                                        />
                                        <label htmlFor={`cb-select-${id}`}><span className="screen-reader-text">Select item {id}</span></label>
                                    </th>
                                )}
                                {visible.map((column) => (
                                    <td
                                        key={column.key}
                                        className={cx(`column-${column.key}`, column.primary && 'column-primary has-row-actions', column.className)}
                                        data-colname={column.title || (typeof column.label === 'string' ? column.label : column.key)}
                                    >
                                        {column.render ? column.render(row) : row[column.key]}
                                        {column.primary && rowActions && <RowActions actions={rowActions(row)} />}
                                        {column.primary && (
                                            <button
                                                type="button"
                                                className="toggle-row"
                                                onClick={() => setExpanded((state) => ({ ...state, [id]: !state[id] }))}
                                            >
                                                <span className="screen-reader-text">Show more details</span>
                                            </button>
                                        )}
                                    </td>
                                ))}
                            </tr>
                        );
                    })
                )}
            </tbody>
            <tfoot>{header('bottom')}</tfoot>
        </table>
    );
}

/** "Screen Options": visible columns and items per page, remembered per browser. */
export function ScreenOptions({ columns, options, onChange }) {
    const [open, setOpen] = useState(false);
    const [perPage, setPerPage] = useState(String(options.perPage));
    useEffect(() => setPerPage(String(options.perPage)), [options.perPage]);
    const hideable = (columns || []).filter((column) => !column.primary && column.hideable !== false);

    return (
        <>
            {open && (
                <div id="screen-meta">
                    <div id="screen-options-wrap">
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                onChange({ ...options, perPage: Math.min(Math.max(Number(perPage) || 20, 1), 100) });
                                setOpen(false);
                            }}
                        >
                            {hideable.length > 0 && (
                                <fieldset className="metabox-prefs">
                                    <legend>Columns</legend>
                                    {hideable.map((column) => (
                                        <label key={column.key}>
                                            <input
                                                type="checkbox"
                                                checked={!options.hidden.includes(column.key)}
                                                onChange={(event) =>
                                                    onChange({
                                                        ...options,
                                                        hidden: event.target.checked
                                                            ? options.hidden.filter((key) => key !== column.key)
                                                            : [...options.hidden, column.key],
                                                    })
                                                }
                                            />
                                            {column.title || column.label}
                                        </label>
                                    ))}
                                </fieldset>
                            )}
                            <fieldset className="screen-options">
                                <legend>Pagination</legend>
                                <label htmlFor="edit_per_page">Number of items per page:</label>
                                <input
                                    type="number"
                                    step="1"
                                    min="1"
                                    max="100"
                                    className="screen-per-page"
                                    id="edit_per_page"
                                    value={perPage}
                                    onChange={(event) => setPerPage(event.target.value)}
                                />
                            </fieldset>
                            <p className="submit">
                                <input type="submit" className="button button-primary" value="Apply" />
                            </p>
                        </form>
                    </div>
                </div>
            )}
            <div id="screen-meta-links">
                <div id="screen-options-link-wrap" className="screen-meta-toggle">
                    <button
                        type="button"
                        id="show-settings-link"
                        className={cx('button show-settings', open && 'screen-meta-active')}
                        aria-expanded={open}
                        onClick={() => setOpen((value) => !value)}
                    >
                        Screen Options
                    </button>
                </div>
            </div>
        </>
    );
}

/**
 * A complete WordPress list screen: heading, notices, status links, search,
 * bulk actions, filters, pagination and the table. With `aside`, the table
 * sits on the right of a form, as on the Categories screen.
 */
export function ListScreen({
    list,
    title,
    action,
    views,
    searchLabel,
    bulkActions,
    onBulk,
    filters,
    columns,
    tableProps = {},
    aside,
    beforeTable,
    children,
    emptyMessage,
    screenOptions = true,
    viewParam = 'status',
}) {
    const { query, setQuery, setFilters, notify } = list;

    const applyBulk = async (value) => {
        const flat = (bulkActions || []).flatMap((item) => item.options || [item]);
        const definition = flat.find((item) => item.value === value);
        if (!list.selected.length) {
            window.alert('Please select at least one item to perform this action on.');
            return;
        }
        if (definition?.confirm && !window.confirm(definition.confirm)) return;
        if (definition?.handler) {
            definition.handler(list.selected);
            return;
        }
        try {
            const body = onBulk
                ? await onBulk(value, list.selected)
                : await api.post(`${list.endpoint}/bulk`, { action: value, ids: list.selected });
            if (body?.message) notify('success', body.message);
            list.setSelected([]);
            list.reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const tablenav = (position) => (
        <div className={`tablenav ${position}`}>
            <BulkActions actions={bulkActions} onApply={applyBulk} position={position} />
            {position === 'top' && filters && <div className="alignleft actions">{filters}</div>}
            <Pagination page={list.page} onPage={(page) => setQuery({ paged: page > 1 ? page : undefined })} />
            <br className="clear" />
        </div>
    );

    const table = (
        <>
            {tablenav('top')}
            <ListTable
                columns={columns}
                rows={list.rows}
                selectable={Boolean(bulkActions?.length)}
                selected={list.selected}
                onSelect={list.setSelected}
                orderby={list.params.orderby}
                order={list.params.order}
                onSort={(orderby, order) => setQuery({ orderby, order, paged: undefined })}
                loading={list.loading}
                hidden={list.options.hidden}
                emptyMessage={emptyMessage}
                {...tableProps}
            />
            {tablenav('bottom')}
        </>
    );

    return (
        <>
            {screenOptions && <ScreenOptions columns={columns} options={list.options} onChange={list.setOptions} />}
            <div className="wrap">
                <PageHeader
                    title={title}
                    action={action}
                    subtitle={query.s ? <>Search results for: <strong>{query.s}</strong></> : null}
                />
                <NoticeArea notice={list.notice} onDismiss={list.clearNotice} />
                {list.error && (
                    <Notice type="error">
                        <p>{list.error.message}</p>
                    </Notice>
                )}
                {children}
                {views && (
                    <StatusLinks views={views} current={query[viewParam] || ''} onSelect={(value) => setFilters({ [viewParam]: value })} />
                )}
                {searchLabel && <SearchBox value={query.s} label={searchLabel} onSearch={(s) => setFilters({ s })} />}
                {beforeTable}
                {aside ? (
                    <div id="col-container" className="wp-clearfix">
                        <div id="col-left">
                            <div className="col-wrap">{aside}</div>
                        </div>
                        <div id="col-right">
                            <div className="col-wrap">{table}</div>
                        </div>
                    </div>
                ) : (
                    table
                )}
            </div>
        </>
    );
}
