# Nobodhara (নবধারা) — Pharmacy Frontend Demo

A frontend-only demo of a pharmacy business: a customer storefront and an admin dashboard (inventory, purchases, POS, orders, prescriptions, reports) in one React app. All data is mock data kept in the browser (LocalStorage). No backend, no real payments, no real authentication.

> The business details are demo placeholders. Prices, stock and reviews are sample data, not real offers.

## Stack
React, Vite, JavaScript, React Router (HashRouter), Tailwind CSS, shadcn/ui-style components (Radix), Lucide icons, Recharts, React Hook Form + Zod, Zustand.

## Run locally
```bash
npm install
npm run dev      # opens on your network too, so you can test on your phone
npm run build    # production build into /dist
```

## Two views, one app
| View | URL (hash) | How to switch |
|------|------------|---------------|
| Customer storefront | `#/` | "Customer View" button in the admin header |
| Admin dashboard | `#/admin` | "Open Admin Dashboard" link in the storefront top bar |

## Demo walkthrough
1. Storefront → search a medicine → open it → add to cart → checkout → place the demo order (prescription items ask for a file; nothing is auto-approved).
2. Switch to Admin → **Orders** → open the new order → move it through Confirm → Process → Ready → Delivered. Delivering deducts stock (earliest expiry first) and records the sale.
3. **Inventory** → note the stock → **Purchases** → record a purchase → stock rises and a movement is logged.
4. **Point of Sale** → sell a product (barcode field works with the sample barcodes) → stock falls → print the receipt.
5. **Sales** / **Reports** → figures update from the transactions. Refund a sale to return units to their batches.
6. Back in the storefront → **Account → Orders** shows the status you set in admin.

Admin → **Settings → Reset demo data** restores the original sample data.

## Project structure
```
src/
  App.jsx               all routes (storefront + admin)
  layouts/              StoreLayout, AdminLayout
  pages/                storefront pages, account pages
  pages/admin/          Overview, Products, Categories, Inventory, Purchases, Suppliers,
                        Sales, POS, Orders, Customers, Prescriptions, Expenses,
                        Payments, Reports, Staff, Settings
  components/           Button, Field, Modal, PageBits, SearchBox, Receipt, ProductCard, ...
  data/                 sample products, categories, suppliers, customers, staff, seed
  store/useDemoStore.js single Zustand store, persisted to LocalStorage
  utils/                inventory (FEFO), analytics, calculations, currency, date, csv, i18n
```

Stock is never stored per product: it is derived from batches. Dashboard and report numbers are derived from sales, purchases and expenses, not hard-coded.

## Deploy to GitHub Pages
1. Push this project to a GitHub repository (branch `main`).
2. On GitHub: Settings → Pages → Source: **GitHub Actions**.
3. Every push to `main` builds and deploys automatically (`.github/workflows/deploy.yml`).

`vite.config.js` uses `base: './'` and the app uses `HashRouter`, so it works under any repository name and nested routes do not 404.

## Design rules
- Mobile-first: designed at 375px, then enhanced for tablet and desktop.
- 16px form inputs on mobile, 44px minimum tap targets, safe-area padding for notched phones.
- Palette and tokens live in `src/index.css`; Tailwind maps them in `tailwind.config.js`.

## Moving to a real backend later
Components read and write through the store actions (`placeOrder`, `completePosSale`, `addPurchase`, ...). Replace those actions with API calls (PERN) without changing the page components.
