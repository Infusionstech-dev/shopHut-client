import '@/styles/admin/index.scss';

// The store admin panel (WordPress / WooCommerce style). Its data comes from the
// admin API on the backend: /api/v1/admin/ (docs/API.md, "Admin API").
export const metadata = {
    title: 'Store Admin',
    robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
    return <div className="wpa">{children}</div>;
}
