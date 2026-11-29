// Static demo catalog used by the mock API (mock/api.js) and the image
// generator (scripts/generate-mock-images.mjs). Image paths are relative to
// MEDIA_BASE, which points at /public/mock/ while mock mode is on.

export const CATEGORIES = [
    {
        id: 1, slug: 'electronics', title: 'Electronics', emoji: '📱', color: '#E3EDFD',
        child: [
            { id: 101, slug: 'mobiles-tablets', title: 'Mobiles & Tablets' },
            { id: 102, slug: 'audio-wearables', title: 'Audio & Wearables' },
            { id: 103, slug: 'computer-accessories', title: 'Computer Accessories' },
        ],
    },
    {
        id: 2, slug: 'fashion', title: 'Fashion', emoji: '👕', color: '#FDE8E8',
        child: [
            { id: 201, slug: 'mens-clothing', title: "Men's Clothing" },
            { id: 202, slug: 'womens-clothing', title: "Women's Clothing" },
            { id: 203, slug: 'shoes-bags', title: 'Shoes & Bags' },
        ],
    },
    {
        id: 3, slug: 'home-kitchen', title: 'Home & Kitchen', emoji: '🍳', color: '#FFF1DE',
        child: [
            { id: 301, slug: 'kitchen-appliances', title: 'Kitchen Appliances' },
            { id: 302, slug: 'home-decor', title: 'Home Decor' },
        ],
    },
    {
        id: 4, slug: 'beauty', title: 'Health & Beauty', emoji: '💄', color: '#FCE6F1',
        child: [
            { id: 401, slug: 'skincare', title: 'Skincare' },
            { id: 402, slug: 'makeup', title: 'Makeup' },
        ],
    },
    {
        id: 5, slug: 'sports-outdoors', title: 'Sports & Outdoors', emoji: '⚽', color: '#E2F5E8',
        child: [
            { id: 501, slug: 'fitness', title: 'Fitness' },
            { id: 502, slug: 'outdoor', title: 'Outdoor' },
        ],
    },
    {
        id: 6, slug: 'toys-baby', title: 'Toys & Baby', emoji: '🧸', color: '#EFE8FE',
        child: [
            { id: 601, slug: 'toys', title: 'Toys' },
            { id: 602, slug: 'baby-care', title: 'Baby Care' },
        ],
    },
    {
        id: 7, slug: 'groceries', title: 'Groceries', emoji: '🛒', color: '#ECF6DF',
        child: [
            { id: 701, slug: 'snacks', title: 'Snacks' },
            { id: 702, slug: 'beverages', title: 'Beverages' },
        ],
    },
    {
        id: 8, slug: 'books-stationery', title: 'Books & Stationery', emoji: '📚', color: '#E3F1F6',
        child: [
            { id: 801, slug: 'books', title: 'Books' },
            { id: 802, slug: 'stationery', title: 'Stationery' },
        ],
    },
];

export const BRANDS = [
    { id: 1, title: 'Nova', color: '#1F4FD8' },
    { id: 2, title: 'UrbanThread', color: '#B42318' },
    { id: 3, title: 'KitchenPro', color: '#C2410C' },
    { id: 4, title: 'GlowUp', color: '#BE185D' },
    { id: 5, title: 'ActiveFit', color: '#15803D' },
    { id: 6, title: 'PlayLand', color: '#6D28D9' },
    { id: 7, title: 'FreshFarm', color: '#4D7C0F' },
    { id: 8, title: 'PaperLeaf', color: '#0E7490' },
];

export const STORES = [
    {
        id: 1, slug: 'infusions-tech-official', name: 'Infusions Tech Official Store',
        created_at: '2023-02-14T10:00:00.000000Z',
    },
    {
        id: 2, slug: 'dhaka-gadget-house', name: 'Dhaka Gadget House',
        created_at: '2023-06-01T10:00:00.000000Z',
    },
    {
        id: 3, slug: 'style-corner', name: 'Style Corner BD',
        created_at: '2024-01-20T10:00:00.000000Z',
    },
];

// collections: 1 = Just For You, 2 = Trending, 3 = Top Selling
const p = (id, title, sub, brand_id, store_id, emoji, selling, offered, rating, stock, collections, features, extra = {}) => ({
    id, title, sub, brand_id, store_id, emoji, selling, offered, rating, stock, collections, features, ...extra,
});

