# QUICKEE

Good things for the everyday. QUICKEE is a fictional everyday-goods storefront with a complete shopping flow: browse, bag, coupons, checkout, and a mocked payment success receipt.

Built as an engineering assignment. No backend, no real payments, and no real card data.

## What is included

- 16 products across Footwear, Accessories, Home, and Prints, with variant selection (size, colour, finish) and MRP/discount pricing.
- Product listing with search, category filters, sorting by price and discount, skeleton loading, and empty states.
- Add-to-bag dialog with variant and quantity editing, quantity merging when the same variant is re-added, and variant changes from the bag.
- Bag with line items, quantity steppers, remove with undo, save for later, delivery-progress messaging, and a full price breakdown.
- Coupons with available/unavailable splits, best-offer highlighting, flat and percentage discounts with caps, expiry handling, manual code entry, copy-to-clipboard, and expandable terms.
- Checkout with saved/new addresses, delivery slots, UPI apps/UPI ID, cards with brand detection and manual entry, net banking quick picks/full list, and cash on delivery limited to orders under ₹5,000.
- Mock payment processing, a simulated UPI decline, an order confirmation screen, receipt download/share, and localStorage persistence for the cart, wishlist, addresses, preferences, and last order.
- Responsive layouts from 320px through wide desktops, keyboard focus states, labels, and accessible dialogs/steppers/progressbars.

## Stack

- React 19 + TypeScript + Vite 6
- React Router 6
- Vitest for unit tests
- ESLint with TypeScript and React hooks/refresh plugins

## Getting started

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

Other commands:

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
npm test
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Typecheck and produce a production build in `dist` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run the TypeScript project checks |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest tests once |

## Pricing and coupon rules

- Product prices are calculated from the base price plus variant deltas; MRP is shown struck through with the discount percentage.
- Free delivery applies when the merchandise subtotal is at least ₹999. Otherwise delivery is ₹49.
- One coupon can be applied at a time. Coupons apply to the post-product-discount subtotal, respect minimum spend and expiry, and cap percentage discounts where configured.
- The coupon page highlights the best available offer for the current bag and separates offers that are unavailable with a reason (minimum spend or expiry).
- Cash on delivery is available only when the amount payable is under ₹5,000. At ₹5,000 or more, COD is disabled and the checkout switches the user back to UPI if COD was selected.
- The Pay button shows the exact payable amount and is disabled until the selected payment method is valid.

Demo payment values:

- UPI decline: enter `fail@upi` when using a UPI ID.
- Card demo: `4111 1111 1111 1111`, any future MM/YY expiry, and a 3-digit CVV.
- Saved cards are mock metadata only; no card numbers are stored.

## Project structure

```text
src/
  App.tsx                 routing, providers, app shell
  main.tsx                entry point and global stylesheet
  styles.css              full responsive design system
  types.ts                domain types
  context/StoreContext.tsx cart, wishlist, orders, addresses, preferences, persistence
  data/products.ts        16 products and variants
  data/coupons.ts         coupon rules and expiry dates
  data/checkout.ts        delivery slots, UPI apps, banks, saved-card metadata
  lib/pricing.ts          cart totals, coupon resolution, best offer
  lib/validate.ts         address, card, UPI, and pincode validation
  lib/order.ts            order construction
  lib/receipt.ts          receipt text/download/share
  lib/format.ts           Indian currency/date formatting
  components/             shared UI, product cards, dialogs, summary, header/footer
  pages/                  listing, bag, coupons, checkout, success, wishlist, 404
public/
  products/               product photography
  fonts/                  local Instrument Serif and Inter files
```

Unit tests cover pricing, coupon edge cases, validation, and order construction.

## Persistence

The mock backend uses browser localStorage:

- `quikee.cart.v1` — cart items and applied coupon
- `quikee.wishlist.v1` — saved product IDs
- `quikee.addresses.v1` — saved addresses and selected address
- `quikee.last-order.v1` — most recent order
- `quikee.prefs.v1` — last payment method

Stored data is sanitized on load: unknown products/variants are dropped, quantities are clamped, invalid addresses are ignored, and invalid payment preferences fall back to UPI. Cart data survives refresh and restart in the same browser. To reset the demo, clear site data for the origin or run `localStorage.clear()` in devtools.

The last order is retained so the confirmation screen can be refreshed or shared later. Continuing shopping clears the cart and coupon but keeps the last order for receipt access.

## Responsive and accessibility

- Layouts adapt from small phones through 1440px desktops, including a fixed mobile summary bar on checkout with a summary dialog.
- Fonts, spacing, and controls scale cleanly at 320px and above; the audited layouts showed no horizontal overflow from 320px to 1440px.
- Form fields have labels, invalid states, and error messages; icons have labels; dialogs use native modal semantics; steppers and progress bars have accessible names/values.
- The interface respects reduced-motion preferences.

During development, the UI flows were exercised in headless Chromium: add/edit/merge variants, undo/remove, save for later, coupon apply/remove/expired codes, UPI decline and success, address creation/validation, card validation and payment, receipt download, refresh persistence, and checkout/bag/coupon/success layouts at 320–1440px. The unit suite has 23 passing tests.

## Deployment

The production build is static. There are no runtime secrets or backend services; payments, addresses, and orders are entirely mock/local.

### GitHub Pages (project site)

The included workflow (`.github/workflows/deploy-pages.yml`) builds with the `/QUICKEE/` base and deploys `dist` on pushes to `main` or manual runs. Enable Pages with the workflow as the source once, then every push to `main` publishes the site.

- Live site: `https://raviseshu.github.io/QUICKEE/`
- Build command: `npx vite build --base=/QUICKEE/` (the workflow runs this)
- Output directory: `dist`
- The build writes `dist/404.html` as a copy of `index.html` because GitHub Pages does not support SPA rewrites; deep routes such as `/QUICKEE/checkout` load the app through that fallback.

For Vercel or Netlify, serve `dist` at the domain root:

- Build command: `npm run build`
- Output directory: `dist`
- For SPA routes, configure a fallback/rewrite from all paths to `/index.html` if your host does not do this automatically. (`npm run build` produces root-relative assets; the GitHub Pages build uses the `/QUICKEE/` base.)

## Notes and trade-offs

- localStorage-only: there is no accounts system, server-side cart, order history, or cross-device sync.
- Product and coupon data are static TypeScript data; adding products means adding data and an image under `public/products`.
- Address validation is format-based (required fields, pincode length) and does not call a pincode or address service.
- The last order is a single local record, not a full order history.
- Saved cards are mock records (brand, last four, expiry); no real or sensitive card data is collected.
- The visual design uses local fonts and Unsplash-licensed product photography; see `CREDITS.md`.

## Credits

Fonts: Instrument Serif and Inter, served locally under the SIL Open Font License. Product photography credits are in `CREDITS.md`.