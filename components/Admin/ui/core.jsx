'use client';

import React, { useCallback, useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { CloseOutlined, PictureOutlined } from '@ant-design/icons';
import { mediaUrl } from '../lib/api';
import { useAdmin, useStoredState } from '../lib/hooks';

export const cx = (...names) => names.filter(Boolean).join(' ');

/** WordPress admin notice: success / error / warning / info. */
export function Notice({ type = 'success', children, onDismiss, inline = false }) {
    return (
        <div className={cx('notice', `notice-${type}`, onDismiss && 'is-dismissible', inline && 'inline')} role={type === 'error' ? 'alert' : 'status'}>
            {typeof children === 'string' ? <p>{children}</p> : children}
            {onDismiss && (
                <button type="button" className="notice-dismiss" onClick={onDismiss}>
                    <span className="screen-reader-text">Dismiss this notice.</span>
                </button>
            )}
        </div>
    );
}

/** One page-level notice at a time, like a WordPress page load after saving. */
export function useNotice() {
    const [notice, setNotice] = useState(null);
    const show = useCallback((type, message) => {
        setNotice({ type, message, key: Date.now() });
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);
    const clear = useCallback(() => setNotice(null), []);
    return [notice, show, clear];
}

export function NoticeArea({ notice, onDismiss }) {
    if (!notice) return null;
    return (
        <Notice key={notice.key} type={notice.type} onDismiss={onDismiss}>
            <p>{notice.message}</p>
        </Notice>
    );
}

/** <h1> + "Add New" button + the header rule every WordPress screen has. */
export function PageHeader({ title, action, subtitle, children }) {
    return (
        <>
            <h1 className="wp-heading-inline">{title}</h1>
            {action && (action.onClick ? (
                <button type="button" className="page-title-action" onClick={action.onClick}>{action.label}</button>
            ) : (
                <Link className="page-title-action" href={action.href}>{action.label}</Link>
            ))}
            {subtitle && <span className="subtitle">{subtitle}</span>}
            {children}
            <hr className="wp-header-end" />
        </>
    );
}

export function Spinner({ label, inline = false }) {
    return (
        <span className={cx('wpa-spinner-wrap', inline && 'inline')} role="status">
            <span className="spinner is-active" aria-hidden="true" />
            {label && <span className="wpa-spinner-label">{label}</span>}
        </span>
    );
}

export const ORDER_STATUS_LABELS = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    picked_up: 'Picked up',
    on_the_way: 'On the way',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
};

/** WooCommerce's colored order status pill. */
export function OrderStatus({ status, label }) {
    return (
        <mark className={`order-status status-${status}`}>
            <span>{label || ORDER_STATUS_LABELS[status]}</span>
        </mark>
    );
}

/** Square thumbnail of a media path, with a placeholder when there is none. */
export function Thumb({ path, size = 40, alt = '', round = false }) {
    const url = mediaUrl(path);
    return (
        <span className={cx('wpa-thumb', round && 'round')} style={{ width: size, height: size }}>
            {url ? <img src={url} alt={alt} loading="lazy" /> : <PictureOutlined aria-hidden="true" />}
        </span>
    );
}

/** A meta box: title bar with a collapse toggle (remembered per browser). */
export function Postbox({ id, title, children, className, headerExtra, closable = true }) {
    const [closed, setClosed] = useStoredState(`postbox:${id}`, false);
    const isClosed = closable && closed;
    return (
        <div id={id} className={cx('postbox', isClosed && 'closed', className)}>
            <div className="postbox-header">
                <h2 className="hndle">{title}</h2>
                <div className="handle-actions">
                    {headerExtra}
                    {closable && (
                        <button type="button" className="handlediv" aria-expanded={!isClosed} onClick={() => setClosed(!closed)}>
                            <span className="screen-reader-text">Toggle panel: {typeof title === 'string' ? title : ''}</span>
                            <span className="toggle-indicator" aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>
            {!isClosed && <div className="inside">{children}</div>}
        </div>
    );
}

/** WooCommerce-style modal (order preview, quick forms). */
export function Modal({ title, onClose, children, footer, width = 680 }) {
    const titleId = useId();
    useEffect(() => {
        const onKey = (event) => event.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        document.body.classList.add('wpa-modal-open');
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.classList.remove('wpa-modal-open');
        };
    }, [onClose]);

    return (
        <div className="wpa-modal">
            <div className="wpa-modal-backdrop" onClick={onClose} />
            <section className="wpa-modal-main" role="dialog" aria-modal="true" aria-labelledby={titleId} style={{ maxWidth: width }}>
                <header className="wpa-modal-header">
                    <h1 id={titleId}>{title}</h1>
                    <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal panel">
                        <CloseOutlined />
                    </button>
                </header>
                <article>{children}</article>
                {footer && (
                    <footer>
                        <div className="inner">{footer}</div>
                    </footer>
                )}
            </section>
        </div>
    );
}

/** WordPress settings tabs (nav-tab-wrapper). */
export function NavTabs({ tabs, current }) {
    return (
        <nav className="nav-tab-wrapper wpa-nav-tab-wrapper" aria-label="Secondary menu">
            {tabs.map((tab) => (
                <Link
                    key={tab.key}
                    href={tab.href}
                    className={cx('nav-tab', current === tab.key && 'nav-tab-active')}
                    aria-current={current === tab.key ? 'page' : undefined}
                >
                    {tab.label}
                </Link>
            ))}
        </nav>
    );
}

/** A field's error message from a 422 response. */
export function FieldError({ error, field }) {
    const value = error?.errors?.[field];
    const message = Array.isArray(value) ? value[0] : value;
    if (!message || typeof message !== 'string') return null;
    return <p className="wpa-field-error">{message}</p>;
}

/** Text shown when the user lacks permission or a record is missing. */
export function AccessMessage({ title, message }) {
    return (
        <div className="wrap">
            <h1>{title}</h1>
            <Notice type="error">
                <p>{message}</p>
            </Notice>
        </div>
    );
}

/** Shows the page only to users with `perm` (WordPress's "not allowed" message otherwise). */
export function RequirePerm({ perm, children }) {
    const admin = useAdmin();
    if (perm && !admin?.can(perm)) {
        return <AccessMessage title="Sorry, you are not allowed to access this page." message="Your account does not have permission for this screen. Ask an administrator if you need it." />;
    }
    return children;
}
