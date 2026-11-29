// In-browser stand-in for the backend's REST API, used while USE_MOCK is on.
// Catalog data is static (mock/catalog.mjs); carts, orders, accounts, wishlist,
// compare list and followed stores are kept in localStorage.
import { BANNERS, BRANDS, CATEGORIES, PRODUCTS, SOCIAL, STORES } from './catalog.mjs';

const DB_KEY = 'picnpick_mock_db';
const DEMO_USER = { id: 1, name: 'Demo User', email: 'demo@picnpick.com', password: '12345678' };
export const DEMO_CREDENTIALS = { email: DEMO_USER.email, password: DEMO_USER.password };

const SHIPPING_PLACES = [
    { id: 1, state: 'M', title: 'Inside Dhaka City', price: 70 },
    { id: 2, state: 'C', title: 'Near Dhaka City', price: 90 },
    { id: 3, state: 'A', title: 'Outside Dhaka City', price: 130 },
];
const SHIPPING_RULE = { id: 1, title: 'Standard delivery', shipping_places: SHIPPING_PLACES };

// Coupons, with the same rules as the backend (orders/coupons.py): price is taka off, or a
// percentage when type is "percent"; free_shipping waives delivery.
const VOUCHERS = [
    { id: 1, title: 'Welcome voucher', price: 100, type: 'fixed_cart', free_shipping: 0, code: 'WELCOME100', min_spend: 999, end_time: '31 Dec 2026' },
    { id: 2, title: 'Free shipping', price: 0, type: 'fixed_cart', free_shipping: 1, code: 'FREESHIP', min_spend: 1500, end_time: '30 Nov 2026' },
    { id: 3, title: 'Gadget week', price: 500, type: 'fixed_cart', free_shipping: 0, code: 'GADGET500', min_spend: 9999, end_time: '15 Nov 2026' },
];

// The applied coupon for products worth `subtotal`, or an error like the backend's.
const applyVoucher = (code, subtotal) => {
    const wanted = String(code || '').trim().toUpperCase();
    if (!wanted) fail(422, 'Enter a coupon code.');
    const voucher = VOUCHERS.find(v => v.code === wanted) || fail(422, `The coupon “${wanted}” does not exist.`);
    if (subtotal < voucher.min_spend) fail(422, `The minimum spend for this coupon is ৳${voucher.min_spend.toLocaleString('en-US')}.`);
    const off = voucher.type === 'percent' ? Math.round(subtotal * voucher.price) / 100 : voucher.price;
    return {
        code: voucher.code, title: voucher.title, type: voucher.type, amount: voucher.price,
        discount: Math.min(off, subtotal), free_shipping: voucher.free_shipping, min_spend: voucher.min_spend,
    };
};

// ---------------------------------------------------------------- storage

const emptyDb = () => ({
    users: [DEMO_USER],
    pendingUsers: [],
    sessions: {},
    cart: [],
    orders: [],
    pendingShipping: {},
    wishlist: {},
    compare: {},
    follows: {},
    nextId: { user: 2, cart: 1, order: 1 },
});

let memoryDb = null; // fallback when localStorage is unavailable (SSR, private mode)

const loadDb = () => {
    if (typeof window === 'undefined') return memoryDb || (memoryDb = emptyDb());
    try {
        const raw = window.localStorage.getItem(DB_KEY);
        if (raw) return { ...emptyDb(), ...JSON.parse(raw) };
    } catch { /* fall through */ }
    return memoryDb || (memoryDb = emptyDb());
};

const saveDb = (db) => {
    memoryDb = db;
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch { /* ignore quota / privacy errors */ }
};

// ---------------------------------------------------------------- helpers

class MockHttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const ok = (data, message = 'Success') => ({ status: 200, message, data });
const fail = (status, message) => { throw new MockHttpError(status, message); };

const parentOf = (sub) => CATEGORIES.find(c => c.child.some(ch => ch.slug === sub));
const childOf = (sub) => parentOf(sub)?.child.find(ch => ch.slug === sub);
const storeOf = (id) => STORES.find(s => s.id === id);

