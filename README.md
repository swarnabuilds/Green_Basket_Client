# GreenBasket — Smart Grocery Marketplace & Delivery (Client)

GreenBasket is a full-stack grocery e-commerce marketplace connecting customers with local stores. Customers browse fresh groceries, get personalized help from a Gemini-powered AI grocery assistant, and pay with **Cash on Delivery**, **Stripe Checkout**, or **bKash**. Store Managers manage their own store's products and orders, and Admins oversee the entire platform.

## Submission Information

| Item | Value |
| --- | --- |
| **Live Site Link** | _Pending deployment (add your Vercel/production URL here)._ Local dev: `http://localhost:3000` |
| **Client GitHub Repository** | https://github.com/swarnabuilds/Green_Basket_Client |
| **Server GitHub Repository** | _Pending GitHub push (server repository is committed locally and ready to push)._ |
| **Backend API (local)** | `http://localhost:5000` |

## Demo Credentials

Use these accounts on the **Login** page (`/login`). All three roles are pre-seeded in MongoDB.

### Admin
- **Email:** `admin@greenbasket.com`
- **Password:** `Admin@123`
- **Dashboard:** Admin Overview (8 platform stats, Recharts revenue chart), Store Managers (activate/deactivate), Transactions (with payment-status filter), Coupons, Profile & password change.

### Store Manager
- **Email:** `manager@greenbasket.com`
- **Password:** `Manager@123`
- **Store:** `GreenBasket Fresh Market`
- **Dashboard:** Store Overview (8 store stats, Recharts sales chart, low-stock alerts, bestsellers), My Store products (own store only, add/edit/delete, numeric stock, ImgBB image upload), Manage Orders (store-scoped, status updates), Profile & password change.

### Customer (sample shopper)
- **Email:** `customer@greenbasket.com`
- **Password:** `Customer@123`
- **Dashboard:** Overview (order stats, Recharts spending & status charts), My Cart (+/− quantity, remove, totals), Checkout (delivery form, coupon, COD, Stripe or bKash), My Orders (cancel eligible orders), Profile & password change.

> Personal test accounts (`madhab@gmail.com` admin, `swarna@gmail.com` seller) also remain in the database.

---

## Purpose

- Give shoppers a fast, responsive storefront for discovering groceries, viewing real-time stock and discounts, and ordering for home delivery.
- Enforce strict role-based access control (Admin, Store Manager, Customer) with server-side data isolation.
- Keep all payment settlement, stock reservation, coupon validation and analytics on the server (Express + MongoDB aggregation), never trusting client claims of payment.

## Key Features

### Storefront & Layout
- Responsive **Navbar** with logo/brand, role-aware links (guest: Home, Shop, Login, Register; signed-in: Home, Shop, role Dashboard, profile dropdown, logout), and a **live cart count badge**.
- Public **Footer** with X logo (hidden on dashboard routes).
- **Home page:**
  - 3-slide animated grocery hero (heading, description, Shop Now CTA, smooth Motion transitions).
  - Dynamic **Featured Products** cards (image, name, store name, category, unit, price, discount, availability, Add to Cart).
  - **Special Offers** section (image, original & discounted prices, discount info, Shop Now).
  - **Why Choose GreenBasket** with all four benefits: **Fresh and Quality Products**, **Affordable Prices**, **Fast Home Delivery**, **Secure Payment System**.
  - Extra sections (categories, how-it-works, sustainability/CTA) and Motion/Framer Motion viewport + hover animations.
- **Shop page (`/shop`):**
  - Dynamic cards with image, name, category, unit, price, discount, availability and **View Details**.
  - Category filter pills, **store filter dropdown**, text search (multi-token), price range, minimum rating, in-stock and deals-only toggles, sorting, and server-side **pagination**.
  - Skeleton loading, empty/no-search-results states, retry on error.
- **Product Details (`/product/[id]`):**
  - Image, name, category, description, unit, regular & discounted price, stock, store information, quantity selector, Add to Cart (updates navbar badge), related products, reviews and wishlist toggle.
  - Guests are redirected to `/login?next=/product/<id>` and returned to the product after signing in.

