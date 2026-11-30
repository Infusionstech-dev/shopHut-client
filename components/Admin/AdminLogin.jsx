'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import { getAccessToken, refreshSession, signIn } from './lib/api';
import { cx } from './ui/core';

// Only send people on to admin pages after logging in (never to another site).
const safeRedirect = (value) => (value && /^\/admin(\/|\?|$)/.test(value) && !value.startsWith('/admin/login') ? value : '/admin');

const AdminLogin = () => {
    const router = useRouter();
    const params = useSearchParams();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(null);
    const [shake, setShake] = useState(false);
    const [busy, setBusy] = useState(false);

    const redirectTo = safeRedirect(params.get('redirect_to'));

    useEffect(() => {
        document.title = 'Log In ‹ Store Admin';
        if (params.get('reauth') || params.get('loggedout')) return undefined;
        // Still signed in (this page, or the refresh cookie from "Remember Me"): straight on.
        if (getAccessToken()) {
            router.replace(redirectTo);
            return undefined;
        }
        let active = true;
        refreshSession().then((user) => {
            if (active && user) router.replace(redirectTo);
        });
        return () => {
            active = false;
        };
    }, [params, redirectTo, router]);

    const submit = async (event) => {
        event.preventDefault();
        if (!email.trim() || !password) {
            setError(!email.trim() ? 'The email address field is empty.' : 'The password field is empty.');
            setShake(true);
            return;
        }
        setBusy(true);
        setError(null);
        try {
            await signIn({ email, password, remember });
            router.replace(redirectTo);
        } catch (failure) {
            setError(failure.message);
            setShake(true);
            setPassword('');
            setBusy(false);
        }
    };

    return (
        <div className="wpa-login">
            <div id="login">
                <h1>
                    <a href="/">
                        <img src="/images/logo.png" alt="Shobhaat" />
                    </a>
                </h1>

                {error && (
                    <div id="login_error" className="notice notice-error" role="alert">
                        <p>
                            <strong>Error:</strong> {error}
                            {/incorrect/i.test(error) && (
                                <>
                                    {' '}
                                    <a href="/forgot-password">Lost your password?</a>
                                </>
                            )}
                        </p>
                    </div>
                )}
                {!error && params.get('loggedout') && <p className="message">You are now logged out.</p>}
                {!error && params.get('reauth') && <p className="message">Your session has expired. Please log in to continue where you left off.</p>}

                <form
                    id="loginform"
                    className={cx(shake && 'shake')}
                    onSubmit={submit}
                    onAnimationEnd={() => setShake(false)}
                    noValidate
                >
                    <p>
                        <label htmlFor="user_login">Email Address</label>
                        <input
                            type="email"
                            id="user_login"
                            className="input"
                            autoComplete="username"
                            autoCapitalize="off"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            autoFocus
                        />
                    </p>
                    <div className="user-pass-wrap">
                        <label htmlFor="user_pass">Password</label>
                        <div className="wp-pwd">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="user_pass"
                                className="input password-input"
                                autoComplete="current-password"
                                spellCheck={false}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                            />
                            <button
                                type="button"
                                className="button wp-hide-pw"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword((value) => !value)}
                            >
                                {showPassword ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                            </button>
                        </div>
                    </div>
                    <p className="forgetmenot">
                        <input type="checkbox" id="rememberme" checked={remember} onChange={(event) => setRemember(event.target.checked)} />{' '}
                        <label htmlFor="rememberme">Remember Me</label>
                    </p>
                    <p className="submit">
                        <input type="submit" className="button button-primary button-large" value={busy ? 'Logging in…' : 'Log In'} disabled={busy} />
                    </p>
                </form>

                <p id="nav">
                    <a href="/forgot-password">Lost your password?</a>
                </p>
                <p id="backtoblog">
                    <a href="/">← Go to the store</a>
                </p>
            </div>
        </div>
    );
};

export default AdminLogin;
