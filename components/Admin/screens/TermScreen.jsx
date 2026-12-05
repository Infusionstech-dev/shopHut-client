'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, toPayload } from '../lib/api';
import { useAdmin, useDocumentTitle, useFetch, useQueryState, useUnsavedChanges } from '../lib/hooks';
import { CategoryOptions, invalidateLookup, useLookups } from '../lib/lookups';
import { ListScreen, useListScreen } from '../ui/ListTable';
import { AccessMessage, FieldError, Notice, NoticeArea, Spinner, useNotice } from '../ui/core';
import { ImageField } from '../ui/media';

/*
 * WordPress's taxonomy screens (Products > Categories): an "Add New" form beside
 * the list, and an edit page per item (?edit=<id>). Driven by a config:
 * { endpoint, lookup, perm: '<resource>' (as in 'categories.update'), singular, plural, title, fields, columns(...), views(counts), bulkActions(can) }
 * Field types: text, textarea, number, checkbox, image, parent, readonly.
 * A readonly field (the slug, which v2 makes itself) is shown on the edit page only and never sent.
 */

const editable = (fields) => fields.filter((field) => field.type !== 'readonly');

const emptyValues = (fields) =>
    Object.fromEntries(
        editable(fields).map((field) => [field.name, field.type === 'image' ? { path: null, file: null } : field.type === 'checkbox' ? field.default ?? true : field.default ?? ''])
    );

function buildPayload(fields, values, original) {
    const data = {};
    const files = {};
    editable(fields).forEach((field) => {
        const value = values[field.name];
        if (field.type === 'image') {
            if (value.file) files[field.name] = value.file;
            else if (original?.[field.name] && !value.path) data[field.name] = null;
        } else if (field.type === 'number') {
            data[field.name] = value === '' ? 0 : Number(value);
        } else if (field.type === 'parent') {
            // A record id as the API gave it: a string, never a number.
            data[field.name] = value || null;
        } else {
            data[field.name] = value;
        }
    });
    return toPayload(data, files);
}

function FieldInput({ field, value, onChange, categories, exclude, idPrefix }) {
    const id = `${idPrefix}-${field.name}`;
    switch (field.type) {
        case 'readonly':
            return <input id={id} type="text" size={40} className="code" value={value} readOnly />;
        case 'textarea':
            return <textarea id={id} rows={4} cols={40} value={value} maxLength={field.maxLength} onChange={(event) => onChange(event.target.value)} />;
        case 'number':
            return <input id={id} type="number" min="0" step="1" className="small-text" value={value} onChange={(event) => onChange(event.target.value)} />;
        case 'checkbox':
            return (
                <label htmlFor={id}>
                    <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} /> {field.checkboxLabel}
                </label>
            );
        case 'image':
            return <ImageField value={value} onChange={onChange} setLabel={field.setLabel || 'Upload image'} removeLabel="Remove image" previewSize="small" />;
        case 'parent':
            return (
                <select id={id} className="postform" value={value || ''} onChange={(event) => onChange(event.target.value)}>
                    <option value="">None</option>
                    <CategoryOptions categories={categories} topLevelOnly exclude={exclude} />
                </select>
            );
        default:
            return (
                <input
                    id={id}
                    type={field.inputType || 'text'}
                    size={40}
                    className={field.className || ''}
                    value={value}
                    maxLength={field.maxLength}
                    placeholder={field.placeholder}
                    aria-required={field.required || undefined}
                    onChange={(event) => onChange(event.target.value)}
                />
            );
    }
}

function AddForm({ config, onAdded }) {
    const [values, setValues] = useState(() => emptyValues(config.fields));
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const { categories } = useLookups(...(config.fields.some((field) => field.type === 'parent') ? ['categories'] : []));

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const body = await api.post(config.endpoint, buildPayload(config.fields, values));
            setValues(emptyValues(config.fields));
            onAdded(body.data);
        } catch (failure) {
            setError(failure);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="form-wrap">
            <h2>Add New {config.singularTitle}</h2>
            <form id="addtag" onSubmit={submit}>
                {editable(config.fields).map((field) => (
                    <div key={field.name} className={`form-field term-${field.name}-wrap ${field.required ? 'form-required' : ''}`}>
                        {field.type !== 'checkbox' && <label htmlFor={`tag-${field.name}`}>{field.label}</label>}
                        {field.type === 'checkbox' && <span className="label-like">{field.label}</span>}
                        <FieldInput
                            field={field}
                            value={values[field.name]}
                            onChange={(value) => setValues((state) => ({ ...state, [field.name]: value }))}
                            categories={categories || []}
                            idPrefix="tag"
                        />
                        <FieldError error={error} field={field.name} />
                        {field.help && <p id={`${field.name}-description`}>{field.help}</p>}
                    </div>
                ))}
                {error && !Object.keys(error.errors || {}).length && <Notice type="error" inline><p>{error.message}</p></Notice>}
                <p className="submit">
                    <input type="submit" className="button button-primary" value={`Add New ${config.singularTitle}`} disabled={busy} />
                    {busy && <span className="spinner is-active" />}
                </p>
            </form>
        </div>
    );
}