### Authentication & Security
- **Better Auth + MongoDB** sessions with email/password and Google OAuth.
- **Login:** email, password, forgot-password link/reset flow, role/intended-route redirect (`?next=`), error toast, Register link, Google sign-in.
- **Register:** Name, Email, Photo URL, Password, Role (`Normal User` → `customer` or `Store Manager` → `seller`), inline password rules (≥6 characters, ≥1 uppercase, ≥1 lowercase — also enforced server-side via Better Auth hooks), error toasts, Login link, Google sign-in, and **redirect to Login after successful registration**.
- Deactivated accounts are blocked from creating sessions.

### Dashboards (all API-backed, MongoDB aggregation stats, Recharts charts, mobile-friendly tabs)
- **Admin:** 8 overview stats (`totalCustomers`, `totalStoreManagers`, `totalStores`, `totalProducts`, `totalOrders`, `pendingOrders`, `deliveredOrders`, `totalRevenue`), Recharts revenue trend, managers list with activate/deactivate, transactions with payment status filter, coupons management, profile update + password change.
- **Store Manager:** 8 store-scoped overview stats, Recharts sales trend, bestsellers & low-stock alerts, **My Store** CRUD (strictly own store; `storeId` spoofing rejected server-side), **Add Products** with ImgBB upload, category, store name, name, description, price, unit, discounted price, stock and success toast, **Manage Orders** with statuses (`pending`, `confirmed`, `processing`, `ready_for_delivery`, `out_for_delivery`, `delivered`, `cancelled`), profile update + password change.
- **Customer:** Overview (total/pending/completed/cancelled + recent orders + Recharts charts), **My Cart** (image, name, store, price, qty +/− recalculation, remove, totals, Proceed to Checkout), **Checkout** (delivery name/contact/address validated before checkout, **Cash on Delivery**, **Stripe** or **bKash**), **My Orders** (order number, store name, date, total, payment status, order status, cancel), profile update + password change.

### Payments (Cash on Delivery, Stripe & bKash)
- **Cash on Delivery (COD):**
  - Order placed immediately as `Unpaid` with transaction ID and timestamp recorded in MongoDB.
  - Redirects to `/checkout/success?order=<id>&method=cod` and shows the order confirmation with `Unpaid` payment status.
  - Cart, delivery details and coupon are cleared after placement.
  - Payment becomes **Paid** only when delivered or settled by authorized staff — a browser callback can never mark COD paid.
- **Stripe Checkout:**
  - Express creates a real Stripe Checkout Session (`success_url` → `/checkout/success`, `cancel_url` → `/checkout/cancel`).
  - Payment is marked **Paid** only after Express retrieves the session from Stripe and verifies `payment_status === "paid"` (or via verified Stripe webhook `checkout.session.completed`).
  - `/success`, `/fail`, `/cancel` callbacks (and `/checkout/success`, `/checkout/fail`, `/checkout/cancel`) handle outcomes and clear cart only on non-cancelled, non-failed orders.
- **bKash Tokenized Checkout:**
  - The payment step includes a bKash option when Express reports bKash as configured (`GET /api/payments/methods`).
  - Express creates a BDT order and redirects the browser to bKash's hosted checkout page. bKash returns to the public Next callback `/api/payments/bkash/callback`, which asks Express to verify the `paymentID` server-to-server via bKash execute/query.
  - Only bKash `Completed` status with matching order amount/currency settles **Paid**; failed/cancelled payments restore stock. The callback `status`/`signature` is never trusted on its own.
- Single settlement authority in Express; Next.js `/api/checkout/*` routes are session-authenticated BFF proxies only.

### AI Grocery Assistant
- Gemini API key stays strictly on the backend (`GEMINI_API_KEY`, never `NEXT_PUBLIC_`).
- Answers grocery questions, recommends products linked to the live catalog, suggests alternatives for unavailable items, builds weekly grocery lists, suggests meals, and converts units/quantities.
- Loading indicators, rate-limit (429) countdown handling, and friendly API error states.

## npm Packages Used

