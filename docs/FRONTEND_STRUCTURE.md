# Frontend Architecture & Directory Structure (Kinbo)

This document describes the Kinbo ecommerce frontend structure: routing layer, modular components, and state architecture.

---

## Full frontend tree

```text
/
├── public/                               # Static assets
│   ├── images/
│   │   ├── logo.png                      # Kinbo logo
│   │   └── placeholder / fallback images
│   └── icons/                            # Custom SVG / icon files
│
├── src/
│   ├── app/                              # Next.js App Router (routing layer)
│   │   ├── layout.tsx                    # Root layout (HTML, fonts, providers)
│   │   ├── globals.css                   # Tailwind v4 + brand tokens
│   │   ├── not-found.tsx                 # Global 404
│   │   ├── error.tsx                     # Global error UI
│   │   │
│   │   ├── page.tsx                      # Home (/)
│   │   │
│   │   ├── products/                     # Catalog (/products)
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── [id]/                     # Product detail (/products/:id)
│   │   │       ├── page.tsx
│   │   │       ├── loading.tsx
│   │   │       └── not-found.tsx
│   │   │
│   │   ├── cart/                         # Cart page (/cart)
│   │   ├── checkout/                     # Checkout + success
│   │   ├── payment/                      # Stripe success / cancel
│   │   ├── orders/                       # Customer orders
│   │   ├── account/                      # Profile & addresses
│   │   ├── admin/                        # Admin routes
│   │   ├── careers/, contact/, about/, … # Content pages
│   │   └── …
│   │
│   ├── components/                       # Reusable UI layer
│   │   ├── ui/                           # Atoms (button, input, MediaUpload, …)
│   │   ├── layout/                       # Navbar, Footer, PageLayout
│   │   ├── common/                       # Global widgets / loaders
│   │   ├── dashboard/                    # Admin shell / charts / stats
│   │   ├── filters/                      # Listing filters
│   │   ├── sections/                     # Page section blocks
│   │   ├── modules/                      # Feature modules (home, product, cart)
│   │   ├── auth/                         # Auth forms / guards
│   │   └── admin/                        # Small admin-only pieces
│   │
│   ├── context/                          # Client global state (cart, language, …)
│   ├── hooks/                            # Custom hooks (products, cart, orders, …)
│   ├── lib/                              # Axios, auth store, categories, utils
│   ├── providers/                        # AppProvider, QueryProvider
│   ├── services/                         # Backend API service layer
│   ├── types/                            # TypeScript domain types
│   └── views/                            # Screen-level views (admin, auth, category)
│
├── docs/                                 # Project documentation
│   ├── ARCHITECTURE.md
│   ├── FRONTEND_STRUCTURE.md
│   ├── FRONTEND_API_DOCUMENTATION.md
│   ├── STRIPE_PAYMENT_DOCUMENTATION.md
│   └── UPLOAD_DOCUMENTATION.md
│
├── .env.example
├── .env.local
├── next.config.ts
├── package.json
└── README.md
```

---

## Layer & module details

### 1. `src/app/` (Next.js 16 App Router)

- **`layout.tsx`**: Root layout — fonts, SEO metadata, `AppProvider` (Query + Cart), global widgets.
- **`globals.css`**: Tailwind v4 and brand palette (`primary`, `secondary`, backgrounds, borders).
- **`not-found.tsx` & `error.tsx`**: Global 404 and unhandled error screens.
- **`page.tsx`**: Home (`/`).
- **`products/`**: catalog search/filter (`/products`), detail (`/products/:id`), loading and not-found states.
- **`cart/`**: full-page cart (`/cart`).
- **`checkout/`**: shipping, payment method, order summary (`/checkout`) + COD success.
- **`payment/`**: Stripe success confirm + cancel/retry.
- **`admin/`**: dashboard, products, orders, returns, customers, reports, etc.
- **Content routes**: contact, careers, about, FAQ, policies, etc.

---

### 2. `src/components/` (modular UI)

#### a. `components/ui/` (atomic / reusable)

No business/shop logic — pure UI:

- **`button.tsx`**: variants (primary, secondary, outline, ghost, danger)
- **`input.tsx`**: text/search inputs + error rendering
- **`MediaUpload.tsx`**: single/multi image + resume upload helpers
- Skeletons, badges, drawers as needed

#### b. `components/layout/`

- **`Navbar.tsx`**: sticky header, logo, categories, search, cart
- **`Footer.tsx`**: links, copyright, extras
- **`PageLayout.tsx`**: shared Navbar + main + Footer frame

#### c. `components/common/`

- Support chat / scroll-to-top and shared loaders

#### d. `components/modules/` (feature modules)

- **`home/`**: hero, featured sections
- **`product/`**: card, grid, listing, filters wiring
- **`cart/`**: drawer + line items

#### e. `components/dashboard/` & `filters/` & `sections/`

- Admin shell/nav/charts
- Config-driven product filters
- Landing-page section blocks (banner, product rows, shop-by-category)

---

### 3. `src/context/` & `src/hooks/`

- **`cart-context.tsx`**: cart state; guest `localStorage` + logged-in API sync
- **`use-products.ts`**: TanStack Query product list/detail/categories
- **`use-cart.ts`**: thin `useCart()` accessor
- **`use-orders.ts`**, **`use-returns.ts`**, **`use-account.ts`**, etc.: feature data hooks
- **`use-debounce.ts`** / **`use-is-client.ts`**: UX / hydration helpers

---

### 4. `src/lib/` & `src/providers/`

- **`axios.ts`**: preconfigured API client + `resolveAssetUrl` / `resolveMediaUrl`
- **`auth/auth-store.ts`**: token/profile session for customer & admin
- **`categories.ts`**: category taxonomy source of truth
- **`utils.ts`**: `cn()`, `formatPrice()`, discount helpers
- **`app-provider.tsx`**: wraps Query + Cart for a clean root layout
- **`query-provider.tsx`**: TanStack Query client

---

### 5. `src/services/` & `src/types/`

- **Services**: `product`, `cart`, `order`, `auth`, `returns`, `admin`, `careers`, … — all backend HTTP
- **`ecommerce.ts`**: `Product`, `CartItem`, `Order*`, `CheckoutSummary`, return types, etc.

---

### 6. Color / theme reference (`globals.css`)

- **Primary**: `#082F6B`
- **Secondary**: `#FF6B00`
- **Hover orange**: `#E85D00`
- **Light blue background**: `#F3F7FC`
- **Main text**: `#1F2937`
- **Border**: `#E5E7EB`
