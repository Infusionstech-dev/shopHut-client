'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import { api } from '../lib/api';
import { dateTime, initials, listDate, money, numberFormat } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch, useQueryState, useUnsavedChanges } from '../lib/hooks';
import { ListScreen, useListScreen } from '../ui/ListTable';
import { AccessMessage, FieldError, Notice, NoticeArea, Spinner, useNotice } from '../ui/core';

// v2's four roles (docs/ROLES.md). Only an owner may change staff accounts or give a staff role.
const ROLE_LABELS = { owner: 'Owner', manager: 'Manager', staff: 'Staff', customer: 'Customer' };

function Avatar({ name, size = 32 }) {
    return (
        <span className="wpa-avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }} aria-hidden="true">
            {initials(name)}
        </span>
    );
}

export const Users = () => {
    useDocumentTitle('Users');
    const { can, user: me } = useAdmin();
    const list = useListScreen({ endpoint: 'users', screen: 'users', filterKeys: ['role'] });
    const { counts, notify, reload } = list;
    const canChange = can('users.update');
    const canDelete = can('users.delete');

    const remove = async (user) => {
        if (!window.confirm(`You are about to permanently delete the account ${user.email}. Their orders are kept. This cannot be undone.`)) return;
        try {
            await api.delete(`users/${user.id}`);
            notify('success', 'User deleted. Their orders are kept.');
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    // Only an owner changes staff accounts (the API refuses it too).
    const isOwner = me.role === 'owner';
    const mayEdit = (user) => canChange && (isOwner || user.role === 'customer') && user.id !== me.id;

    const columns = [
        {
            key: 'username',
            label: 'Email',
            primary: true,
            sortable: 'email',
            render: (user) => (
                <span className="wpa-user-cell">
                    <Avatar name={user.name || user.email} />
                    <strong>
                        {user.id === me.id ? (
                            <Link href="/admin/profile">{user.email}</Link>
                        ) : mayEdit(user) ? (
                            <Link href={`/admin/users/edit?id=${user.id}`}>{user.email}</Link>
                        ) : (
                            user.email
                        )}
                        {!user.isActive && <span className="post-state"> — Blocked</span>}
                    </strong>
                </span>
            ),
        },
        { key: 'name', label: 'Name', sortable: 'name', render: (user) => user.name || <span className="na">—</span> },
        { key: 'role', label: 'Role', render: (user) => ROLE_LABELS[user.role] },
        {
            key: 'orders',
            label: 'Orders',
            sortable: 'orders',
            firstOrder: 'desc',
            width: 90,
            render: (user) => (user.orderCount ? <Link href={`/admin/orders?customer=${user.id}`}>{numberFormat(user.orderCount)}</Link> : '0'),
        },
        { key: 'spent', label: 'Total spend', sortable: 'spent', firstOrder: 'desc', render: (user) => money(user.totalSpent) },
        { key: 'registered', label: 'Registered', sortable: 'registered', firstOrder: 'desc', render: (user) => listDate(user.createdAt) },
    ];

    const roleOptions = (isOwner ? ['customer', 'staff', 'manager', 'owner'] : ['customer']).map((role) => ({
        value: `role_${role}`,
        label: `Change role to ${ROLE_LABELS[role].toLowerCase()}`,
    }));

    return (
        <ListScreen
            list={list}
            title="Users"
            action={can('users.create') ? { label: 'Add New User', href: '/admin/users/new' } : null}
            viewParam="role"
            views={[
                { key: '', label: 'All', count: counts.all },
                { key: 'owner', label: 'Owner', count: counts.owner },
                { key: 'manager', label: 'Manager', count: counts.manager },
                { key: 'staff', label: 'Staff', count: counts.staff },
                { key: 'customer', label: 'Customer', count: counts.customer },
            ]}
            searchLabel="Search Users"
            bulkActions={[
                ...(canDelete ? [{ value: 'delete', label: 'Delete', confirm: 'You are about to permanently delete the selected accounts. Their orders are kept. This cannot be undone.' }] : []),
                ...(canChange ? [{ value: 'deactivate', label: 'Block (cannot sign in)' }, { value: 'activate', label: 'Unblock' }] : []),
                ...(canChange ? [{ label: 'Change role to…', options: roleOptions }] : []),
            ]}
            columns={columns}
            emptyMessage="No users found."
            tableProps={{
                rowClassName: (user) => (user.isActive ? '' : 'status-draft'),
                rowActions: (user) => [
                    user.id === me.id && { label: 'Profile', href: '/admin/profile', className: 'edit' },
                    mayEdit(user) && { label: 'Edit', href: `/admin/users/edit?id=${user.id}`, className: 'edit' },
                    canDelete && user.id !== me.id && (isOwner || user.role === 'customer') && { label: 'Delete', onClick: () => remove(user), className: 'delete' },
                    user.orderCount > 0 && { label: 'View orders', href: `/admin/orders?customer=${user.id}`, className: 'view' },
                ],
            }}
        />
    );
};

function generatePassword() {
    const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%^&*';
    const bytes = new Uint32Array(18);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join('');
}

function strength(password) {
    if (!password) return null;
    let score = 0;
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    if (password.length < 8) return { key: 'short', label: 'Very weak' };
    if (score <= 2) return { key: 'bad', label: 'Weak' };
    if (score === 3) return { key: 'good', label: 'Medium' };
    return { key: 'strong', label: 'Strong' };
}

function PasswordField({ value, onChange, open, setOpen, label = 'Set New Password', error }) {
    const [visible, setVisible] = useState(true);
    const meter = strength(value);
    if (!open) {
        return (
            <button
                type="button"
                className="button wp-generate-pw"
                onClick={() => {
                    setOpen(true);
                    onChange(generatePassword());
                }}
            >
                {label}
            </button>
        );
    }
    return (
        <div className="wp-pwd">
            <span className="password-input-wrapper">
                <input type={visible ? 'text' : 'password'} id="pass1" className="regular-text strong" autoComplete="new-password" spellCheck={false} value={value} onChange={(event) => onChange(event.target.value)} />
                {meter && <span id="pass-strength-result" className={meter.key}>{meter.label}</span>}
            </span>
            <button type="button" className="button wp-hide-pw" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Hide password' : 'Show password'}>
                {visible ? <EyeInvisibleOutlined /> : <EyeOutlined />} {visible ? 'Hide' : 'Show'}
            </button>
            <button
                type="button"
                className="button wp-cancel-pw"
                onClick={() => {
                    setOpen(false);
                    onChange('');
                }}
            >
                Cancel
            </button>
            <FieldError error={error} field="password" />
            <FieldError error={error} field="newPassword" />
            <p className="description">At least 8 characters, not too common, and not all numbers.</p>
        </div>
    );
}

/** Add New User, Edit User and Profile (mode: 'new' | 'edit' | 'profile'). */
export const UserEdit = ({ mode }) => {
    const router = useRouter();
    const [query] = useQueryState();
    const { can, user: me, meta, refreshUser } = useAdmin();
    const id = mode === 'edit' ? query.id : null;
    const isProfile = mode === 'profile';
    const isNew = mode === 'new';
    const { data: account, error: loadError, setData } = useFetch(
        () => (isProfile ? api.get('profile') : id ? api.get(`users/${id}`) : Promise.resolve(null)),
        [mode, id]
    );
    const blank = { email: '', name: '', role: 'customer', isActive: true };
    const [form, setForm] = useState(isNew ? blank : null);
    const [initial, setInitial] = useState(isNew ? JSON.stringify(blank) : null);
    const [password, setPassword] = useState('');
    const [passwordOpen, setPasswordOpen] = useState(isNew);
    const [currentPassword, setCurrentPassword] = useState('');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [notice, notify, clearNotice] = useNotice();
    useDocumentTitle(isProfile ? 'Profile' : isNew ? 'Add New User' : 'Edit User');

    useEffect(() => {
        if (isNew) setPassword(generatePassword());
    }, [isNew]);

    useEffect(() => {
        if (account) {
            const next = { email: account.email, name: account.name || '', role: account.role, isActive: account.isActive ?? true };
            setForm(next);
            setInitial(JSON.stringify(next));
        }
    }, [account]);
    useUnsavedChanges(Boolean(form && (JSON.stringify(form) !== initial || (passwordOpen && password && !isNew)) && !busy));

    // Your own account is edited on the Profile screen, as in WordPress.
    const editingSelf = mode === 'edit' && Boolean(id) && String(id) === String(me.id);
    useEffect(() => {
        if (editingSelf) router.replace('/admin/profile');
    }, [editingSelf, router]);

    if (mode === 'edit' && !id) return <AccessMessage title="Edit User" message="No user was selected." />;
    if (editingSelf) return null;
    if (loadError && !account) return <AccessMessage title={isProfile ? 'Profile' : 'Edit User'} message={loadError.message} />;
    if (!form) return <div className="wrap"><h1>{isProfile ? 'Profile' : 'Edit User'}</h1><Spinner /></div>;

    const set = (field) => (event) => setForm({ ...form, [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value });
    // Only an owner gives roles; a manager's accounts stay customers.
    const canSetRole = !isProfile && me.role === 'owner';
    const emailChanged = isProfile && form.email !== account.email;

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            if (isProfile) {
                const body = await api.patch('profile', {
                    name: form.name,
                    email: form.email,
                    ...(passwordOpen && password ? { newPassword: password } : {}),
                    ...(currentPassword ? { currentPassword } : {}),
                });
                setData(body.data);
                setPassword('');
                setPasswordOpen(false);
                setCurrentPassword('');
                refreshUser();
                notify('success', 'Profile updated.');
            } else {
                const data = { email: form.email, name: form.name, isActive: form.isActive, ...(canSetRole ? { role: form.role } : {}) };
                if (passwordOpen && password) data.password = password;
                if (isNew) {
                    const body = await api.post('users', data);
                    setInitial(JSON.stringify(form));
                    router.replace(`/admin/users/edit?id=${body.data.id}&message=created`);
                    return;
                }
                const body = await api.patch(`users/${id}`, data);
                setData(body.data);
                setPassword('');
                setPasswordOpen(false);
                notify('success', data.password ? 'User updated. They have been signed out everywhere and must use the new password.' : 'User updated.');
            }
        } catch (failure) {
            setError(failure);
            notify('error', failure.message);
        } finally {
            setBusy(false);
        }
    };

    const logoutEverywhere = async () => {
        try {
            const body = isProfile ? await api.post('profile/logout-others') : await api.post(`users/${id}/logout-everywhere`);
            notify('success', body.message);
            if (isProfile) setData({ ...account, otherSessions: 0 });
        } catch (failure) {
            notify('error', failure.message);
        }
    };

    const title = isProfile ? 'Profile' : isNew ? 'Add New User' : `Edit User ${account?.name || account?.email || ''}`;

    return (
        <div className="wrap" id="profile-page">
            <h1 className="wp-heading-inline">{title}</h1>
            {mode === 'edit' && can('users.create') && <Link className="page-title-action" href="/admin/users/new">Add New User</Link>}
            <hr className="wp-header-end" />
            <NoticeArea notice={notice} onDismiss={clearNotice} />
            {!notice && query.message === 'created' && <Notice type="success"><p>New user created.</p></Notice>}
            {isNew && <p className="wpa-screen-intro">Create a brand new account. Customers can also sign up on the shop themselves.</p>}

            <form id={isNew ? 'createuser' : 'your-profile'} onSubmit={submit} noValidate>
                <h2>Name</h2>
                <table className="form-table" role="presentation">
                    <tbody>
                        <tr className="user-email-wrap form-required">
                            <th><label htmlFor="email">Email <span className="description">(required)</span></label></th>
                            <td>
                                <input type="email" id="email" className="regular-text ltr" autoComplete="off" value={form.email} onChange={set('email')} />
                                <FieldError error={error} field="email" />
                                {!isNew && <p className="description">The email is also the login.</p>}
                            </td>
                        </tr>
                        <tr className="user-display-name-wrap">
                            <th><label htmlFor="display_name">Name</label></th>
                            <td>
                                <input type="text" id="display_name" className="regular-text" maxLength={150} value={form.name} onChange={set('name')} />
                                <FieldError error={error} field="name" />
                            </td>
                        </tr>
                    </tbody>
                </table>

                <h2>{isNew ? 'Account' : 'Account Management'}</h2>
                <table className="form-table" role="presentation">
                    <tbody>
                        <tr className="user-pass1-wrap">
                            <th><label htmlFor="pass1">{isNew ? 'Password' : 'New Password'}</label></th>
                            <td>
                                <PasswordField value={password} onChange={setPassword} open={passwordOpen} setOpen={setPasswordOpen} error={error} />
                                {!isNew && !isProfile && passwordOpen && <p className="description">Saving signs the user out on every device.</p>}
                                {/* PasswordField shows the error while it is open. */}
                                {isNew && !passwordOpen && <FieldError error={error} field="password" />}
                            </td>
                        </tr>
                        {isProfile && (passwordOpen || emailChanged) && (
                            <tr>
                                <th><label htmlFor="current_pass">Current Password</label></th>
                                <td>
                                    <input type="password" id="current_pass" className="regular-text" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
                                    <FieldError error={error} field="currentPassword" />
                                    <p className="description">Needed to change your email or password.</p>
                                </td>
                            </tr>
                        )}
                        {!isNew && (
                            <tr className="user-sessions-wrap">
                                <th>Sessions</th>
                                <td>
                                    <button type="button" className="button" onClick={logoutEverywhere}>
                                        {isProfile ? 'Log Out Everywhere Else' : 'Log Out Everywhere'}
                                    </button>
                                    <p className="description">
                                        {isProfile
                                            ? account.otherSessions
                                                ? `You are signed in on ${account.otherSessions} other device(s). This signs them out; this session stays.`
                                                : 'You are only signed in here.'
                                            : 'Sign this account out of the shop and the admin on every device.'}
                                    </p>
                                </td>
                            </tr>
                        )}
                        {canSetRole && (
                            <tr className="user-role-wrap">
                                <th><label htmlFor="role">Role</label></th>
                                <td>
                                    <select id="role" value={form.role} onChange={set('role')}>
                                        {meta.roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
                                    </select>
                                    <p className="description">
                                        Owners can do everything. Managers run the store (products, orders, content and customer accounts) but
                                        cannot change staff accounts. Staff handle orders and messages. Customers cannot open the admin.
                                    </p>
                                </td>
                            </tr>
                        )}
                        {!isProfile && (
                            <tr>
                                <th>Account status</th>
                                <td>
                                    <label htmlFor="is_active">
                                        <input type="checkbox" id="is_active" checked={form.isActive} onChange={set('isActive')} /> Active — can sign in
                                    </label>
                                    <p className="description">Untick to block the account without deleting it.</p>
                                </td>
                            </tr>
                        )}
                        {isProfile && (
                            <tr>
                                <th>Role</th>
                                <td>{ROLE_LABELS[account.role]}</td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {!isNew && account && (
                    <>
                        <h2>About the account</h2>
                        <table className="form-table" role="presentation">
                            <tbody>
                                <tr>
                                    <th>Registered</th>
                                    <td>{dateTime(account.createdAt)}</td>
                                </tr>
                                <tr>
                                    {/* v2 records admin sign-ins only, not the shop's. */}
                                    <th>Last admin login</th>
                                    <td>{account.lastLoginAt ? dateTime(account.lastLoginAt) : 'Never'}</td>
                                </tr>
                                {!isProfile && (
                                    <tr>
                                        <th>Orders</th>
                                        <td>
                                            {account.orderCount ? (
                                                <Link href={`/admin/orders?customer=${account.id}`}>{numberFormat(account.orderCount)} orders</Link>
                                            ) : (
                                                'No orders yet'
                                            )}
                                            {account.orderCount > 0 && <> · {money(account.totalSpent)} spent (not counting cancelled orders)</>}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </>
                )}

                <p className="submit">
                    <input type="submit" className="button button-primary" value={isProfile ? 'Update Profile' : isNew ? 'Add New User' : 'Update User'} disabled={busy} />
                    {busy && <span className="spinner is-active" />}
                </p>
            </form>
        </div>
    );
};