const storeData = (store) => ({
    ...store,
    image: 'logo.png',
    updated_at: store.created_at,
    whatsapp_number: '8801829003004',
    whatsapp_default_msg: 'Hi, I want to know more about this product',
});

// The shape every product list (cards, sliders, search) expects.
const productSummary = (prod) => ({
    id: prod.id,
    title: prod.title,
    slug: prod.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    image: `product-${prod.id}.svg`,
    selling: prod.selling,
    offered: prod.offered,
    rating: prod.rating,
    badge: prod.badge || null,
    brand_id: prod.brand_id,
    in_stock: prod.stock > 0,
    shipping_rule_id: SHIPPING_RULE.id,
    shipping_rule: SHIPPING_RULE,
});

const productDetails = (prod) => {
    const parent = parentOf(prod.sub);
    const features = prod.features.map(f => `<li>${f}</li>`).join('');
    return {
        ...productSummary(prod),
        images: [],
        inventory: [{ id: prod.id, quantity: prod.stock }],
        brand: BRANDS.find(b => b.id === prod.brand_id),
        attribute: prod.attribute || [],
        refundable: 1,
        warranty: parent.slug === 'electronics' || parent.slug === 'home-kitchen' ? 1 : 0,
        overview: `<ul>${features}</ul>`,
        description:
            `<p><b>${prod.title}</b> is one of our most-loved picks in ${parent.title}. ` +
            `It is sourced from trusted sellers, quality-checked before dispatch and delivered across Bangladesh.</p>` +
            `<h4>Key features</h4><ul>${features}</ul>` +
            `<h4>Delivery & returns</h4><p>Delivery in 2-4 days inside Dhaka and 3-6 days outside Dhaka. ` +
            `Cash on delivery is available. Unused items can be returned within 7 days.</p>`,
        store: storeData(storeOf(prod.store_id)),
        current_categories: CATEGORIES.map(({ id, title, slug }) => ({ id, title, slug })),
        category_data: [{ id: parent.id, title: parent.title, slug: parent.slug }],
    };
};

const findProduct = (id) => PRODUCTS.find(prod => prod.id === Number(id)) || fail(404, 'Product not found');

const paginate = (items) => ({
    data: items,
    current_page: 1,
    last_page: 1,
    per_page: Math.max(items.length, 1),
    total: items.length,
    from: items.length ? 1 : 0,
    to: items.length,
});

const sortProducts = (items, sortby) => {
    const sorted = [...items];
    if (sortby === 'price_low_to_high') sorted.sort((a, b) => a.offered - b.offered);
    if (sortby === 'price_high_to_low') sorted.sort((a, b) => b.offered - a.offered);
    if (sortby === 'avg_customer_review') sorted.sort((a, b) => b.rating - a.rating);
    return sorted;
};

const formatCreated = (date) =>
    date.toLocaleString('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const bearerUser = (db, headers) => {
    const auth = headers.authorization || headers.Authorization || '';
    const token = auth.replace(/^Bearer\s+/i, '');
    const userId = token && db.sessions[token];
    return userId ? db.users.find(u => u.id === userId) : null;
};

const requireUser = (db, headers) => bearerUser(db, headers) || fail(401, 'Please log in to continue.');