### Runtime dependencies
- `next` (16.5.3) — Next.js App Router framework
- `react` / `react-dom` (19.3.1) — UI library
- `better-auth` (1.7.31) & `@better-auth/mongo-adapter` — authentication and MongoDB session adapter
- `mongodb` — MongoDB driver (Better Auth database access)
- `stripe` & `@stripe/stripe-js` — Stripe types/publishable-key helpers (server secrets stay in Express)
- `motion` — Framer Motion animations
- `recharts` — dashboard analytics charts
- `lucide-react` — icons
- `@base-ui/react`, `shadcn`, `class-variance-authority`, `cn`, `tailwindcss`, `tw-animate-css`, `@tailwindcss/turbopack` — UI primitives and Tailwind CSS v4 styling

### Dev dependencies
- `typescript`, `@types/node`, `@types/react`, `@types/react-dom`
- `eslint`, `eslint-config-next`
- `babel-plugin-react-compiler` (React Compiler enabled in `next.config.ts`)

## Getting Started (Local Development)

1. **Clone & install:**
   ```bash
   git clone https://github.com/swarnabuilds/Green_Basket_Client.git
   cd Green_Basket_Client
   npm install
   ```
2. **Configure environment:** copy `.env.example` to `.env` and fill in real values. `BETTER_AUTH_SECRET` **must match** the backend `.env` value because both share the Better Auth MongoDB sessions.

   | Variable | Description |
   | --- | --- |
   | `MONGO_URI` | MongoDB connection string (server-side only — used by Better Auth) |
   | `MONGO_DB_NAME` | Database name (default `GreenBasket`) |
   | `BETTER_AUTH_SECRET` | Secret shared with the Express backend |
   | `BETTER_AUTH_URL` | This Next.js app's base URL (`http://localhost:3000` locally) |
   | `NEXT_PUBLIC_APP_URL` | Public origin of this Next.js app |
   | `NEXT_PUBLIC_API_URL` | Express backend URL (`http://localhost:5000` locally) |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials (server-side only) |
   | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (safe for browser) |
   | `TRUSTED_ORIGINS` | Optional comma-separated extra origins for Better Auth |

3. **Start the Express backend** first (from the server repository, `npm run dev`, port `5000`).
4. **Run the client:**
   ```bash
   npm run dev      # development server on http://localhost:3000
   npm run build    # production build (also typechecks)
   npm run start    # production server
   npm run lint     # ESLint
   npx tsc --noEmit # standalone TypeScript check
   ```

## Architecture & Deployment Notes

- `src/app/api/auth/[...all]/route.ts` hosts Better Auth. All other `src/app/api/*` routes are thin, session-checked BFF proxies (`src/lib/backend-proxy.ts`) to Express — Next.js never settles payments or creates orders directly.
- Browser API calls send both `credentials: "include"` (session cookie) and `Authorization: Bearer <session token>` (`src/lib/auth-token.ts`), so cross-site hosting (Vercel → Render) works even when third-party cookies are restricted.
- **Production deployment (Vercel):**
  - Set all `.env` variables in Vercel Project Settings (`BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to `https://<your-vercel-domain>`, `NEXT_PUBLIC_API_URL` to your Render backend URL).
  - On the backend host set `CLIENT_ORIGIN=https://<your-vercel-domain>`, `SERVER_URL=https://<your-render-domain>`, `BETTER_AUTH_SECRET` (same value), `STRIPE_SECRET_KEY`, `BKASH_MODE`/`BKASH_ENVIRONMENT`, `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`, `IMGBB_API_KEY`, `GEMINI_API_KEY`, `MONGO_URI`.
  - Add `https://<your-vercel-domain>/api/auth/callback/google` to Google Cloud Console OAuth redirect URIs.
  - Stripe webhook endpoint (optional but recommended): `https://<your-render-domain>/api/payments/webhook/stripe` with `STRIPE_WEBHOOK_SECRET` set on Express.
  - bKash callback URL is `${CLIENT_ORIGIN}/api/payments/bkash/callback` (no query params), served by the Next BFF route and verified server-to-server by Express.
  - Custom 404 (`not-found.tsx`), error (`error.tsx`, `global-error.tsx`) and loading (`loading.tsx`) screens are included for clean route reloads and navigation back to safety.
