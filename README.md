# Shobhaat frontend

The shop customers use. Next.js 14 (App Router), exported as a static site, built with Ant
Design. The store's admin panel is a separate app,
[shophut-admin](https://github.com/Infusionstech-dev/shophut-admin). All data comes from the v2 API in
[`../backend-v2`](../backend-v2/README.md), there's no database here.

## Requirements

- Node.js 18.17 or newer
- Yarn 1 (`npm install -g yarn`)
- The v2 backend (`../backend-v2`) running on http://localhost:5000. For sample products, load its
  demo catalog: see [Demo data](#demo-data)

## Running it

```bash
cd frontend
yarn install
yarn dev          # http://localhost:5177
```

The admin panel runs on its own (http://localhost:5178 in development): see
[shophut-admin](https://github.com/Infusionstech-dev/shophut-admin).

## Configuration

The defaults point at the local backend. To change them, copy `.env.example` to `.env.local`
(development) or `.env.production.local` (production builds).

| Variable | Default | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000/api/v1/` | The v2 API (`../backend-v2`) |
| `NEXT_PUBLIC_MEDIA_URL` | `http://localhost:5000/media/` | Where uploaded images are served: the v2 API's `/media/` in development, the image bucket's public address in production |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:5177` | The shop's own address, used for the canonical URL, link previews, `robots.txt` and the sitemap. Set it for production builds |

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
  with the choice as text (`"Size: L"`), which the cart, checkout, My Orders and Track Order show
  under the product name.
- Errors: API errors have a readable `message`, which the pages show with antd's `message`.

See also [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

## Admin panel

The admin panel used to live here under `/admin`. In December 2026 it moved to its own React app,
[shophut-admin](https://github.com/Infusionstech-dev/shophut-admin) (SH-171), with its own
address. This site no longer has any `/admin` pages; the new panel redirects old `/admin/...`
paths to the same screen, so bookmarks only need the new address.

Invoices are printed there too, from an order's screen (Order actions > Print invoice, SH-174). The
shop's My Orders page no longer has a Print button.

## Folder structure

```
frontend/
  app/                   routes (App Router); layout.js has the site metadata
  components/
    Auth/                login, register, forgot password, Google login button
    Home/                home page sections and sliders
    Products/            listing and product page wrappers
    Input/               contact form, order tracking, price filter
    common/              Layout, Navbar, Footer, ProductCard, search box, breadcrumbs
    utils/               cart, checkout, profile tabs, store page, listing, product details
  constant/apiEndpoint.js   API_URL, MEDIA_BASE, FRONTEND_URL, NAME
  context/AppContext.js     shared state and the login-token interceptor
  utils/helper.js           price, date, order status and browser-token helpers
  styles/                   SCSS
  public/                   logo, icons, payment badges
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

The header, footer and store logos come from the backend (in the admin panel: Appearance > Site
Identity and Products > Stores).

The copyright line comes from the "Copyright text" setting (Settings > General, currently
"Shobhaat"). It's shown in the footer (`components/common/Footer.jsx`) and on the login,
register and forgot password pages (`components/Auth/`). The year (2026) is written in those four
files.

The shop's name, "Shobhaat", is `NAME` in `constant/apiEndpoint.js`. Page titles and link
previews (`app/layout.js`), the search box, "Welcome to Shobhaat" on the account pages, the
information pages under `app/page/` and the order QR code use it. The admin panel and the emails to
customers use the Site Title from Settings > General instead.

The old template's contact details are still used in a few places:

| Detail | Where |
|---|---|
| Phone number and address | Contact page (`components/Input/Contact.jsx`) |
| Phone number, and the address in the QR code | Order QR code (`components/utils/MyOrder.jsx`) |
| WhatsApp number (`8801829003004`) | WhatsApp buttons on the checkout and order pages (`components/utils/ShippingManagement.jsx`, `EasyCheckout.jsx` and `MyOrder.jsx`) |
| The stores' WhatsApp number | "WhatsApp Us" on product pages. Each store has its own, set in the admin panel (Products > Stores); the demo stores (the backend's `npm run seed`) all have the template's number |

The template's email address was removed, so the shop shows no email address until one is added.
The information pages are also still the template's text: the FAQ describes the template itself
(Laravel, Nuxt, licences), and the privacy policy ends with the template's note that it should be
customized.

## Demo data

The shop always talks to the backend; it has no demo mode of its own (the in-browser mock API was
removed in SH-148). For a shop full of sample products, load the backend's demo catalog, the same
one Django had: 30 products with pictures, banners, menus and coupons.

```bash
cd ../backend-v2
npm run migrate
npm run seed -- --demo-user     # also the customer demo@picnpick.com / demo12345
```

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
- `yarn lint` and `yarn build` pass. The 8 warnings left are hook dependencies
  (`react-hooks/exhaustive-deps`). The missing ones are Ant Design form instances and fetch
  functions defined in the component. They are left as they are: adding them changes when the
  effects run, which needs a check of each page. Plain `<img>` tags
  are allowed (`.eslintrc.json`): `next/image` optimises images through a server, which a static
  export doesn't have, and the pictures come from the API or the image bucket. Ant Design prints
  some deprecation warnings in the browser console during development.
