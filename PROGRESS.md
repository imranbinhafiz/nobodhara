# Nobodhara Pharmacy Platform — Progress Log

Frontend-only React demo (storefront + admin). Spec: the original brief (`test.md`). This file is updated after every working session.

## Status legend
- [x] done  - [~] partly done  - [ ] not started

---

## Session 1 (earlier work, found on audit)
- [x] Vite + React + Tailwind + Radix (shadcn-style) + Zustand + RHF/Zod + Recharts project setup
- [x] GitHub Pages config (`base: './'`, HashRouter, `.github/workflows/deploy.yml`)
- [x] Design tokens (`index.css`, `tailwind.config.js`), fonts (Manrope, Fraunces, Hind Siliguri)
- [x] Shared UI: Button, Field, Modal/ConfirmDialog, PageBits (PageHeader, Card, DataTable, Tabs, EmptyState), StatusBadge, Tracks, QtyStepper, ProductImage (local SVG illustrations), RxDropzone, Logo
- [x] Central store `useDemoStore.js` (persisted to LocalStorage): cart, wishlist, orders, prescriptions, purchases, FEFO sales, refunds, stock adjust, CRUD
- [x] Seed data (40 products, 13 categories, 8 suppliers, 15 customers, batches, sales, orders, expenses, prescriptions)
- [x] Utils: inventory (FEFO), analytics, calculations, currency, date, csv
- [x] Storefront pages written: Home, Products/Category, Product detail, Cart, Checkout, Prescription, Wishlist, Login/Register, Account (orders, order detail, profile, addresses), About/Offers/Privacy/Terms
- [x] Admin layout (collapsible sidebar, mobile drawer, global search, notifications, quick actions, view switch)
- [x] Admin pages written: Overview, Products, Inventory, Purchases

## Session 2
Found at start: `App.jsx` only routed Home / Products / Product / Cart.

- [x] Shared: SearchBox (+ Stat tile), Receipt (printable), print CSS in `index.css`
- [x] Admin pages written: Categories, Suppliers, Sales, POS, Orders, Customers, Prescriptions, Expenses, Payments, Reports, Staff & Roles, Settings
- [x] Settings actually used: invoice prefix/footer (POS invoice numbers, receipts), notification prefs (`alertsOf`), default min stock (new product form), delivery rules (cart/checkout), language EN/বাংলা (`useT` for nav)
- [x] Settings: Reset Demo Data (confirm dialog)

## Session 3 (this session)
Audit: every page file existed on disk and was consistent with the store/utils, but `App.jsx` still routed only 4 pages and this log was stale.

- [x] `App.jsx` rewritten: ALL routes wired
  - Store: `/`, `/products`, `/category/:slug`, `/product/:id`, `/cart`, `/checkout`, `/prescription`, `/wishlist`, `/login`, `/register`, `/offers`, `/about`, `/privacy`, `/terms`, `/account` (+ `orders`, `orders/:id`, `profile`, `addresses`)
  - Admin (`/admin/*`): overview, products, categories, inventory, purchases, suppliers, sales, pos, orders, customers, prescriptions, expenses, payments, reports, staff, settings
  - Proper 404 for both areas, scroll-to-top on navigation
- [x] Cross-checked imports/exports and every store action used by admin pages (all exist)
- [x] Checked data flow for the demo scenario (spec section 37): order → admin → status → delivered deducts FEFO stock → sale/report; purchase adds batches; POS sale deducts batches; refund returns to the same batches
- [x] README refreshed (two views, demo walkthrough, structure, backend migration note)
- [x] (done in Session 4) Store hardening: deep-merge persisted state so old LocalStorage data (missing `settings.notify`, `staff`) can't break. The `edit_file` call TIMED OUT twice (Claude Desktop MCP gave no response; `write_file` works fine). Pages already guard with `|| {}` / `|| 'INV'`, so this is optional hardening. Intended change in `useDemoStore.js`: replace `{ name: 'nobodhara-demo-v2' }` with `{ name: 'nobodhara-demo-v2', merge: (persisted, current) => ({ ...current, ...persisted, settings: { ...current.settings, ...persisted?.settings, notify: { ...current.settings.notify, ...persisted?.settings?.notify } }, staff: persisted?.staff || current.staff }) }`.
- [ ] Not verified by running: `npm install && npm run build` (no shell access from this tool).

## Session 4
- [x] Store hardening applied in `useDemoStore.js` (persist `merge` for `settings`, `settings.notify`, `staff`)
- [x] Product photos: renamed the files in `public/prdct_img/` to clean slugs (e.g. `comet.jpg`, `baby-diapers.jpg`, `hero-pharma.jpg`)
- [x] `ProductImage.jsx` rewritten: lookup = admin upload → exact product photo (`BY_BRAND`) → form/category photo (`BY_FORM`, `BY_CATEGORY`) → drawn SVG fallback. Exports `photoFor()` and `heroPhoto`
  - Exact matches: Zimax, Ceevit, Comet, diapers, hand sanitizer, lotion, sanitary pads, shaving gel, toothpaste, glucometer, test strips, thermometer, BP monitor, gloves, hot water bag, supplements
  - Digital Weighing Scale has no photo on purpose (keeps the drawn illustration)
  - Every category tile on the home page now resolves to a photo
- [x] Home page hero photo tried, then removed at the user's request (hero stays text-only)
- [x] Category tiles redo: moved the used photos from `public/shp by category/` into `public/prdct_img/` as `cat-*.jpg` (prescription, baby, devices, personal, mens, wellness, womens). Home "Shop by category" now uses `<CategoryImage>` (one styled photo per category, no pads / generic pack shots; Women's Care = hair-care photo)
- [x] Replaced low-quality product photos: toothpaste/mouthwash → `oral-care.jpg`; thermometer/BP monitor/oximeter → `cat-devices.jpg`; capsules → `cat-prescription.jpg`; baby wipes → pipette baby set
- [x] README rewritten for non-technical readers (what it is, how to open it, storefront + admin features, 5-minute tour, reset). The old technical README is now `DEVELOPER.md`
- [ ] Unused photos left in `public/shp by category/`: Bouillotte hot-water bag, ONESTEP gym. Not used yet in `prdct_img`: `N1 ...` (hair care), `OCBON` (loose pads), `Shombhob.com ...` (could not be opened by the file tool, check the filename). Add a photo for Digital Weighing Scale and Pulse Oximeter if wanted
- [ ] Leftover `src/StoreLayout.tmp` (copy of `layouts/StoreLayout.jsx`): safe to delete by hand

## Notes / decisions
- Stock is always derived from batches; sales allocate FEFO; profit = revenue − allocated batch cost.
- Online orders deduct stock only when marked Delivered (via the same FEFO builder).
- Prescriptions never auto-approve; transitions are explicit (see `rxNext` in the store).
- Archived sample sales/purchases (previous months) feed monthly charts only; they are read-only and not refundable.
- Inventory.jsx imports `MOVE` from `./Overview` (fine today, move to a shared file if it ever causes a cycle).

## Next steps
1. `npm install && npm run dev`, click through the demo scenario in the brief (section 37).
2. `npm run build` and fix anything it reports.
3. Apply the store hardening above if wanted.
