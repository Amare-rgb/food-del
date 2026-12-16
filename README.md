# Food Delivery Workspace

This repository contains the Expo mobile app, the Express/Prisma API, and the Next.js admin dashboard. Both clients use the same API; the API stores accounts, vendor menus, and orders in PostgreSQL.

## Local setup

Prerequisites: Node.js/npm, PostgreSQL, and a database created for this app.

### 1. Configure and run the backend

In PowerShell:

```powershell
cd .\backend
Copy-Item .env.example .env
```

Set `DATABASE_URL` to the PostgreSQL connection string and set a private `JWT_SECRET` in `backend\.env`. Keep this file local. Then run:

```powershell
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

The API listens on port `4000` when `PORT=4000` is set in `backend\.env`. Verify it at `http://localhost:4000/health`; the response must report `"db": true` before using the clients.

For a disposable development database only, `npm run seed` inserts sample accounts and catalog records. Do not seed production data.

### 2. Run the admin dashboard

In a second PowerShell window:

```powershell
cd .\admin
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` and sign in with an existing admin account. `NEXT_PUBLIC_API_URL` in `admin\.env.local` must point to the same API base used by the mobile app (locally: `http://localhost:4000/api`).

### 3. Run the mobile app

In a third PowerShell window:

```powershell
cd .\mobile
npm install
npx expo start
```

For an Android emulator, the app uses `http://10.0.2.2:4000/api` in development. On a physical device, set `EXPO_PUBLIC_API_URL` to the computer's LAN address before starting Expo, for example `http://192.168.1.25:4000/api`. The phone and computer must be on the same network, and the backend port must be reachable. For deployed builds, set `EXPO_PUBLIC_API_URL` to the deployed HTTPS API base.

## Shared flows

- Customers browse only available menu items from approved, open, subscribed vendors.
- Orders are validated and persisted by the API; each order can contain items from one vendor only.
- The admin dashboard loads persisted orders and refreshes on authenticated Socket.IO order notifications, on browser focus, and every 15 seconds.
- Rider delivery screens share foreground GPS coordinates with the API; customers can view the assigned rider's latest location and ETA from order details.
- Admins create vendor accounts in **Sellers**. Each seller login is attached to one vendor profile; seller menu and order endpoints are scoped to that profile and writes are ownership-checked by the API.
- Admins manage seller delivery places in **Delivery Regions**, and sellers manage their own places in the mobile seller account. Checkout loads only active places for the cart's seller and the API calculates the order fee from the selected saved region.
- Seller order status changes are stored through the REST API and published to the admin dashboard and the order's Socket.IO room.

More dashboard details are in [admin/README.md](./admin/README.md).
