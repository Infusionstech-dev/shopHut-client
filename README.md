# Shobhaat frontend

The shop customers use, plus the store's admin panel under `/admin`. Next.js 14 (App Router),
exported as a static site. The shop uses Ant Design; the admin panel follows the look of the
WordPress/WooCommerce admin. All data comes from the v2 API in
[`../backend-v2`](../backend-v2/README.md), there's no database here.

## Requirements

- Node.js 18.17 or newer
- Yarn 1 (`npm install -g yarn`)
- The backend running on http://localhost:5000 (unless you use [demo mode](#demo-mode-no-backend))

## Running it

```bash
cd frontend
yarn install
yarn dev          # http://localhost:5177
```

The admin panel is at http://localhost:5177/admin. Log in with a staff account; the first one is
created with `npm run create-admin` in `backend-v2/`.

## Configuration

The defaults point at the local backend. To change them, copy `.env.example` to `.env.local`
(development) or `.env.production.local` (production builds).

| Variable | Default | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000/api/v1/` | The v2 API (`../backend-v2`) |
| `NEXT_PUBLIC_MEDIA_URL` | `http://localhost:5000/media/` | Where uploaded images are served: the v2 API's `/media/` in development, the image bucket's public address in production |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:5177` | The shop's own address, used for the canonical URL, link previews, `robots.txt` and the sitemap. Set it for production builds |
| `NEXT_PUBLIC_USE_MOCK` | `false` | `true` runs the shop without a backend ([demo mode](#demo-mode-no-backend)). The admin panel always needs the backend |

`NEXT_PUBLIC_*` values are compiled into the JavaScript, so restart `yarn dev` or rebuild after
changing them.

## Scripts

| Command | |
|---|---|
| `yarn dev` | Dev server on port 5177 |
| `yarn build` | Static export to `out/` (doesn't need the API). Stop `yarn dev` first, both write to `.next/` |
| `yarn lint` | ESLint with the Next.js rules |

`yarn start` doesn't work with a static export. To preview a build, run `npx serve out`.

## Pages

| Route | Page | Notes |
|---|---|---|
| `/` | Home | Banners, three product rails, featured brands |
| `/products` | Product listing | Filters are in the URL: `category` (slug), `brand` (ids), `collection(s)`, `min`, `max`, `rating`, `sortby`, `page` |
| `/products/details?product_id=<id>` | Product | Gallery, options (a value of each has to be picked), add to cart, buy now, wishlist, recommendations |
| `/categories`, `/brands` | All categories / brands | |
| `/shop/details?slug=<slug>` | Seller page | Following a store needs a login |
| `/flash-sale` | Flash sale | Placeholder ("no product found") |
| `/cart` | Cart | Tick lines, change quantities, go to checkout. Each line shows the options picked |
| `/shipping` | Checkout | Address and delivery area for the ticked lines, optional coupon, confirm |
| `/easy-checkout` | Buy-now checkout | For the product bought with "Buy Now" (coupons work here too) |
| `/track-order` | Order tracking | By order number (with or without the leading `#`), shows progress only |
| `/login`, `/register`, `/forgot-password` | Accounts | Register and password reset use a 6-digit code sent by email |
| `/profile?tab=...` | My account | `1` profile and password, `3` vouchers, `4` orders (`&order_id=<id>` for one order), `5` followed stores, `6` wishlist, `7` compare list. Tabs 1, 5, 6 and 7 need a login; orders also work for guests on the same browser |
| `/page/about`, `contact`, `faq`, `help`, `privacy-policy`, `refund-policy`, `sitemap` | Information pages | The text is in the page files (`app/page/*/page.js`); the contact form posts to the API |
| `/admin/...` | Admin panel | See [Admin panel](#admin-panel) |
| `/checkout` | Redirect | Sends old links to `/shipping` |

## Talking to the backend

- Components call the API directly with axios, e.g. `` axios.get(`${API_URL}home`) ``. Endpoints
  and response shapes are in [docs/API.md](../docs/API.md).
- Guest carts: on the first visit `getLocalToken()` (`utils/helper.js`) saves a random `user_token`
  in `localStorage`. Carts, checkout and order history use it, so people can buy without an
  account.
- Login: the token returned by sign-in is saved as `localStorage.token`. An axios interceptor in
  `context/AppContext.js` adds `Authorization: Bearer <token>` to API requests, which also links
  new orders to the account.
- Shared data: `AppProvider` (`context/AppContext.js`) loads the site settings (logos, menus,
  footer, copyright text), the login state, the cart count and the wishlist, and shares them
  through `useAppContext()`.
- Images: the API returns relative paths (`products/product-12.svg`) and components prefix them
  with `MEDIA_BASE`.
- Product options: the product page sends the picked values by option title
  (`"options": {"Size": "L"}`) with add to cart and buy now. Cart lines and order items come back
  with the choice as text (`"Size: L"`), which the cart, checkout, My Orders, the invoice and Track
  Order show under the product name.
- Errors: API errors have a readable `message`, which the pages show with antd's `message`.

See also [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

## Admin panel

Lives in the same app under `/admin` and is modelled on the WordPress/WooCommerce admin. How to use
it: [docs/ADMIN_GUIDE.md](../docs/ADMIN_GUIDE.md). Its API: [docs/ADMIN_API.md](../docs/ADMIN_API.md).

| Route | Screen |
|---|---|
| `/admin/login` | Login page (WordPress style) |
| `/admin` | Dashboard: store status, sales chart, at a glance, recent orders, stock alerts, messages |
| `/admin/orders`, `/admin/orders/edit?id=`, `/admin/orders/new` | Orders list (status tabs, filters, preview, bulk actions), the order screen and Add Order |
| `/admin/customers`, `/admin/carts` | Customers grouped by phone number, open carts |
| `/admin/products`, `/admin/products/new`, `/admin/products/edit?id=` | Products list (Quick Edit, Bulk Edit) and the product editor |
| `/admin/products/categories`, `brands`, `stores`, `collections` | Categories, brands and stores (`?edit=<id>` opens one), home page collections |
| `/admin/analytics` (`?tab=stock`) | Sales reports with comparisons, stock report |
| `/admin/coupons`, `/admin/coupons/new`, `/admin/coupons/edit?id=` | Coupons |
| `/admin/appearance/banners`, `menus`, `identity` | Home banners, header/footer/social menus, logos |
| `/admin/messages` | Contact messages |
| `/admin/users`, `/admin/users/new`, `/admin/users/edit?id=`, `/admin/profile` | Users and roles, your own profile |
| `/admin/settings` (`?tab=shipping`, `?tab=integration`) | Site title and copyright text, shipping rules, Facebook Pixel |

How the code is organised:

- Routes are in `app/admin/`. `layout.js` loads the admin stylesheet, the `(panel)` route group
  wraps every screen in `components/Admin/AdminShell.jsx` (login check, top bar, side menu), and
  `login/` stands on its own. The pages are thin wrappers around `components/Admin/screens/*`, each
  guarded by the Django permission it needs (`RequirePerm`).
- `components/Admin/lib/api.js` is a separate axios instance for `NEXT_PUBLIC_API_URL` + `admin/`,
  so the shop's login token and the demo-mode adapter never touch admin requests. Saves that
  include images are sent as multipart, with the JSON in a `payload` part (`toPayload`).
- List screens keep their filters, search, sorting and page in the query string
  (`?status=draft&s=shirt&orderby=title&order=asc&paged=2`), the way WordPress does.
- The login token is kept as `admin_token` in `localStorage` ("Remember Me") or `sessionStorage`.
  A `401` sends you back to the login page.
- Styles are in `styles/admin/`, all scoped to `.wpa`, so the shop's CSS and the admin's don't mix.
- Shared UI is in `components/Admin/ui/`: list tables (status links, search, bulk actions, sortable
  columns, row actions, pagination, Screen Options), meta boxes, modals, the classic editor
  (Visual/Text), image and gallery fields, and the SVG charts.

## Folder structure

```
frontend/
  app/                   routes (App Router); layout.js has the site metadata
    admin/               admin panel routes ((panel)/ screens, login/)
  components/
    Admin/               admin panel: shell, screens/, ui/, lib/ (API client, hooks, menu)
    Auth/                login, register, forgot password, Google login button
    Home/                home page sections and sliders
    Products/            listing and product page wrappers
    Input/               contact form, order tracking, price filter
    common/              Layout, Navbar, Footer, ProductCard, search box, breadcrumbs
    utils/               cart, checkout, profile tabs, store page, listing, product details
  constant/apiEndpoint.js   API_URL, MEDIA_BASE, FRONTEND_URL, NAME, demo-mode switch
  context/AppContext.js     shared state and the login-token interceptor
  utils/helper.js           price, date, order status and browser-token helpers
  mock/                     demo-mode API (catalog.mjs, api.js, adapter.js)
  scripts/generate-mock-images.mjs
  styles/                   SCSS (styles/admin/ is the admin panel)
  public/                   logo, icons, payment badges, demo images
```

## Branding

Logo files:

| File | Used for |
|---|---|
| `public/images/logo.png` | Login, register and forgot password pages, and the header/footer until the site settings have loaded |
| `public/images/logo-mark.png` | Square bag icon in the middle of the order QR code |
| `public/favicon.ico`, `favicon.png`, `favicon-32x32.png` | Browser tab icon |
| `public/apple-touch-icon.png` | iPhone/iPad home screen icon |
| `public/image/og.png` | Link preview image (1200x630) |
| `public/mock/logo.png` | Logo in demo mode |

The header, footer and store logos come from the backend (in the admin panel: Appearance > Site
Identity and Products > Stores).

The copyright line comes from the "Copyright text" setting (Settings > General, currently
"Infusions Tech"). It's shown in the footer (`components/common/Footer.jsx`) and on the login,
register and forgot password pages (`components/Auth/`). The year (2026) is written in those four
files.

The shop's name, "Infusions Tech", is `NAME` in `constant/apiEndpoint.js`. Page titles and link
previews (`app/layout.js`), the search box, "Welcome to Infusions Tech" on the account pages, the
information pages under `app/page/` and the order QR code use it. The admin panel and the emails to
customers use the Site Title from Settings > General instead.

The old template's contact details are still used in a few places:

| Detail | Where |
|---|---|
| Phone number and address | Contact page (`components/Input/Contact.jsx`) |
| Phone number, and the address in the QR code | Printed invoice and order QR code (`components/utils/MyOrder.jsx`) |
| WhatsApp number (`8801829003004`) | WhatsApp buttons on the checkout and order pages (`components/utils/ShippingManagement.jsx`, `EasyCheckout.jsx` and `MyOrder.jsx`) |
| The stores' WhatsApp number | "WhatsApp Us" on product pages. Each store has its own, set in the admin panel (Products > Stores); the demo stores all have the template's number |

The template's email address was removed, so the shop shows no email address until one is added.
The information pages are also still the template's text: the FAQ describes the template itself
(Laravel, Nuxt, licences), and the privacy policy ends with the template's note that it should be
customized.

## Demo mode (no backend)

With `NEXT_PUBLIC_USE_MOCK=true` every API call is answered in the browser by a mock API (`mock/`).
Products, categories, brands and banners come from `mock/catalog.mjs`; carts, orders, accounts,
wishlist and followed stores are saved in `localStorage`. The admin panel still uses the real
backend, so its changes won't show in the shop while demo mode is on (it shows a warning about
this).

- Demo login: `demo@picnpick.com` / `12345678` (or register, any verification code works)
- To reset the demo data, delete the `picnpick_mock_db` key in localStorage (DevTools > Application)
- After editing `mock/catalog.mjs`, regenerate the placeholder images with
  `node scripts/generate-mock-images.mjs`

## Build and deploy

```bash
yarn build        # static site in out/
npx serve out     # preview it locally
```

Upload `out/` to any static host or serve it with nginx. Before building, set the `NEXT_PUBLIC_*`
variables for the live API and the shop's own address (`NEXT_PUBLIC_SITE_URL`). Full guide:
[docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md).

## Known issues

- Only cash on delivery works; no card payment gateway is connected, so checkout shows cash on
  delivery as the only method.
- The flash sale page is a placeholder.
- The delivery estimates ("Estimated arrival" on product pages, "Estimated delivery" on Track
  Order) are a fixed number of days, `DELIVERY_DAYS` in `utils/helper.js` (4), for every delivery
  area.
- The address book tab (`components/utils/MyAddress.jsx`) is switched off in
  `components/utils/Profile.jsx`.
- `yarn lint` passes with warnings (plain `<img>` tags, hook dependencies), and Ant Design prints
  some deprecation warnings in the browser console during development.
