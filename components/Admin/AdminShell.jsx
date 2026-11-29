'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
    HomeOutlined,
    LeftCircleFilled,
    MenuOutlined,
    PlusOutlined,
    ShoppingCartOutlined,
} from '@ant-design/icons';
import { STOREFRONT_DEMO_MODE, api, setUnauthorizedHandler, tokenStore } from './lib/api';
import { initials, setSiteTimeZone } from './lib/format';
import { AdminContext, useStoredState } from './lib/hooks';
import { visibleMenu } from './lib/menu';
import { Notice, Spinner } from './ui/core';

function Avatar({ name, size = 26 }) {
    return (
        <span className="wpa-avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }} aria-hidden="true">
            {initials(name)}
        </span>
    );
}

function AdminBar({ user, meta, can, onToggleMenu, onLogout }) {
    const name = user.display_name;
    const pending = user.badges?.orders || 0;
    const newItems = [
        { label: 'Product', href: '/admin/products/new', perm: 'catalog.add_product' },
        { label: 'Order', href: '/admin/orders/new', perm: 'orders.add_order' },
        { label: 'Coupon', href: '/admin/coupons/new', perm: 'content.add_voucher' },
        { label: 'Banner', href: '/admin/appearance/banners?new=1', perm: 'content.add_banner' },
        { label: 'User', href: '/admin/users/new', perm: 'accounts.add_user' },
    ].filter((item) => can(item.perm));

    return (
        <div id="wpadminbar" role="navigation" aria-label="Toolbar">
            <ul className="ab-top-menu">
                <li id="wp-admin-bar-menu-toggle">
                    <button type="button" className="ab-item" onClick={onToggleMenu} aria-label="Menu">
                        <MenuOutlined />
                    </button>
                </li>
                <li id="wp-admin-bar-site-name" className="menupop">
                    <a className="ab-item" href="/">
                        <HomeOutlined className="ab-icon" />
                        <span className="ab-label">{meta.site_name}</span>
                    </a>
                    <div className="ab-sub-wrapper">
                        <ul className="ab-submenu">
                            <li>
                                <a className="ab-item" href="/">Visit Store</a>
                            </li>
                        </ul>
                    </div>
                </li>
                {can('orders.view_order') && (
                    <li id="wp-admin-bar-orders">
                        <Link className="ab-item" href="/admin/orders?status=pending" title={`${pending} new orders awaiting confirmation`}>
                            <ShoppingCartOutlined className="ab-icon" />
                            <span className="ab-label">{pending}</span>
                        </Link>
                    </li>
                )}
                {newItems.length > 0 && (
                    <li id="wp-admin-bar-new-content" className="menupop">
                        <Link className="ab-item" href={newItems[0].href}>
                            <PlusOutlined className="ab-icon" />
                            <span className="ab-label">New</span>
                        </Link>
                        <div className="ab-sub-wrapper">
                            <ul className="ab-submenu">
                                {newItems.map((item) => (
                                    <li key={item.href}>
                                        <Link className="ab-item" href={item.href}>{item.label}</Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </li>
                )}
            </ul>
            <ul className="ab-top-secondary">
                <li id="wp-admin-bar-my-account" className="menupop">
                    <Link className="ab-item" href="/admin/profile">
                        <span className="howdy">Howdy, <span className="display-name">{name}</span></span>
                        <Avatar name={name} size={18} />
                    </Link>
                    <div className="ab-sub-wrapper">
                        <ul className="ab-submenu">
                            <li className="user-info">
                                <Avatar name={name} size={64} />
                                <span className="display-name">{name}</span>
                                <span className="username">{user.email}</span>
                            </li>
                            <li>
                                <Link className="ab-item" href="/admin/profile">Edit Profile</Link>
                            </li>
                            <li>
                                <button type="button" className="ab-item" onClick={onLogout}>Log Out</button>
                            </li>
                        </ul>
                    </div>
                </li>
            </ul>
        </div>
    );
}

function AdminMenu({ menu, pathname, query, badges, onFold }) {
    const matches = (entry) => (entry.match ? entry.match(pathname, query) : pathname === entry.href.split('?')[0]);

    return (
        <div id="adminmenumain" role="navigation" aria-label="Main menu">
            <div id="adminmenuback" />
            <div id="adminmenuwrap">
                <ul id="adminmenu">
                    {menu.map((item, index) => {
                        if (item.separator) return <li key={`sep-${index}`} className="wp-menu-separator" aria-hidden="true" />;
                        const current = matches(item);
                        const Icon = item.icon;
                        const count = item.badge ? badges?.[item.badge] || 0 : 0;
                        const href = item.items?.length ? item.items[0].href : item.href;
                        return (
                            <li
                                key={item.key}
                                className={[
                                    'menu-top',
                                    item.items?.length ? 'wp-has-submenu' : '',
                                    current ? 'wp-has-current-submenu wp-menu-open current' : 'wp-not-current-submenu',
                                ].join(' ')}
                            >
                                <Link href={href} className="menu-top" aria-current={current ? 'page' : undefined}>
                                    <div className="wp-menu-image"><Icon /></div>
                                    <div className="wp-menu-name">
                                        {item.label}
                                        {count > 0 && (
                                            <span className="awaiting-mod">
                                                <span className="pending-count">{count}</span>
                                            </span>
                                        )}
                                    </div>
                                </Link>
                                {item.items?.length > 0 && (
                                    <ul className="wp-submenu wp-submenu-wrap">
                                        <li className="wp-submenu-head" aria-hidden="true">{item.label}</li>
                                        {item.items.map((sub) => {
                                            const subCurrent = current && matches(sub);
                                            return (
                                                <li key={sub.href} className={subCurrent ? 'current' : ''}>
                                                    <Link href={sub.href} className={subCurrent ? 'current' : ''}>
                                                        {sub.label}
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </li>
                        );
                    })}
                    <li id="collapse-menu">
                        <button type="button" id="collapse-button" onClick={onFold}>
                            <span className="collapse-button-icon"><LeftCircleFilled /></span>
                            <span className="collapse-button-label">Collapse menu</span>
                        </button>
                    </li>
                </ul>
            </div>
        </div>
    );
}

const AdminShell = ({ children }) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const query = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);
    const [session, setSession] = useState({ status: 'loading' });
    const [mobileMenu, setMobileMenu] = useState(false);
    const [folded, setFolded] = useStoredState('menu-folded', false);
    const firstPath = useRef(true);

    const goToLogin = useCallback(() => {
        tokenStore.clear();
        const back = window.location.pathname + window.location.search;
        router.replace(`/admin/login?reauth=1&redirect_to=${encodeURIComponent(back)}`);
    }, [router]);

    const load = useCallback(() => {
        setSession({ status: 'loading' });
        Promise.all([api.get('auth/me'), api.get('meta')])
            .then(([user, meta]) => {
                setSiteTimeZone(meta.timezone);
                setSession({ status: 'ready', user, meta });
            })
            .catch((error) => {
                if (error.status !== 401) setSession({ status: 'error', error });
            });
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(goToLogin);
        if (tokenStore.get()) load();
        else goToLogin();
        return () => setUnauthorizedHandler(null);
    }, [goToLogin, load]);

    const refreshUser = useCallback(() => {
        api.get('auth/me')
            .then((user) => setSession((current) => (current.status === 'ready' ? { ...current, user } : current)))
            .catch(() => {});
    }, []);

    const refreshMeta = useCallback(() => {
        api.get('meta')
            .then((meta) => setSession((current) => (current.status === 'ready' ? { ...current, meta } : current)))
            .catch(() => {});
    }, []);

    // Menu counts follow you around, as on a WordPress page load.
    useEffect(() => {
        setMobileMenu(false);
        if (firstPath.current) {
            firstPath.current = false;
            return;
        }
        refreshUser();
    }, [pathname, refreshUser]);

    const permissions = useMemo(() => new Set(session.user?.permissions || []), [session.user]);
    const can = useCallback(
        (perm) => Boolean(session.user && (session.user.is_superuser || permissions.has(perm))),
        [session.user, permissions]
    );

    const logout = async () => {
        try {
            await api.post('auth/logout', {}, { skipAuthRedirect: true });
        } catch {
            // Logged out locally either way.
        }
        tokenStore.clear();
        router.replace('/admin/login?loggedout=true');
    };

    const context = useMemo(
        () => ({ user: session.user, meta: session.meta, can, refreshUser, refreshMeta }),
        [session.user, session.meta, can, refreshUser, refreshMeta]
    );

    if (session.status !== 'ready') {
        return (
            <div id="wpwrap" className="wpa-booting">
                <div id="wpadminbar" />
                <div id="adminmenumain"><div id="adminmenuback" /></div>
                <div id="wpcontent">
                    <div id="wpbody-content">
                        <div className="wrap">
                            {session.status === 'error' ? (
                                <>
                                    <h1>Something went wrong</h1>
                                    <Notice type="error">
                                        <p>{session.error.message}</p>
                                    </Notice>
                                    <p>
                                        <button type="button" className="button button-primary" onClick={load}>Try again</button>
                                    </p>
                                </>
                            ) : (
                                <Spinner label="Loading the admin panel…" />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <AdminContext.Provider value={context}>
            <div id="wpwrap" className={[folded ? 'folded' : '', mobileMenu ? 'wp-responsive-open' : ''].join(' ')}>
                <AdminBar
                    user={session.user}
                    meta={session.meta}
                    can={can}
                    onToggleMenu={() => setMobileMenu((open) => !open)}
                    onLogout={logout}
                />
                <AdminMenu
                    menu={visibleMenu(can)}
                    pathname={pathname}
                    query={query}
                    badges={session.user.badges}
                    onFold={() => setFolded((value) => !value)}
                />
                <div id="wpcontent">
                    <div id="wpbody" role="main">
                        <div id="wpbody-content">
                            {STOREFRONT_DEMO_MODE && (
                                <Notice type="warning">
                                    <p>
                                        <strong>The storefront is in demo mode</strong> (<code>NEXT_PUBLIC_USE_MOCK=true</code>), so it shows
                                        sample data instead of this store. Changes you make here are saved, but will appear in the shop only
                                        after you set <code>NEXT_PUBLIC_USE_MOCK=false</code> and restart it.
                                    </p>
                                </Notice>
                            )}
                            {children}
                            <div className="clear" />
                        </div>
                    </div>
                </div>
                <div id="wpfooter" role="contentinfo">
                    <p id="footer-left">
                        Thank you for selling with <a href="/">{session.meta.site_name}</a>.
                    </p>
                    <p id="footer-upgrade">Store admin</p>
                </div>
            </div>
        </AdminContext.Provider>
    );
};

export default AdminShell;