export const PRODUCTS = [
    p(1, 'Nova X12 Smartphone 8GB/128GB', 'mobiles-tablets', 1, 2, '📱', 24999, 21499, 4.6, 25, [1, 2],
        ['6.5" AMOLED display, 120Hz', '50MP dual camera', '5000mAh battery with 33W fast charging'],
        { badge: 'Hot', attribute: [{ id: 1, title: 'Color', values: [{ id: 11, title: 'Black' }, { id: 12, title: 'Ocean Blue' }] }] }),
    p(2, 'Nova Tab 10 Wi-Fi Tablet', 'mobiles-tablets', 1, 2, '💻', 27999, 25499, 4.4, 12, [1],
        ['10.4" 2K display', 'Quad speakers', '7000mAh battery']),
    p(3, 'Nova Buds Pro Wireless Earbuds', 'audio-wearables', 1, 2, '🎧', 3499, 2299, 4.3, 60, [1, 3],
        ['Active noise cancellation', '30 hours total playtime', 'IPX5 water resistant'], { badge: 'Sale' }),
    p(4, 'Nova Fit 2 Smart Watch', 'audio-wearables', 1, 1, '⌚', 5999, 4499, 4.5, 40, [2, 3],
        ['1.8" display, 100+ sport modes', 'Heart rate & SpO2 tracking', '10-day battery life']),
    p(5, 'Nova 20000mAh Power Bank', 'computer-accessories', 1, 2, '🔋', 2499, 1799, 4.7, 80, [1, 3],
        ['22.5W fast charging', 'Dual USB + Type-C', 'Charges a phone 4-5 times'], { badge: 'Best Seller' }),
    p(6, 'Nova Wireless Mouse & Keyboard Combo', 'computer-accessories', 1, 2, '⌨️', 2199, 1650, 4.1, 35, [1],
        ['Silent keys', '2.4GHz receiver', '12-month battery life']),

    p(7, "UrbanThread Men's Cotton Polo Shirt", 'mens-clothing', 2, 3, '👕', 1290, 890, 4.2, 120, [1, 3],
        ['100% combed cotton', 'Regular fit', 'Machine washable'],
        { attribute: [{ id: 2, title: 'Size', values: [{ id: 21, title: 'M' }, { id: 22, title: 'L' }, { id: 23, title: 'XL' }] }] }),
    p(8, "UrbanThread Men's Slim Fit Denim Jeans", 'mens-clothing', 2, 3, '👖', 2490, 1890, 4.0, 70, [1],
        ['Stretch denim', 'Slim fit', '5-pocket design'],
        { attribute: [{ id: 3, title: 'Waist', values: [{ id: 31, title: '30' }, { id: 32, title: '32' }, { id: 33, title: '34' }] }] }),
    p(9, "UrbanThread Women's Embroidered Kurti", 'womens-clothing', 2, 3, '👗', 2190, 1590, 4.6, 45, [2, 3],
        ['Soft viscose fabric', 'Hand-finished embroidery', 'Relaxed fit'], { badge: 'New' }),
    p(10, 'UrbanThread Everyday Sneakers', 'shoes-bags', 2, 3, '👟', 3290, 2490, 4.4, 30, [1, 2],
        ['Breathable mesh upper', 'Cushioned sole', 'Lightweight'],
        { attribute: [{ id: 4, title: 'Size', values: [{ id: 41, title: '40' }, { id: 42, title: '41' }, { id: 43, title: '42' }] }] }),
    p(11, 'UrbanThread Canvas Backpack 25L', 'shoes-bags', 2, 1, '🎒', 1990, 1390, 4.3, 50, [1],
        ['Padded 15.6" laptop sleeve', 'Water-resistant canvas', 'Multiple pockets']),

    p(12, 'KitchenPro Electric Multifunction Curry Cooker', 'kitchen-appliances', 3, 1, '🍲', 2490, 1690, 4.5, 40, [1, 2, 3],
        ['1.5L non-stick inner pot', 'Boil, fry, steam and stew', 'Overheat protection'], { badge: 'Hot' }),
    p(13, 'KitchenPro Digital Air Fryer 4.5L', 'kitchen-appliances', 3, 1, '🍟', 9990, 7490, 4.7, 18, [2, 3],
        ['Up to 80% less oil', '8 cooking presets', 'Dishwasher-safe basket']),
    p(14, 'KitchenPro 1.8L Electric Kettle', 'kitchen-appliances', 3, 1, '☕', 1590, 1090, 4.2, 65, [1],
        ['Stainless steel body', 'Auto shut-off', 'Boils in under 5 minutes']),
    p(15, 'Ceramic Table Lamp with Fabric Shade', 'home-decor', 3, 1, '💡', 2290, 1790, 4.1, 22, [1],
        ['E27 bulb holder', 'Hand-glazed ceramic base', 'Warm, soft light']),
    p(16, 'Indoor Plant Pot Set (3 pcs)', 'home-decor', 3, 1, '🪴', 1490, 990, 4.4, 30, [2],
        ['Matte ceramic finish', 'Drainage holes', 'Three sizes']),

    p(17, 'GlowUp Vitamin C Brightening Serum 30ml', 'skincare', 4, 1, '🧴', 1450, 990, 4.5, 90, [1, 2, 3],
        ['15% vitamin C', 'Suitable for all skin types', 'Fragrance free'], { badge: 'Sale' }),
    p(18, 'GlowUp Daily Sunscreen SPF 50', 'skincare', 4, 1, '🌞', 990, 750, 4.6, 110, [1],
        ['Broad spectrum SPF 50 PA++++', 'No white cast', 'Lightweight gel texture']),
    p(19, 'GlowUp Matte Lipstick Set (4 shades)', 'makeup', 4, 1, '💄', 1290, 890, 4.2, 55, [1, 3],
        ['Long-lasting matte finish', 'Enriched with vitamin E', '4 everyday shades']),

    p(20, 'ActiveFit Non-Slip Yoga Mat 6mm', 'fitness', 5, 1, '🧘', 1690, 1190, 4.4, 40, [1, 2],
        ['6mm thick cushioning', 'Non-slip texture', 'Carry strap included']),
    p(21, 'ActiveFit Adjustable Dumbbells 2 x 10kg', 'fitness', 5, 1, '🏋️', 5490, 4290, 4.5, 15, [3],
        ['Adjustable plates', 'Anti-slip handle', 'Storage case included']),
    p(22, 'ActiveFit Size 5 Football', 'outdoor', 5, 1, '⚽', 1290, 950, 4.3, 60, [1],
        ['Machine-stitched PU', 'Size 5, match weight', 'Suitable for grass and turf']),
    p(23, 'ActiveFit Insulated Water Bottle 750ml', 'outdoor', 5, 1, '🥤', 990, 690, 4.6, 120, [1, 2],
        ['Keeps cold 24h / hot 12h', 'Leak-proof lid', 'BPA free']),

    p(24, 'PlayLand Classic Teddy Bear 40cm', 'toys', 6, 1, '🧸', 1190, 850, 4.8, 35, [1, 2],
        ['Super-soft plush', 'Child-safe materials', 'Perfect gift']),
    p(25, 'PlayLand Building Blocks Set (250 pcs)', 'toys', 6, 1, '🧱', 1890, 1390, 4.5, 28, [1, 3],
        ['250 colorful pieces', 'Compatible with major brands', 'Ages 4+']),
    p(26, 'PlayLand Baby Care Gift Box', 'baby-care', 6, 1, '🍼', 2490, 1990, 4.4, 20, [2],
        ['Feeding bottle, bib and towel', 'BPA-free materials', 'Gift-ready box']),

    p(27, 'FreshFarm Premium Mixed Nuts 500g', 'snacks', 7, 1, '🥜', 1250, 990, 4.6, 75, [1, 3],
        ['Almonds, cashews and raisins', 'Lightly roasted', 'Resealable pack']),
    p(28, 'FreshFarm Assam Black Tea 400g', 'beverages', 7, 1, '🍵', 520, 420, 4.4, 140, [1],
        ['Strong and rich', 'Hand-picked leaves', 'Makes 200 cups']),

    p(29, 'Bestselling Novel Collection (Box of 3)', 'books', 8, 1, '📖', 1500, 1150, 4.7, 26, [1, 2],
        ['Three bestselling paperbacks', 'Gift box packaging', 'English edition']),
    p(30, 'PaperLeaf Premium Notebook & Pen Set', 'stationery', 8, 1, '📒', 690, 490, 4.3, 95, [1, 3],
        ['A5 dotted notebook, 200 pages', 'Smooth gel pen', 'Hardcover']),
];

