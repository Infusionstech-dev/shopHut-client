'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { dateTime, listDate } from '../lib/format';
import { useAdmin, useDocumentTitle, useFetch } from '../lib/hooks';
import { ListScreen, useListScreen } from '../ui/ListTable';
import { Modal, Notice, Spinner } from '../ui/core';

const replyLink = (message) =>
    `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}&body=${encodeURIComponent(`\n\n---\nOn ${dateTime(message.created_at)}, ${message.name} wrote:\n${message.message}`)}`;

function MessageModal({ id, onClose, onChanged, canChange, canDelete }) {
    const { data: message, error } = useFetch(() => api.get(`messages/${id}`), [id]);
    // Opening a message marks it read: refresh the list and the menu count.
    useEffect(() => {
        if (message) onChanged();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [message]);

    const markUnread = async () => {
        await api.patch(`messages/${id}`, { is_read: false });
        onChanged();
        onClose();
    };
    const remove = async () => {
        if (!window.confirm('You are about to permanently delete this message. This cannot be undone.')) return;
        await api.delete(`messages/${id}`);
        onChanged('Message deleted.');
        onClose();
    };

    return (
        <Modal
            title={message ? message.subject : 'Message'}
            onClose={onClose}
            footer={
                message && (
                    <>
                        {canDelete && <button type="button" className="button-link submitdelete wpa-footer-left" onClick={remove}>Delete permanently</button>}
                        {canChange && <button type="button" className="button button-large" onClick={markUnread}>Mark as unread</button>}
                        <a className="button button-primary button-large" href={replyLink(message)}>Reply by email</a>
                    </>
                )
            }
        >
            {error && <Notice type="error"><p>{error.message}</p></Notice>}
            {!message && !error && <Spinner />}
            {message && (
                <div className="wpa-message">
                    <p className="wpa-message-meta">
                        <strong>{message.name}</strong> &lt;<a href={`mailto:${message.email}`}>{message.email}</a>&gt;
                        <br />
                        <span className="description">Sent {dateTime(message.created_at)} from the Contact page</span>
                    </p>
                    <div className="wpa-message-body">{message.message}</div>
                </div>
            )}
        </Modal>
    );
}

const Messages = () => {
    useDocumentTitle('Messages');
    const { can, refreshUser } = useAdmin();
    const list = useListScreen({ endpoint: 'messages', screen: 'messages' });
    const { counts, query, setQuery, notify, reload } = list;
    // The message id from ?open=, kept as text: ids are strings.
    const [open, setOpen] = useState(query.open || null);
    const canChange = can('content.change_contactmessage');
    const canDelete = can('content.delete_contactmessage');

    useEffect(() => {
        if (query.open) {
            setOpen(query.open);
            setQuery({ open: undefined }, { replace: true });
        }
    }, [query.open, setQuery]);

    const setRead = async (message, isRead) => {
        try {
            await api.patch(`messages/${message.id}`, { is_read: isRead });
            refreshUser();
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const remove = async (message) => {
        if (!window.confirm('You are about to permanently delete this message. This cannot be undone.')) return;
        try {
            await api.delete(`messages/${message.id}`);
            notify('success', 'Message deleted.');
            refreshUser();
            reload();
        } catch (error) {
            notify('error', error.message);
        }
    };

    const columns = [
        {
            key: 'author',
            label: 'From',
            width: '22%',
            render: (message) => (
                <>
                    <strong>{message.name}</strong>
                    <br />
                    <a href={`mailto:${message.email}`}>{message.email}</a>
                </>
            ),
        },
        {
            key: 'message',
            label: 'Message',
            primary: true,
            render: (message) => (
                <>
                    <button type="button" className="button-link row-title-button" onClick={() => setOpen(message.id)}>
                        <strong>{message.subject}</strong>
                    </button>
                    <p className="wpa-excerpt">{message.message.length > 180 ? `${message.message.slice(0, 180)}…` : message.message}</p>
                </>
            ),
        },
        { key: 'date', label: 'Received', sortable: 'date', firstOrder: 'desc', width: '18%', render: (message) => listDate(message.created_at) },
    ];

    return (
        <>
            <ListScreen
                list={list}
                title="Messages"
                views={[
                    { key: '', label: 'All', count: counts.all },
                    { key: 'unread', label: 'Unread', count: counts.unread },
                    { key: 'read', label: 'Read', count: counts.read },
                ]}
                searchLabel="Search messages"
                bulkActions={[
                    ...(canChange ? [{ value: 'read', label: 'Mark as read' }, { value: 'unread', label: 'Mark as unread' }] : []),
                    ...(canDelete ? [{ value: 'delete', label: 'Delete permanently', confirm: 'You are about to permanently delete the selected messages. This cannot be undone.' }] : []),
                ]}
                onBulk={async (action, ids) => {
                    const body = await api.post('messages/bulk', { action, ids });
                    refreshUser();
                    return body;
                }}
                columns={columns}
                emptyMessage={counts.all === 0 ? 'No messages yet. Messages sent from the shop’s Contact page appear here.' : 'No messages found.'}
                tableProps={{
                    rowClassName: (message) => (message.is_read ? '' : 'unapproved'),
                    rowActions: (message) => [
                        { label: 'Open', onClick: () => setOpen(message.id), className: 'view' },
                        canChange && {
                            label: message.is_read ? 'Mark as unread' : 'Mark as read',
                            onClick: () => setRead(message, !message.is_read),
                            className: message.is_read ? 'unapprove' : 'approve',
                        },
                        { label: 'Reply', href: replyLink(message), plain: true, className: 'reply' },
                        canDelete && { label: 'Delete', onClick: () => remove(message), className: 'trash' },
                    ],
                }}
            />
            {open && (
                <MessageModal
                    id={open}
                    canChange={canChange}
                    canDelete={canDelete}
                    onClose={() => setOpen(null)}
                    onChanged={(message) => {
                        refreshUser();
                        reload();
                        if (message) notify('success', message);
                    }}
                />
            )}
        </>
    );
};

export default Messages;