const newToken = () => `mock.${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

// ---------------------------------------------------------------- cart & orders

const cartItemView = (item) => {
    const prod = PRODUCTS.find(x => x.id === item.product_id);
    return {
        ...item,
        flash_product: prod ? productSummary(prod) : null,
    };
};

const cartFor = (db, userToken) => db.cart.filter(item => item.user_token === userToken);

// "Size: L, Color: Black" for {"Size": "L", "Color": "Black"}, as the backend's orders.services.chosen_options.
const optionsText = (prod, chosen = {}) => (prod.attribute || [])
    .filter(attr => attr.values?.length)
    .map(attr => {
        const value = attr.values.find(v => v.title === chosen[attr.title]);
        if (!value) fail(422, `Please choose the ${attr.title.toLowerCase()} of “${prod.title}”.`);
        return `${attr.title}: ${value.title}`;
    })
    .join(', ');

const addToCart = (db, { product_id, inventory_id, quantity, user_token, options, cart_id }, moveToEnd = false) => {
    const prod = findProduct(product_id);
    const qty = Number(quantity) || 1;
    // The cart page's +/- buttons name the line (cart_id); the product page sends the options.
    const line = cart_id ? db.cart.find(i => i.id === Number(cart_id) && i.user_token === user_token) || fail(404, 'Cart item not found.') : null;
    const text = line ? line.options || '' : optionsText(prod, options);
    let item = db.cart.find(i => i.user_token === user_token && i.product_id === prod.id && (i.options || '') === text);

    if (item && moveToEnd) {
        db.cart = db.cart.filter(i => i !== item);
        item = { ...item, quantity: Math.min(Math.max(qty, 1), prod.stock), selected: 1 };
        db.cart.push(item);
    } else if (item) {
        item.quantity = Math.min(Math.max(item.quantity + qty, 1), prod.stock);
    } else {
        item = {
            id: db.nextId.cart++,
            user_token,
            product_id: prod.id,
            options: text,
            inventory_id: inventory_id || prod.id,
            quantity: Math.min(Math.max(qty, 1), prod.stock),
            selected: 1,
            shipping_type: 1,
            shipping_place: SHIPPING_PLACES[0],
        };
        db.cart.push(item);
    }
    return item;
};

const orderView = (order) => ({
    ...order,
    can_cancel: !order.cancelled && order.status <= 2 ? 1 : 0,
    ordered_products: order.ordered_products.map(op => {
        const prod = PRODUCTS.find(x => x.id === op.product_id);
        return { ...op, product: prod ? productSummary(prod) : { title: 'Unavailable product' } };
    }),
});

// ---------------------------------------------------------------- routes

const routes = [
    // --- catalog
    ['GET', /^common$/, () => ok({
        site_setting: { header_logo: 'logo.png', footer_logo: 'logo.png', copyright_text: 'Infusions Tech (demo)' },
        services: [
            { id: 1, title: 'Help Center', slug: 'help' },
            { id: 2, title: 'FAQ', slug: 'faq' },
            { id: 3, title: 'Refund Policy', slug: 'refund-policy' },
            { id: 4, title: 'Privacy Policy', slug: 'privacy-policy' },
        ],
        about: [
            { id: 5, title: 'About Us', slug: 'about' },
            { id: 6, title: 'Contact Us', slug: 'contact' },
            { id: 7, title: 'Sitemap', slug: 'sitemap' },
        ],
        payment: CATEGORIES.slice(0, 5).map(c => ({
            id: c.id, title: c.title, image: `category-${c.slug}.svg`, link: `/products/${c.slug}`,
        })),
        social: SOCIAL.map(({ id, title, image, link }) => ({ id, title, image, link })),
        collections: [
            { id: 1, title: 'Just For You' },
            { id: 2, title: 'Trending Products' },
            { id: 3, title: 'Top Selling Products' },
        ],
        header_links: {
            left: [
                { id: 1, title: 'Discover', url: '/products/discover' },
                { id: 2, title: 'Categories', url: '/categories' },
                { id: 3, title: 'Brands', url: '/brands' },
                ...CATEGORIES.slice(0, 4).map(c => ({ id: 10 + c.id, title: c.title, url: `/products?category=${c.slug}` })),
            ],
            right: [
                { id: 4, title: 'Flash Sale', url: '/flash-sale' },
                { id: 5, title: 'Track Order', url: '/track-order' },
                { id: 6, title: 'Help', url: '/page/help' },
            ],
        },
    })],

    ['GET', /^home$/, () => {
        const inCollection = (n) => PRODUCTS.filter(prod => prod.collections.includes(n)).map(productSummary);
        return ok({
            slider: { main: BANNERS.main, right_top: BANNERS.right_top, right_bottom: BANNERS.right_bottom },
            collections: [
                { id: 1, title: 'Just For You', slug: 'products', product_collections: inCollection(1) },
                { id: 2, title: 'Trending Products', slug: 'products', product_collections: inCollection(2) },
                { id: 3, title: 'Top Selling Products', slug: 'products', product_collections: inCollection(3) },
            ],
            featured_brands: BRANDS.map(b => ({ id: b.id, title: b.title, image: `brand-${b.id}.svg` })),
            banners: BANNERS.banners,
        });
    }],

    ['GET', /^categories$/, () => ok(paginate(CATEGORIES.map(({ id, title, slug, child }) => ({
        id, title, slug, image: `category-${slug}.svg`, child,
    }))))],

    ['GET', /^brands$/, () => ok(paginate(BRANDS.map(b => ({ id: b.id, title: b.title, image: `brand-${b.id}.svg` }))))],

    ['GET', /^flash-sale$/, () => ok([])],

    ['GET', /^all$/, ({ query }) => {
        let items = PRODUCTS;
        let category = null;

        if (query.category) {
            const parent = CATEGORIES.find(c => c.slug === query.category);
            const child = childOf(query.category);
            if (parent) {
                items = items.filter(prod => parentOf(prod.sub)?.id === parent.id);
                category = { id: parent.id, title: parent.title, slug: parent.slug, child: parent.child };
            } else if (child) {
                items = items.filter(prod => prod.sub === child.slug);
                category = { ...child, child: [] };
            } else {
                items = [];
            }
        }
        if (query.brand) {
            const ids = query.brand.split(',').map(Number);
            items = items.filter(prod => ids.includes(prod.brand_id));
        }
        const collections = query.collection || query.collections;
        if (collections) {
            const ids = collections.split(',').map(Number);
            items = items.filter(prod => prod.collections.some(c => ids.includes(c)));
        }
        if (query.min) items = items.filter(prod => prod.offered >= Number(query.min));
        if (query.max) items = items.filter(prod => prod.offered <= Number(query.max));
        if (query.rating) items = items.filter(prod => prod.rating >= Number(query.rating));
        const q = (query.q || query.search || '').toLowerCase();
        if (q) items = items.filter(prod => prod.title.toLowerCase().includes(q));

        return ok({
            result: paginate(sortProducts(items, query.sortby).map(productSummary)),
            category,
        });
    }],

    ['GET', /^search$/, ({ query }) => {
        const q = (query.q || '').trim().toLowerCase();
        if (!q) return ok({ category: [], product: [], suggested: [] });
        const products = PRODUCTS.filter(prod => prod.title.toLowerCase().includes(q));
        return ok({
            category: CATEGORIES.filter(c => c.title.toLowerCase().includes(q))
                .map(c => ({ id: c.id, title: c.title, slug: c.slug, image: `category-${c.slug}.svg` })),
            product: products.slice(0, 6).map(productSummary),
            suggested: products.slice(0, 4).map(prod => ({ id: prod.id, title: prod.title.split(' ').slice(0, 3).join(' ') })),
        });
    }],

    ['GET', /^product\/(\d+)$/, ({ params }) => ok(productDetails(findProduct(params[0])))],

    ['GET', /^suggested-products\/(\d+)$/, ({ params }) => {
        const prod = findProduct(params[0]);
        const others = PRODUCTS.filter(x => x.id !== prod.id);
        const sameCategory = others.filter(x => parentOf(x.sub)?.id === parentOf(prod.sub)?.id);
        const popular = [...others].sort((a, b) => b.rating - a.rating).filter(x => !sameCategory.includes(x));
        return ok({
            suggestion_1: paginate(sameCategory.map(productSummary)),
            suggestion_2: paginate(popular.slice(0, 8).map(productSummary)),
        });
    }],

    ['GET', /^store$/, ({ db, query, headers }) => {
        const store = STORES.find(s => s.slug === query.slug) || fail(404, 'Store not found');
        const user = bearerUser(db, headers);
        const items = PRODUCTS.filter(prod => prod.store_id === store.id);
        const review = (items.reduce((sum, prod) => sum + prod.rating, 0) / (items.length || 1)).toFixed(1);
        return ok({
            store: storeData(store),
            review,
            following: !!user && (db.follows[user.id] || []).includes(store.id),
            result: paginate(sortProducts(items, query.sortby).map(productSummary)),
        });
    }],

    // --- cart
    ['GET', /^cart\/by-user$/, ({ db, query }) => ok(cartFor(db, query.user_token).map(cartItemView))],

    ['POST', /^cart\/action$/, ({ db, body }) => {
        const item = addToCart(db, body);
        saveDb(db);
        return ok(cartItemView(item), 'Cart updated');
    }],

    ['POST', /^cart\/buy-now$/, ({ db, body }) => {
        const item = addToCart(db, body, true);
        saveDb(db);
        return ok(cartItemView(item));
    }],

    ['POST', /^cart\/change$/, ({ db, body }) => {
        db.cart.forEach(item => {
            if ((body.checked || []).includes(item.id)) item.selected = 1;
            if ((body.unchecked || []).includes(item.id)) item.selected = 0;
        });
        saveDb(db);
        return ok(true);
    }],

    ['DELETE', /^cart\/delete\/(\d+)$/, ({ db, params }) => {
        db.cart = db.cart.filter(item => item.id !== Number(params[0]));
        saveDb(db);
        return ok(true, 'Item removed');
    }],

    ['POST', /^cart\/update-shipping$/, ({ db, body }) => {
        const place = SHIPPING_PLACES.find(sp => sp.state === body.state) || SHIPPING_PLACES[0];
        const cartIds = Object.keys(body.cart || {}).map(Number);
        db.cart.forEach(item => {
            if (cartIds.includes(item.id)) item.shipping_place = place;
        });
        db.pendingShipping[body.user_token] = {
            cartIds,
            shipping_place: place,
            address: { name: body.name, phone: body.phone, address_1: body.address_1, state: body.state },
        };
        saveDb(db);
        return ok(true);
    }],

    ['POST', /^cart\/apply-coupon$/, ({ db, body }) => {
        const cart = cartFor(db, body.user_token);
        const lines = body.cart?.length ? cart.filter(item => body.cart.includes(item.id)) : cart.filter(item => item.selected === 1);
        if (!lines.length) fail(422, 'Your cart is empty.');
        const subtotal = lines.reduce((sum, item) => sum + findProduct(item.product_id).offered * item.quantity, 0);
        return ok(applyVoucher(body.code, subtotal), 'Coupon applied.');
    }],

    ['POST', /^order\/action$/, ({ db, body, headers }) => {
        const payload = typeof body.data === 'string' ? JSON.parse(body.data) : (body.data || body);
        const userToken = payload.user_token;
        const pending = db.pendingShipping[userToken];
        const cart = cartFor(db, userToken);
        const items = pending?.cartIds?.length
            ? cart.filter(item => pending.cartIds.includes(item.id))
            : cart.filter(item => item.selected === 1);
        if (!items.length) fail(422, 'Your cart is empty.');

        const now = new Date();
        const id = db.nextId.order++;
        const place = pending?.shipping_place || SHIPPING_PLACES[0];
        const ordered_products = items.map((item, idx) => {
            const prod = findProduct(item.product_id);
            return {
                id: idx + 1,
                product_id: prod.id,
                options: item.options || '',
                quantity: item.quantity,
                selling: prod.offered,
                bundle_offer: 'No',
                shipping_place: place,
            };
        });
        const subtotal = ordered_products.reduce((sum, op) => sum + op.selling * op.quantity, 0);
        const coupon = payload.voucher ? applyVoucher(payload.voucher, subtotal) : null;
        const shipping = coupon?.free_shipping ? 0 : place.price;
        const discount = coupon ? coupon.discount : 0;
        if (coupon?.free_shipping) ordered_products.forEach(op => { op.shipping_place = { ...place, price: 0 }; });
        const user = bearerUser(db, headers);

        db.orders.unshift({
            id,
            order: String(240000 + id),
            user_token: userToken,
            user_id: user?.id || null,
            created: formatCreated(now),
            updated_at: now.toISOString(),
            status: 1,
            viewed: 1,
            order_method: payload.order_method || 2,
            payment_done: 0,
            cancelled: 0,
            cancellation: null,
            address: pending?.address || { name: user?.name || 'Guest customer', phone: '-', address_1: '-' },
            calculated: { subtotal, shipping, discount, coupon: coupon?.code || null, total: subtotal + shipping - discount },
            ordered_products,
        });
        db.cart = db.cart.filter(item => !items.includes(item));
        delete db.pendingShipping[userToken];
        saveDb(db);
        return ok({ id }, 'Order placed successfully');
    }],

    ['POST', /^order\/by-user$/, ({ db, body }) => {
        const mine = db.orders.filter(o => o.user_token === body.user_token);
        if (body.order_id) {
            const order = mine.find(o => o.id === Number(body.order_id));
            return ok(order ? orderView(order) : null);
        }
        const filters = {
            cancelled: o => o.cancelled === 1,
            cash_on_delivery: o => o.order_method === 2,
            card_payment: o => o.order_method === 1,
            paid: o => !!o.payment_done,
            unpaid: o => !o.payment_done,
        };
        const active = Object.keys(filters).find(key => body[key]);
        return ok(paginate((active ? mine.filter(filters[active]) : mine).map(orderView)));
    }],

    ['POST', /^cancellation\/cancel-order$/, ({ db, body }) => {
        const order = db.orders.find(o => o.id === Number(body.order_id)) || fail(404, 'Order not found');
        order.cancelled = 1;
        order.cancellation = { title: body.title, message: body.message };
        saveDb(db);
        return ok(true, 'Your cancellation request has been sent.');
    }],

    ['GET', /^track-order$/, ({ db, query }) => {
        const code = String(query.tracking_id || '').replace(/^#/, '').trim();
        const order = db.orders.find(o => o.order === code || String(o.id) === code)
            || fail(404, `No order found with tracking ID "${code}". Use the order number shown in My Orders.`);
        return ok(orderView(order), 'Order found');
    }],

    // --- accounts
    ['POST', /^user\/signin$/, ({ db, body }) => {
        const user = db.users.find(u => u.email.toLowerCase() === String(body.email || '').toLowerCase());
        if (!user || user.password !== body.password) {
            return { status: 401, message: 'Invalid email or password.', data: null };
        }
        const token = newToken();
        db.sessions[token] = user.id;
        saveDb(db);
        return ok({ token, name: user.name, email: user.email }, 'Login successful');
    }],

    ['POST', /^user\/signup$/, ({ db, body }) => {
        const email = String(body.email || '').toLowerCase();
        if (db.users.some(u => u.email.toLowerCase() === email)) {
            return { status: 409, message: 'An account with this email already exists.', data: null };
        }
        db.pendingUsers = db.pendingUsers.filter(u => u.email !== email);
        db.pendingUsers.push({ name: body.name, email, password: body.password });
        saveDb(db);
        return ok({ email }, 'Demo mode: enter any 6-digit code to verify.');
    }],

    ['POST', /^user\/verify$/, ({ db, body }) => {
        const email = String(body.email || '').toLowerCase();
        const pending = db.pendingUsers.find(u => u.email === email) || fail(404, 'Please sign up first.');
        db.pendingUsers = db.pendingUsers.filter(u => u !== pending);
        db.users.push({ id: db.nextId.user++, ...pending });
        saveDb(db);
        return ok({ email }, 'Account verified');
    }],

    ['GET', /^user\/profile$/, ({ db, headers }) => {
        const user = bearerUser(db, headers);
        return ok({
            is_logged_in: !!user,
            name: user?.name || null,
            email: user?.email || null,
        });
    }],

    ['GET', /^user\/logout$/, ({ db, headers }) => {
        const token = (headers.authorization || headers.Authorization || '').replace(/^Bearer\s+/i, '');
        delete db.sessions[token];
        saveDb(db);
        return ok(true, 'Logged out');
    }],

    ['POST', /^user\/delete$/, ({ db, headers }) => {
        const user = requireUser(db, headers);
        if (user.id === DEMO_USER.id) return { status: 403, message: 'The demo account cannot be deleted.', data: null };
        db.users = db.users.filter(u => u.id !== user.id);
        Object.keys(db.sessions).forEach(t => db.sessions[t] === user.id && delete db.sessions[t]);
        saveDb(db);
        return ok(true, 'Account deleted successfully.');
    }],

    ['POST', /^user\/update-profile$/, ({ db, body, headers }) => {
        const user = requireUser(db, headers);
        user.name = body.name || user.name;
        saveDb(db);
        return ok({ name: user.name }, 'Profile updated successfully.');
    }],

    ['POST', /^user\/update-user-password$/, ({ db, body, headers }) => {
        const user = requireUser(db, headers);
        if (user.password !== body.current_password) fail(422, 'Current password is incorrect.');
        user.password = body.new_password;
        saveDb(db);
        return ok(true, 'Password updated successfully.');
    }],

    ['POST', /^user\/forgot-password$/, ({ db, body }) => {
        const user = db.users.find(u => u.email.toLowerCase() === String(body.email || '').toLowerCase());
        if (!user) return { status: 201, message: 'No account found with this email.', data: null };
        return ok(user.email, 'Demo mode: enter any code to reset your password.');
    }],

    ['POST', /^user\/update-password$/, ({ db, body }) => {
        const user = db.users.find(u => u.email.toLowerCase() === String(body.email || '').toLowerCase());
        if (!user) return { status: 201, message: 'No account found with this email.', data: null };
        user.password = body.password;
        saveDb(db);
        return ok(true, 'Password reset successfully.');
    }],

    // --- wishlist, compare list, followed stores, vouchers
    ...[['wishlist', 'wishlist'], ['compare-list', 'compare']].flatMap(([path, key]) => [
        ['GET', new RegExp(`^user/${path}/all$`), ({ db, headers }) => {
            const user = requireUser(db, headers);
            const ids = db[key][user.id] || [];
            return ok(paginate(ids.map(id => PRODUCTS.find(prod => prod.id === id)).filter(Boolean)
                .map(prod => ({ id: prod.id, product_id: prod.id, product: productSummary(prod) }))));
        }],
        ['POST', new RegExp(`^user/${path}/action$`), ({ db, body, headers }) => {
            const user = requireUser(db, headers);
            const id = findProduct(body.product_id).id;
            const ids = db[key][user.id] || [];
            db[key][user.id] = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
            saveDb(db);
            return ok(db[key][user.id]);
        }],
    ]),

    ['GET', /^user\/store\/following-list$/, ({ db, headers }) => {
        const user = requireUser(db, headers);
        return ok(paginate((db.follows[user.id] || []).map(storeOf).filter(Boolean)
            .map(store => ({ id: store.id, slug: store.slug, store: storeData(store) }))));
    }],

    ['POST', /^user\/store\/follow$/, ({ db, body, headers }) => {
        const user = requireUser(db, headers);
        const id = Number(body.store_id);
        const ids = db.follows[user.id] || [];
        db.follows[user.id] = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
        saveDb(db);
        return ok(db.follows[user.id]);
    }],

    ['POST', /^contact$/, () => ok(true, 'Thanks for reaching out! (Demo mode: the message was not sent.)')],

    ['GET', /^user\/user-vouchers$/, () => ok(paginate(VOUCHERS))],
];

/**
 * Handles one API request.
 * @param {{method: string, path: string, query?: object, body?: object, headers?: object}} req
 *   `path` is relative to API_URL, e.g. "product/12".
 * @returns {{status: number, data: object}} HTTP status and response body.
 */
export function handleMockRequest({ method, path, query = {}, body = {}, headers = {} }) {
    const db = loadDb();
    const cleanPath = path.replace(/^\/+|\/+$/g, '');
    for (const [routeMethod, pattern, handler] of routes) {
        if (routeMethod !== method.toUpperCase()) continue;
        const match = cleanPath.match(pattern);
        if (!match) continue;
        try {
            return { status: 200, data: handler({ db, query, body, headers, params: match.slice(1) }) };
        } catch (err) {
            if (err instanceof MockHttpError) {
                return { status: err.status, data: { status: err.status, message: err.message, data: null } };
            }
            throw err;
        }
    }
    return { status: 404, data: { status: 404, message: `Mock API: no handler for ${method.toUpperCase()} ${cleanPath}`, data: null } };
}