// Hero sliders and banners rendered by scripts/generate-mock-images.mjs.
export const BANNERS = {
    main: [
        { id: 1, image: 'hero-1.webp' },
        { id: 2, image: 'hero-2.svg', title: 'Mega Gadget Week', subtitle: 'Up to 40% off smartphones & audio', emoji: '📱', from: '#1F2A44', to: '#3B5BDB' },
        { id: 3, image: 'hero-3.svg', title: 'New Season Fashion', subtitle: 'Fresh styles from ৳590', emoji: '👗', from: '#7F1D1D', to: '#E11D48' },
    ],
    right_top: { id: 4, image: 'side-1.svg', title: 'Beauty Deals', subtitle: 'Save up to 35%', emoji: '💄', from: '#831843', to: '#DB2777' },
    right_bottom: { id: 5, image: 'side-2.svg', title: 'Home Essentials', subtitle: 'From ৳490', emoji: '🏠', from: '#7C2D12', to: '#EA580C' },
    banners: [
        { id: 6, image: 'banner-brands.svg', title: 'Shop by Brand', subtitle: 'Top brands, best prices', emoji: '🏷️', from: '#111827', to: '#374151' },
        { id: 7, image: 'banner-wide-1.svg', title: 'Free delivery inside Dhaka', subtitle: 'On orders over ৳1,500', emoji: '🚚', from: '#064E3B', to: '#10B981' },
        { id: 8, image: 'banner-wide-2.svg', title: 'Cash on delivery, all over Bangladesh', subtitle: 'Pay when your order arrives', emoji: '💵', from: '#1E3A8A', to: '#0EA5E9' },
    ],
};

export const SOCIAL = [
    { id: 1, title: 'Facebook', image: 'social-facebook.svg', link: 'https://www.facebook.com', color: '#1877F2', letter: 'f' },
    { id: 2, title: 'Instagram', image: 'social-instagram.svg', link: 'https://www.instagram.com', color: '#E1306C', letter: 'ig' },
    { id: 3, title: 'YouTube', image: 'social-youtube.svg', link: 'https://www.youtube.com', color: '#FF0000', letter: '▶' },
];
