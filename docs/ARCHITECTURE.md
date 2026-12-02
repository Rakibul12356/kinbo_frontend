# Kinbo Frontend — Architecture

This document explains how the Kinbo ecommerce **frontend** is built: which files do what, how data flows, and how to add new pages, sections, and filters.

---

## 1. Tech Stack

| Area | What we use | Why |
|---|---|---|
| Framework | **Next.js 16.4** (App Router, Turbopack) | Routing, server rendering, metadata |
| UI library | **React 19.3** | Component-based UI |
| Language | **TypeScript 5** | Type safety |
| Styling | **Tailwind CSS v4** (`@tailwindcss/turbopack`) | Utility-first styling |
| Server state | **TanStack Query v5** (+ Devtools) | API fetch, cache, loading states |
| HTTP client | **Axios** | Backend API calls |
| Icons | **lucide-react** | Icons across the app |
| Toast | **react-toastify v11** | Cart / success notifications |
| Lint | ESLint 9 + `eslint-config-next` | Code quality |

Important settings in `next.config.ts`:

- `cacheComponents: true` — Next.js 16 Cache Components. Dynamic routes that read `params` need either `generateStaticParams` or a `<Suspense>` boundary. Category routes use `generateStaticParams`.
- `partialPrefetching: true` — optimizes link prefetching.

> **Note:** This Next.js version differs from older docs. Before using a Next.js API, check `node_modules/next/dist/docs/` (also noted in `AGENTS.md`).

