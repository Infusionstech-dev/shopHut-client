'use client';

// Shown if an admin screen crashes, instead of the storefront's error page.
export default function AdminError({ error, reset }) {
    return (
        <div className="wrap wpa-crash">
            <h1>Something went wrong</h1>
            <div className="notice notice-error">
                <p>This screen ran into a problem{error?.message ? `: ${error.message}` : '.'}</p>
            </div>
            <p>
                <button type="button" className="button button-primary" onClick={reset}>Try again</button>{' '}
                <a className="button" href="/admin">Go to the Dashboard</a>
            </p>
        </div>
    );
}