function TermList({ config }) {
    useDocumentTitle(config.title);
    const { can } = useAdmin();
    const list = useListScreen({ endpoint: config.endpoint, screen: config.endpoint, defaultPerPage: config.perPage || 20 });
    const { notify, reload, counts } = list;
    const canAdd = can(`${config.perm}.create`);
    const canChange = can(`${config.perm}.update`);
    const canDelete = can(`${config.perm}.delete`);

    const remove = async (item) => {
        if (!window.confirm(`You are about to permanently delete “${item[config.labelField || 'title']}”. This cannot be undone.`)) return;
        try {
            await api.delete(`${config.endpoint}/${item.id}`);
            invalidateLookup(config.lookup);
            notify('success', `${config.singularTitle} deleted.`);
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const patch = async (item, data, message) => {
        try {
            await api.patch(`${config.endpoint}/${item.id}`, data);
            invalidateLookup(config.lookup);
            if (message) notify('success', message);
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const rowActions = (item) => [
        canChange && { label: 'Edit', href: `${config.listHref}?edit=${item.id}`, className: 'edit' },
        canDelete && { label: 'Delete', onClick: () => remove(item), className: 'delete' },
        config.viewUrl && item.isActive !== false && { label: 'View', href: config.viewUrl(item), external: true, className: 'view' },
    ];

    return (
        <ListScreen
            list={list}
            title={config.title}
            views={config.views?.(counts)}
            searchLabel={`Search ${config.pluralTitle}`}
            bulkActions={[
                ...(canChange ? config.bulkActions || [] : []),
                ...(canDelete ? [{ value: 'delete', label: 'Delete', confirm: `You are about to permanently delete the selected ${config.plural}. This cannot be undone.` }] : []),
            ]}
            columns={config.columns({ patch, canChange })}
            emptyMessage={`No ${config.plural} found.`}
            tableProps={{ rowActions, rowClassName: (item) => (item.isActive === false ? 'status-draft' : '') }}
            aside={
                canAdd ? (
                    <AddForm
                        config={config}
                        onAdded={(item) => {
                            invalidateLookup(config.lookup);
                            notify('success', `${config.singularTitle} “${item[config.labelField || 'title']}” added.`);
                            reload();
                        }}
                    />
                ) : (
                    <p className="description">You can view {config.plural} but not add them.</p>
                )
            }
        >
            {config.intro && <p className="wpa-screen-intro">{config.intro}</p>}
        </ListScreen>
    );
}

function TermEdit({ config, id }) {
    const router = useRouter();
    const { can } = useAdmin();
    const { data: item, error: loadError } = useFetch(() => api.get(`${config.endpoint}/${id}`), [id]);
    const { categories } = useLookups(...(config.fields.some((field) => field.type === 'parent') ? ['categories'] : []));
    const [values, setValues] = useState(null);
    const [initial, setInitial] = useState(null);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [notice, notify, clearNotice] = useNotice();
    useDocumentTitle(`Edit ${config.singularTitle}`);

    const load = (record) => {
        const next = Object.fromEntries(
            config.fields.map((field) => [
                field.name,
                field.type === 'image' ? { path: record[field.name], file: null } : record[field.name] ?? '',
            ])
        );
        setValues(next);
        setInitial(JSON.stringify(next));
    };
    useEffect(() => {
        if (item) load(item);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item]);

    const dirty = values && initial !== JSON.stringify(values);
    useUnsavedChanges(Boolean(dirty));

    if (loadError && !item) return <AccessMessage title={`Edit ${config.singularTitle}`} message={loadError.message} />;
    if (!values) return <div className="wrap"><h1>Edit {config.singularTitle}</h1><Spinner label="Loading…" /></div>;

    const canChange = can(`${config.perm}.update`);

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const body = await api.patch(`${config.endpoint}/${id}`, buildPayload(config.fields, values, item));
            invalidateLookup(config.lookup);
            load(body.data);
            notify('success', `${config.singularTitle} updated.`);
        } catch (failure) {
            setError(failure);
            notify('error', failure.message);
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!window.confirm(`You are about to permanently delete “${item[config.labelField || 'title']}”. This cannot be undone.`)) return;
        try {
            await api.delete(`${config.endpoint}/${id}`);
            invalidateLookup(config.lookup);
            setInitial(JSON.stringify(values));
            router.push(config.listHref);
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    return (
        <div className="wrap">
            <h1>Edit {config.singularTitle}</h1>
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            {notice?.type === 'success' && (
                <p className="wpa-after-notice"><Link href={config.listHref}>← Go to {config.pluralTitle}</Link></p>
            )}
            <form id="edittag" className="validate" onSubmit={submit}>
                <table className="form-table" role="presentation">
                    <tbody>
                        {config.fields.map((field) => (
                            <tr key={field.name} className={`form-field term-${field.name}-wrap ${field.required ? 'form-required' : ''}`}>
                                <th scope="row">
                                    <label htmlFor={`edit-${field.name}`}>{field.label}</label>
                                </th>
                                <td>
                                    <FieldInput
                                        field={field}
                                        value={values[field.name]}
                                        onChange={(value) => setValues((state) => ({ ...state, [field.name]: value }))}
                                        categories={categories || []}
                                        exclude={id}
                                        idPrefix="edit"
                                    />
                                    <FieldError error={error} field={field.name} />
                                    {field.help && <p className="description">{field.help}</p>}
                                </td>
                            </tr>
                        ))}
                        {config.editInfo && (
                            <tr>
                                <th scope="row">Details</th>
                                <td>{config.editInfo(item)}</td>
                            </tr>
                        )}
                    </tbody>
                </table>
                <div className="edit-tag-actions">
                    <input type="submit" className="button button-primary" value="Update" disabled={busy || !canChange} />
                    {busy && <span className="spinner is-active" />}
                    {can(`${config.perm}.delete`) && (
                        <span id="delete-link">
                            <button type="button" className="button-link delete" onClick={remove}>Delete</button>
                        </span>
                    )}
                </div>
            </form>
        </div>
    );
}

export default function TermScreen({ config }) {
    const [query] = useQueryState();
    if (query.edit) return <TermEdit config={config} id={query.edit} />;
    return <TermList config={config} />;
}