### Running the app

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
```

Backend base URL is set via `.env.local` (`BACKEND_URL` / `NEXT_PUBLIC_API_URL`). Browser calls usually go through the same-origin `/api/v1` rewrite.

---

## 2. Folder Structure

```
src/
├── app/                      # Next.js routes (routing + light data wiring only)
│   ├── layout.tsx            # Root layout: <html>, fonts, providers, CartDrawer, chat
│   ├── globals.css           # Tailwind import, brand colors, utilities
│   ├── page.tsx              # Home "/"
│   ├── categories/page.tsx   # All categories "/categories"
│   ├── category/
│   │   └── [slug]/
│   │       ├── page.tsx              # Category landing "/category/fashion-clothing"
│   │       └── [subSlug]/page.tsx    # Subcategory listing "/category/.../mens-fashion"
│   ├── products/             # "/products" and "/products/[id]"
│   ├── cart/, checkout/, account/, orders/, inbox/, contact/, payment/
│   ├── admin/                # Admin App Router pages
│   ├── error.tsx, not-found.tsx
│
├── components/
│   ├── layout/               # Navbar, Footer, PageLayout
│   ├── common/               # Breadcrumbs, SupportChatWidget, loaders
│   ├── sections/             # Reusable page blocks: banners, rows, shop-by-category
│   ├── filters/              # Config-driven FilterSidebar + price slider + logic
│   ├── modules/              # Feature modules: product/, cart/, home/
│   ├── dashboard/            # Admin shell pieces
│   └── ui/                   # Small generic UI: button, input, MediaUpload, …
│
├── views/
│   ├── admin/                # Admin screens
│   ├── auth/                 # Auth modal views
│   └── category/             # Per-category landing designs
│
├── lib/
│   ├── categories.ts         # Category + subcategory source of truth
│   ├── axios.ts              # Axios client (baseURL, token, 401, resolveAssetUrl)
│   ├── auth/                 # Auth store + route helpers
│   └── utils.ts              # formatPrice, calculateDiscount, cn
│
├── services/                 # API clients (products, orders, cart, returns, …)
├── hooks/                    # React Query + feature hooks
├── context/                  # Cart, language, etc.
├── providers/                # QueryProvider + CartProvider via AppProvider
└── types/ecommerce.ts        # Shared domain types
```

**Rule:** Keep `app/` thin — routes, metadata, and passing props into components. Real UI lives in `components/` and `views/`.

---

## 3. Rendering Model (Server vs Client)

In the App Router, components are **Server Components** by default. Add `"use client"` when you need state, effects, event handlers, or browser APIs.

| Where | Type | Why |
|---|---|---|
| `app/layout.tsx` | Server | HTML frame + providers |
| Category / listing route pages | Server | `params`, `generateStaticParams`, `generateMetadata` |
| `Navbar`, listings, filters, most sections | Client | Hover, scroll, filter state, React Query |
| `PageLayout`, `Breadcrumbs` | No directive | Usable from both server and client |

**Server → Client props rule:** Only **serializable** data (strings, numbers, arrays, plain objects) — not functions or React components (e.g. Lucide icons) as props from server to client.

---

## 4. Routing

| URL | File | What it shows |
|---|---|---|
| `/` | `app/page.tsx` | Home: hero, featured, catalog |
| `/categories` | `app/categories/page.tsx` | All category cards |
| `/category/[slug]` | `app/category/[slug]/page.tsx` | Category landing (`views/category/*`) |
| `/category/[slug]/all` | `app/category/[slug]/[subSlug]/page.tsx` | Full category listing + filters |
| `/category/[slug]/[subSlug]` | same | One subcategory listing + filters |
| `/products`, `/products/[id]` | `app/products/...` | Catalog / product detail |
| `/cart`, `/checkout`, `/payment/*`, `/account`, `/orders`, … | own folders | Commerce flows |
| `/admin/*` | `app/admin/...` | Admin dashboard |

**Category routing details:**

- `[slug]/page.tsx` — `generateStaticParams()` prerenders category slugs; renders via `CATEGORY_PAGES[slug]` registry or `notFound()`.
- `[subSlug]/page.tsx` — params include `all` plus each subcategory slug; `subSlug === "all"` means the whole category.
- Slugs come from names: `slugify("Men's Fashion") → "mens-fashion"`.
- Prefer helpers over hardcoded paths: `categoryHref`, `categoryListingHref`.

---

## 5. Layout System

### 5.1 Root layout (`app/layout.tsx`)

Wraps every page with:

- Font setup and CSS variables
- `AppProvider` = `QueryProvider` + `CartProvider`
- Global `CartDrawer` and support chat (storefront)
- Hydration safeguards for extension-injected DOM attributes

### 5.2 `PageLayout`

Shared frame: Navbar + content + Footer.

| Prop | Purpose |
|---|---|
| `children` | Page content |
| `onSearchChange?` | Wires Navbar search to this page |
| `className?` | Page background, etc. |

### 5.3 Navbar

- Logo, search, account / orders, cart badge
- Category bar with scroll arrows and collapse-on-scroll (hysteresis to avoid flicker)
- Desktop hover dropdown for subcategories
- Mobile hamburger menu

---

## 6. Category Data — Single Source of Truth (`lib/categories.ts`)

All categories, subcategories, icons, and accent colors are defined here via `defineCategory(...)`.

Used by: Navbar, menus, `/categories`, landings, filters, `generateStaticParams`, and product defaults.

**To add/rename a category or subcategory**, edit this file. For a new category landing, also add a view and register it (§7.5).

Helpers: `getCategoryBySlug`, `getSubcategory`, `categoryHref`, `categoryListingHref`, `CATEGORY_NAMES`, `ALL_PRODUCTS_SLUG`.

---

## 7. Page Design System — Shared Sections + Separate Pages

**Rule:** components are shared; each category landing is its own page file, composed from the same section building blocks.

### 7.1 Common sections (`components/sections/`)

| Component | Role | Main props |
|---|---|---|
| `BannerCarousel` | Auto-slide banners | `slides[]`, `autoPlayMs` |
| `ShopByCategory` | Subcategory tiles | `items[]`, tile/icon classes |
| `ProductRow` | Horizontal product row + “see all” | `title`, `products`, `seeAllHref` |
| `SubcategoryProductRows` | One `ProductRow` per subcategory with products | `category`, `products` |

Banner modes: text+image theme, or `fullImage: true` for designer full-bleed art.

### 7.2 Separate pages (`views/category/`)

Registry in `index.ts` maps slug → page component. Shared helpers live in `shared.ts` (`useCategoryProducts`, `subcategoryTiles`, `bestSellers`, `topDeals`, …).

### 7.3 Change one landing design

Edit only that `views/category/<Name>Page.tsx` — reorder/add/remove sections.

### 7.4 Add a new section type

1. Create `components/sections/<NewSection>.tsx` (props-driven, no hardcoding).
2. Import it into the pages that need it.

### 7.5 Add a new category

1. `defineCategory(...)` in `lib/categories.ts`
2. Create `views/category/<Name>Page.tsx`
3. Register in `views/category/index.ts`

Unregistered slugs 404 on purpose so unfinished designs do not go live.

---

## 8. Product Listing + Filter System

### 8.1 `ProductListing`

Shared listing UI for subcategory and “all” pages. Uses `PageLayout` internally.

| Prop | Purpose |
|---|---|
| `title`, `description?` | Heading |
| `breadcrumbs` | `{ label, href? }[]` |
| `query?` | API filters: `{ category, subcategory }` |
| `filterSections?` | Sidebar sections/order |

Internally: fetch via `useProducts`, apply client filters (`applyFilters`), sort, desktop sidebar / mobile drawer.

### 8.2 Config-driven `FilterSidebar`

Sidebar is driven by a **serializable config array**, so server pages can pass plain objects:

```ts
filterSections={[
  { type: "links", title: "Fashion & Clothing", links: [{ label, href, active }] },
  { type: "price" },
  { type: "discount", options: [10, 20, 30, 40, 50] },
  { type: "rating", options: [4, 3, 2] },
  { type: "facet", id: "tags", title: "Product Tags", field: "tags", searchable: true },
  { type: "availability" },
]}
```

Section types: `links`, `price`, `discount`, `rating`, `facet`, `availability`.

Filter logic lives in `filter-config.ts` (`FilterState`, `applyFilters`, `buildFacetOptions`, …).

**To add a new filter type:** extend the config type + `applyFilters`, then add UI in the sidebar `switch`.

---

## 9. Data Layer

```mermaid
flowchart LR
  Page["Page / View"] --> Hook["hooks/* (React Query)"]
  Hook --> Service["services/*.ts"]
  Service --> Axios["lib/axios.ts (apiClient)"]
  Axios --> API["Backend API via /api/v1 rewrite"]
```

### 9.1 Axios (`lib/axios.ts`)

- `baseURL` = `NEXT_PUBLIC_API_URL` (default `/api/v1`)
- Injects `Authorization: Bearer <token>` from `localStorage`
- Clears token on 401
- Strips manual `Content-Type` for `FormData`
- `resolveAssetUrl` / `resolveMediaUrl`: HTTPS as-is; `/uploads/...` → static origin

### 9.2 Services

Domain clients under `services/` (products, cart, orders, auth, returns, admin, …). Prefer mapping/normalizing API payloads here.

### 9.3 React Query

- Keys like `["products", "list", filters]`, `["orders", ...]`, `["admin", ...]`
- Typical defaults: multi-minute `staleTime`, limited retries
- Devtools available in development

### 9.4 Types (`types/ecommerce.ts`)

Shared types for `Product`, cart, orders, checkout summary, returns, admin analytics, etc. Category/subcategory **names** should match `lib/categories.ts` where used as display labels.

---

## 10. Client State — Cart (`context/cart-context.tsx`)

- Context API: cart items, add/update/remove, totals, drawer open state
- Logged-in users sync with backend cart; guests use `localStorage`
- Toasts on add; hydration-safe badges via `useIsClient()`
- Hook: `useCart()` from `hooks/use-cart.ts`

---

## 10b. Auth (real API)

Session token in `localStorage` (`token`) with profile hydration via `lib/auth/auth-store.ts`.

- Customer: account, checkout, orders
- Admin: `/admin/*` guarded by `RouteGuard step="admin"`
- Admin chrome: `DashboardShell` + `nav-config.ts`

---

## 11. Styling

- Tailwind v4 via `globals.css` + `@theme` tokens
- Brand: primary navy `#082F6B`, orange `#FF6B00`, bg `#F3F7FC`, border `#E5E7EB`, text `#1F2937`
- Utilities: `scrollbar-none`, dual-range price slider styles
- Layout width: `container mx-auto px-4 sm:px-6`

---

## 12. Conventions

- Props-driven sections/filters/listings — avoid hardcoded content
- Use URL helpers (`categoryHref`, …)
- Single sources of truth: categories in `lib/categories.ts`, HTTP in `services/`, fetch in `hooks/`
- Keep `app/` thin
- Server → Client: serializable props only
- Comment the “why”, not the obvious “what”
- After edits, run `npx tsc --noEmit`

---

## 13. Known Gaps / Follow-ups

- Some legacy unused UI files may still exist under older paths — prefer `modules/` and `common/`
- Navbar search is wired only on pages that pass `onSearchChange`; no dedicated `/search` yet
- Filter state is not persisted in the URL
- Prefer Cloudinary HTTPS images; re-upload broken legacy `/uploads/...` products in admin
- Backend latency can dominate perceived page speed; frontend mainly proxies `/api/v1`
