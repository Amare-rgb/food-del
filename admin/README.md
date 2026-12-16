# Food Delivery Admin

Standalone Next.js App Router dashboard for the existing Express/Prisma API. The mobile app and this website read and update the same backend records; the website does not call mobile-app code.

## Run locally

1. Start the backend from `..\backend` with `npm run dev`.
2. Set `NEXT_PUBLIC_API_URL` in `.env.local` to the backend API base, including `/api`. The default is `http://localhost:4000/api`, matching the backend's example configuration. If the backend `.env` uses a different `PORT`, use that port instead.
3. From this directory, run `npm install`, then `npm run dev`.
4. Open `http://localhost:3000` and sign in with an existing admin account.

For production, set `NEXT_PUBLIC_API_URL` to the same deployed API base used by the mobile app (currently the mobile app defaults to `https://food-del-backend.fly.dev/api` in production).

## API and access

- Login uses `POST /auth/login`; the website verifies the returned account is an `admin`.
- The token is sent as `Authorization: Bearer <token>` on authenticated API calls. The backend remains responsible for authorization.
- Data is read from `/orders/stats`, `/orders/all`, `/foods/all`, `/categories`, `/auth/users`, `/sellers/all`, and `/delivery-regions/all`.
- The **Delivery Regions** sidebar section lets admins create, edit, enable, disable, and remove seller-specific checkout places and delivery fees. Sellers manage their own places in the mobile **Store Account** page; the API rejects cross-seller changes.
- Checkout reads active places from `GET /delivery-regions?sellerId=...`, then submits the selected `deliveryRegionId`. The order API validates that it belongs to the food's seller and calculates the fee server-side.
- Mutations use the existing order, food, category-create, user, seller, and delivery-region endpoints. Unsupported category edit/delete and admin rider assignment are intentionally not exposed.
- The backend currently configures `cors({ origin: "*" })`, so `http://localhost:3000` requests are allowed. If CORS is restricted later, include the deployed admin website origin and `http://localhost:3000` in the backend allowlist. No cookie credentials are used.
- Admin guards already protect the order stats/all routes, user management routes, seller management routes, and category creation. Food routes allow admin and seller roles; seller ownership is checked by the backend.

## End-to-end shared-data check

1. Start the backend and mobile app against the same API/database, then start this web app.
2. Sign in here with an admin account and create or update a food item, or approve a seller.
3. Refresh the mobile app home screen or navigate back to it. `HomeScreen` fetches public foods and sellers on focus and pull-to-refresh, so the shared API data should appear there without a mobile rebuild.
4. Create an order in the mobile app. The authenticated Socket.IO notification refreshes the dashboard immediately; browser focus, a 15-second polling interval, and the Refresh button are fallbacks. Seller status updates are persisted through the API and reflected in the dashboard.

Public `/foods` returns only available items from approved, open, subscribed sellers. `/foods/all` is admin-only and `/foods/mine` is seller-only. Seller order access is scoped to the logged-in seller profile. The mobile app uses the same API base; set `EXPO_PUBLIC_API_URL` for a physical device or deployed build as described in the workspace [run guide](../README.md).
