import {
    AppstoreOutlined,
    BarChartOutlined,
    DashboardOutlined,
    MailOutlined,
    NotificationOutlined,
    SettingOutlined,
    ShoppingCartOutlined,
    SkinOutlined,
    UserOutlined,
} from '@ant-design/icons';

/**
 * The admin menu, WooCommerce style. `perm` hides an item the user may not
 * use (Django permission names); `badge` shows a count from /admin/auth/me.
 * `match` decides which item is current for the page's path.
 */
export const MENU = [
    {
        key: 'dashboard',
        label: 'Dashboard',
        icon: DashboardOutlined,
        href: '/admin',
        match: (path) => path === '/admin' || path === '/admin/',
        items: [{ label: 'Home', href: '/admin' }],
    },
    { separator: true },
    {
        key: 'orders',
        label: 'Orders',
        icon: ShoppingCartOutlined,
        href: '/admin/orders',
        perm: 'orders.view_order',
        badge: 'orders',
        match: (path) => /^\/admin\/(orders|customers|carts)/.test(path),
        items: [
            { label: 'All Orders', href: '/admin/orders', match: (path) => path === '/admin/orders' || path.startsWith('/admin/orders/edit') },
            { label: 'Add Order', href: '/admin/orders/new', perm: 'orders.add_order' },
            { label: 'Customers', href: '/admin/customers' },
            { label: 'Open Carts', href: '/admin/carts', perm: 'orders.view_cartitem' },
        ],
    },
    {
        key: 'products',
        label: 'Products',
        icon: AppstoreOutlined,
        href: '/admin/products',
        perm: 'catalog.view_product',
        match: (path) => path.startsWith('/admin/products'),
        items: [
            {
                label: 'All Products',
                href: '/admin/products',
                match: (path) => path === '/admin/products' || path.startsWith('/admin/products/edit'),
            },
            { label: 'Add New Product', href: '/admin/products/new', perm: 'catalog.add_product' },
            { label: 'Categories', href: '/admin/products/categories', perm: 'catalog.view_category' },
            { label: 'Brands', href: '/admin/products/brands', perm: 'catalog.view_brand' },
            { label: 'Stores', href: '/admin/products/stores', perm: 'catalog.view_store' },
            { label: 'Home Collections', href: '/admin/products/collections', perm: 'catalog.view_collection' },
        ],
    },
    {
        key: 'analytics',
        label: 'Analytics',
        icon: BarChartOutlined,
        href: '/admin/analytics',
        perm: 'orders.view_order',
        match: (path) => path.startsWith('/admin/analytics'),
        items: [
            { label: 'Overview', href: '/admin/analytics', match: (path, query) => path.startsWith('/admin/analytics') && query.tab !== 'stock' },
            { label: 'Stock', href: '/admin/analytics?tab=stock', perm: 'catalog.view_product', match: (path, query) => path.startsWith('/admin/analytics') && query.tab === 'stock' },
        ],
    },
    {
        key: 'marketing',
        label: 'Marketing',
        icon: NotificationOutlined,
        href: '/admin/coupons',
        perm: 'content.view_voucher',
        match: (path) => path.startsWith('/admin/coupons'),
        items: [
            { label: 'Coupons', href: '/admin/coupons', match: (path) => path === '/admin/coupons' || path.startsWith('/admin/coupons/edit') },
            { label: 'Add Coupon', href: '/admin/coupons/new', perm: 'content.add_voucher' },
        ],
    },
    { separator: true },
    {
        key: 'appearance',
        label: 'Appearance',
        icon: SkinOutlined,
        href: '/admin/appearance/banners',
        perm: 'content.view_banner',
        match: (path) => path.startsWith('/admin/appearance'),
        items: [
            { label: 'Home Banners', href: '/admin/appearance/banners', perm: 'content.view_banner' },
            { label: 'Menus', href: '/admin/appearance/menus', perm: 'content.view_headerlink' },
            { label: 'Site Identity', href: '/admin/appearance/identity', perm: 'content.view_sitesetting' },
        ],
    },
    {
        key: 'messages',
        label: 'Messages',
        icon: MailOutlined,
        href: '/admin/messages',
        perm: 'content.view_contactmessage',
        badge: 'messages',
        match: (path) => path.startsWith('/admin/messages'),
    },
    {
        key: 'users',
        label: 'Users',
        icon: UserOutlined,
        href: '/admin/users',
        match: (path) => path.startsWith('/admin/users') || path.startsWith('/admin/profile'),
        items: [
            { label: 'All Users', href: '/admin/users', perm: 'accounts.view_user', match: (path) => path === '/admin/users' || path.startsWith('/admin/users/edit') },
            { label: 'Add New User', href: '/admin/users/new', perm: 'accounts.add_user' },
            { label: 'Profile', href: '/admin/profile' },
        ],
    },
    {
        key: 'settings',
        label: 'Settings',
        icon: SettingOutlined,
        href: '/admin/settings',
        perm: 'content.view_sitesetting',
        match: (path) => path.startsWith('/admin/settings'),
        items: [
            { label: 'General', href: '/admin/settings', match: (path, query) => path.startsWith('/admin/settings') && (!query.tab || query.tab === 'general') },
            { label: 'Shipping', href: '/admin/settings?tab=shipping', perm: 'catalog.view_shippingrule', match: (path, query) => path.startsWith('/admin/settings') && query.tab === 'shipping' },
            { label: 'Integration', href: '/admin/settings?tab=integration', match: (path, query) => path.startsWith('/admin/settings') && query.tab === 'integration' },
        ],
    },
];

/** The menu with the items this user may not open removed. */
export function visibleMenu(can) {
    return MENU.filter((item) => item.separator || !item.perm || can(item.perm))
        .map((item) => (item.items ? { ...item, items: item.items.filter((sub) => !sub.perm || can(sub.perm)) } : item))
        .filter((item, index, list) => !(item.separator && (index === 0 || list[index - 1].separator)));
}
