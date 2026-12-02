# Kinbo — Full-Stack Ecommerce (Frontend)

Multi-category ecommerce for Bangladesh: customer storefront, COD + Stripe checkout, and an admin operations dashboard.

**Live frontend:** [https://kinbofrontend.vercel.app](https://kinbofrontend.vercel.app/)  
**Live backend:** [https://kinbo-backend-zeta.vercel.app](https://kinbo-backend-zeta.vercel.app/)

---

## Why this project

Built as a production-style ecommerce frontend that talks to a real Express API (auth, catalog, cart, orders, returns, uploads, Stripe). Focus areas:

- End-to-end shopping flow (browse → cart → checkout → orders)
- Admin catalog & order lifecycle management
- Hybrid payments: Cash on Delivery + Stripe Checkout Session
- Cloudinary-backed image uploads with legacy `/uploads` URL resolution
- Same-origin Next.js proxy to avoid browser CORS issues

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | **Next.js 16** (App Router, Turbopack) |
| UI | **React 19**, **Tailwind CSS 4**, Lucide |
| Data | **TanStack Query**, **Axios** |
| i18n | **i18next** (EN / AR) |
| Charts / UX | Recharts, react-toastify, SweetAlert2 |

---

## Features

### Storefront
- Product listing, detail, categories & filters
- Cart (guest merge → logged-in server cart)
- Checkout with delivery zones + **first-order free delivery**
- Payment: **COD** or **Stripe card** (hosted Checkout)
- Orders timeline, cancel / return (3-day window), reviews
- Account: profile avatar upload, addresses, wishlist hooks

### Admin
- Dashboard KPIs & charts
- Products / categories (multipart image upload)
- Orders status pipeline + payment method/status
- Returns approve / reject
- Customers, reviews, notifications, reports, careers

---

## Getting started

```bash
npm install
cp .env.example .env.local   # if needed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build
npm start
```

### Environment

```env
# Browser → same-origin proxy (recommended)
NEXT_PUBLIC_API_URL=/api/v1

# Next rewrite / server → real API
BACKEND_URL=https://kinbo-backend-zeta.vercel.app

# Absolute host for legacy /uploads/... paths
NEXT_PUBLIC_STATIC_URL=https://kinbo-backend-zeta.vercel.app
```

`next.config.ts` rewrites `/api/v1/*` and `/uploads/*` to `BACKEND_URL`.

---

## Main routes

| Area | Paths |
|------|--------|
| Home / auth | `/`, `/?auth=login` |
| Catalog | `/products`, `/products/[id]` |
| Cart / checkout | `/cart`, `/checkout`, `/payment/success`, `/payment/cancel` |
| Orders / account | `/orders`, `/orders/[id]`, `/account` |
| Admin | `/admin/dashboard`, `/admin/products`, `/admin/orders`, `/admin/returns`, … |

---

## Documentation

All project docs live in [`docs/`](./docs/):

| Doc | Description |
|-----|-------------|
| [Architecture](./docs/ARCHITECTURE.md) | How the frontend is structured |
| [Frontend structure](./docs/FRONTEND_STRUCTURE.md) | Folder & routing map |
| [API reference](./docs/FRONTEND_API_DOCUMENTATION.md) | Backend REST contract |
| [Stripe + COD](./docs/STRIPE_PAYMENT_DOCUMENTATION.md) | Payment flows |
| [Uploads](./docs/UPLOAD_DOCUMENTATION.md) | FormData + Cloudinary URLs |

---

## Project layout (high level)

```text
src/
  app/           # Next.js App Router pages
  components/    # UI + feature modules
  services/      # Axios API clients
  hooks/         # TanStack Query hooks
  context/       # Cart, language, etc.
  views/admin/   # Admin screens
docs/            # API & architecture documentation
```

---

## Notes for reviewers

- This repo is the **frontend**. Backend is deployed separately and documented under `docs/`.
- Images: new uploads return **Cloudinary HTTPS** URLs; `resolveAssetUrl` / `resolveMediaUrl` still support legacy `/uploads/...` paths.
- Stripe: frontend redirects to `payment.checkoutUrl`; success page calls confirm API. Secret keys stay on the backend.

---

## License

Private / portfolio project — not licensed for redistribution unless stated otherwise.
