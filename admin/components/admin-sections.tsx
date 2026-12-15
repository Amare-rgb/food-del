"use client";

import { type FormEvent, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { AdminUser, Food, Order, OrderStats, Seller } from "@/lib/types";
import { EmptyState, Field, Modal, SearchBox, StatusBadge, TableFrame, formatDate, formatMoney, humanize, inputClass } from "./admin-ui";

type UserResponse = { user: AdminUser };
const selectClass = "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none";
const btnPrimary = "rounded-xl bg-brand-600 px-3.5 py-2.5 text-sm font-bold text-white hover:bg-brand-700";

export function Overview({
  stats,
  sellers,
  users,
  orders,
  onGoToOrders,
}: {
  stats: OrderStats;
  sellers: Seller[];
  users: AdminUser[];
  orders: Order[];
  onGoToOrders: () => void;
}) {
  const cafeCount = sellers.filter((s) => /cafe|lounge/i.test(s.category)).length;
  const cards = [
    { label: "Total orders", value: stats.totalOrders, detail: `${stats.todayOrders} today` },
    { label: "Revenue", value: formatMoney(stats.revenue), detail: `${formatMoney(stats.todayRevenue)} today` },
    { label: "Delivered", value: stats.delivered, detail: "Completed orders" },
    { label: "Total sellers", value: sellers.length, detail: "Registered stores" },
    { label: "Total users", value: users.length, detail: "All registered accounts" },
    { label: "Cafes & lounges", value: cafeCount, detail: "Registered campus cafes" },
  ];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map(({ label, value, detail }) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">{label}</p>
            <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900">{value}</p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-400">{detail}</p>
          </div>
        ))}
      </div>
      <TableFrame
        title="Recent orders"
        description="Latest updates from the shared order database"
        actions={<button type="button" onClick={onGoToOrders} className="text-sm font-bold text-brand-600 hover:text-brand-700">View all</button>}
      >
        <OrderTable orders={orders} compact />
      </TableFrame>
    </>
  );
}

export function OrderTable({
  orders,
  compact = false,
  onDelete,
}: {
  orders: Order[];
  compact?: boolean;
  onDelete?: (id: string) => void;
}) {
  if (!orders.length) return <EmptyState title="No orders found" message="New orders will appear here as soon as they are placed." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] text-left text-sm">
        <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-5 py-3.5">Order</th>
            <th className="px-5 py-3.5">Customer</th>
            <th className="px-5 py-3.5">Items / campus</th>
            <th className="px-5 py-3.5">Date</th>
            <th className="px-5 py-3.5">Total</th>
            <th className="px-5 py-3.5">Status</th>
            {onDelete && <th className="px-5 py-3.5 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {orders.map((order) => {
            const customer = order.customer || order.user;
            return (
              <tr key={order.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-4 font-bold text-slate-800">#{order.id.slice(-8).toUpperCase()}</td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-800">{customer?.name || "Customer"}</p>
                  {!compact && <p className="mt-1 max-w-[180px] truncate text-xs text-slate-400">{customer?.email || "—"}</p>}
                </td>
                <td className="px-5 py-4">
                  <p className="max-w-52 truncate font-medium text-slate-700">
                    {order.items?.length ? order.items.map((i) => `${i.quantity || 1}× ${i.name || "Item"}`).join(", ") : "Order items"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{order.campus || "Campus not set"}</p>
                </td>
                <td className="px-5 py-4 text-slate-500">{formatDate(order.createdAt)}</td>
                <td className="px-5 py-4 font-semibold text-slate-800">{formatMoney(order.totalAmount ?? order.total ?? 0)}</td>
                <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                {onDelete && (
                  <td className="px-5 py-4 text-right">
                    <button type="button" aria-label="Delete order" onClick={() => onDelete(order.id)} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                      Delete
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function OrdersSection({
  orders, search, setSearch, onDelete,
}: {
  orders: Order[]; search: string; setSearch: (v: string) => void; onDelete: (id: string) => void;
}) {
  return (
    <TableFrame
      title="Order management"
      description={`${orders.length} orders · statuses are read-only and sync from seller and delivery updates.`}
      actions={<SearchBox value={search} onChange={setSearch} placeholder="Search customer or ID" />}
    >
      <OrderTable orders={orders} onDelete={onDelete} />
    </TableFrame>
  );
}

export function FoodsSection({
  foods, sellers, selectedSellerId, setSelectedSellerId, search, setSearch,
}: {
  foods: Food[]; sellers: Seller[]; selectedSellerId: string; setSelectedSellerId: (id: string) => void;
  search: string; setSearch: (v: string) => void;
}) {
  return (
    <TableFrame
      title="Seller food menus"
      description="Food items are fetched from seller menus and can only be managed by their sellers."
      actions={
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={search} onChange={setSearch} placeholder="Search food" />
          <select value={selectedSellerId} onChange={(e) => setSelectedSellerId(e.target.value)} aria-label="Filter foods by seller" className={selectClass}>
            <option value="all">All sellers</option>
            {sellers.map((s) => <option key={s.id} value={s.id}>{s.businessName}</option>)}
          </select>
        </div>
      }
    >
      {foods.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Item</th>
                <th className="px-5 py-3.5">Seller</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {foods.map((food) => (
                <tr key={food.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {food.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={food.imageUrl} alt="" className="h-11 w-11 rounded-xl object-cover" />
                      ) : (
                        <div className="h-11 w-11 rounded-xl bg-emerald-50" aria-hidden="true" />
                      )}
                      <div>
                        <p className="font-semibold text-slate-800">{food.name}</p>
                        <p className="mt-1 max-w-64 truncate text-xs text-slate-400">{food.description || "No description"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-700">{food.sellerName || "Seller"}</td>
                  <td className="px-5 py-4 text-slate-500">{food.category || "—"}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{formatMoney(food.price)}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={food.isAvailable === false || food.inStock === false ? "cancelled" : "approved"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No seller food items found" message="Foods added by sellers will appear here. Admins can view seller menus but cannot add or change food items." />
      )}
    </TableFrame>
  );
}

export function SellersSection({
  sellers, search, setSearch, filter, setFilter, onAdd, onApprove, onSetApproval, onToggleOpen, onRenew, onDelete,
}: {
  sellers: Seller[]; search: string; setSearch: (v: string) => void; filter: string; setFilter: (v: string) => void;
  onAdd: () => void; onApprove: (seller: Seller) => Promise<unknown>;
  onSetApproval: (seller: Seller, approved: boolean) => Promise<unknown>;
  onToggleOpen: (seller: Seller) => Promise<unknown>; onRenew: (seller: Seller) => void;
  onDelete: (seller: Seller) => void;
}) {
  const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);

  return (
    <TableFrame
      title="Campus sellers"
      description="Review publication status and keep seller subscriptions current."
      actions={
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={search} onChange={setSearch} placeholder="Search sellers" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className={selectClass}>
            <option value="all">All sellers</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
          </select>
          <button type="button" onClick={onAdd} className={btnPrimary}>Add seller</button>
        </div>
      }
    >
      <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
        {sellers.map((s) => {
          const expired = new Date(s.subscriptionExpiry).getTime() <= Date.now();
          const state = !s.isApproved ? "Pending approval" : expired ? "Expired" : "Published";
          const badge = !s.isApproved ? "bg-amber-50 text-amber-700" : expired ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700";
          return (
            <article key={s.id} className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg">
              <div className="relative h-28 overflow-hidden bg-emerald-50">
                {s.bannerUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.bannerUrl} alt={`${s.businessName} cover`} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                )}
              </div>
              <div className="p-4">
                <div className="-mt-10 mb-3 flex items-end justify-between gap-3">
                  <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border-4 border-white bg-white shadow-sm">
                    {s.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.imageUrl} alt={`${s.businessName} logo`} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xl font-bold text-emerald-700">{s.businessName.slice(0, 1).toUpperCase()}</span>
                    )}
                  </div>
                  <span className={`mb-1 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${badge}`}>{state}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSeller(s)}
                  aria-label={`View ${s.businessName} seller details`}
                  className="flex w-full items-start justify-between gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-slate-900">{s.businessName}</h3>
                    <p className="mt-1 text-xs text-slate-500">{s.category} · {s.campus}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-brand-700">View details</span>
                </button>
                <div className="mt-4 space-y-2 text-xs text-slate-500">
                  <p>Owner: <span className="font-semibold text-slate-700">{s.ownerName || s.ownerEmail || "—"}</span></p>
                  {s.ownerEmail && <p>Email: <span className="font-semibold text-slate-700">{s.ownerEmail}</span></p>}
                  <p>Phone: <span className="font-semibold text-slate-700">{s.phone}</span></p>
                  <p>Store: <span className="font-semibold text-slate-700">{s.isOpen ? "Open" : "Paused"} · {s.subscriptionPlan || "Monthly"}</span></p>
                  <p>Subscription until: <span className="font-semibold text-slate-700">{formatDate(s.subscriptionExpiry)}</span></p>
                  <p>Delivery: <span className="font-semibold text-slate-700">{s.deliveryTime || "15-20 mins"} · {formatMoney(s.deliveryFee || 0)}</span></p>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {!s.isApproved ? (
                    <button type="button" onClick={() => void onApprove(s)} className="rounded-lg bg-brand-600 px-3 py-2 text-xs font-bold text-white hover:bg-brand-700">Approve</button>
                  ) : (
                    <button type="button" onClick={() => void onSetApproval(s, false)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50">Unpublish</button>
                  )}
                  <button type="button" onClick={() => void onToggleOpen(s)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
                    {s.isOpen ? "Pause store" : "Open store"}
                  </button>
                  <button type="button" onClick={() => onRenew(s)} className="col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
                    Extend subscription
                  </button>
                  <button type="button" onClick={() => onDelete(s)} className="col-span-2 rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50">
                    Delete seller
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {!sellers.length && <EmptyState title="No sellers found" message="New sellers created from this dashboard will use the shared seller API." />}
      {selectedSeller && (
        <Modal
          title={`${selectedSeller.businessName} details`}
          onClose={() => setSelectedSeller(null)}
          width="max-w-xl"
        >
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="h-40 bg-emerald-50">
              {selectedSeller.bannerUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedSeller.bannerUrl}
                  alt={`${selectedSeller.businessName} cover`}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="p-5">
              <div className="-mt-12 flex items-end justify-between gap-3">
                <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-white shadow-sm">
                  {selectedSeller.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedSeller.imageUrl}
                      alt={`${selectedSeller.businessName} logo`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl font-bold text-emerald-700">
                      {selectedSeller.businessName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="mb-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {selectedSeller.isApproved ? "Published" : "Pending approval"} · {selectedSeller.isOpen ? "Open" : "Paused"}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">{selectedSeller.businessName}</h3>
              <p className="mt-1 text-sm text-slate-500">{selectedSeller.category} · {selectedSeller.campus}</p>
              {selectedSeller.description && (
                <p className="mt-4 text-sm leading-6 text-slate-600">{selectedSeller.description}</p>
              )}
              <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                {[
                  ["Owner", selectedSeller.ownerName || "—"],
                  ["Email", selectedSeller.ownerEmail || "—"],
                  ["Phone", selectedSeller.phone || "—"],
                  ["Landmark", selectedSeller.landmark || "—"],
                  ["Operating hours", selectedSeller.operatingHours || "—"],
                  ["Delivery time", selectedSeller.deliveryTime || "15-20 mins"],
                  ["Delivery fee", formatMoney(selectedSeller.deliveryFee || 0)],
                  ["Subscription", `${selectedSeller.subscriptionPlan || "Monthly"} · until ${formatDate(selectedSeller.subscriptionExpiry)}`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-medium text-slate-400">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-semibold text-slate-700">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Modal>
      )}
    </TableFrame>
  );
}

export function UsersSection({
  users, campuses, selectedCampus, setSelectedCampus, search, setSearch,
}: {
  users: AdminUser[]; campuses: string[]; selectedCampus: string; setSelectedCampus: (campus: string) => void;
  search: string; setSearch: (v: string) => void;
}) {
  return (
    <TableFrame
      title="Registered users"
      description="View user accounts by campus. Account roles and user records are read-only here."
      actions={
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or email" />
          <select value={selectedCampus} onChange={(e) => setSelectedCampus(e.target.value)} aria-label="Filter users by campus" className={selectClass}>
            <option value="all">All campuses</option>
            {campuses.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      }
    >
      {users.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Phone</th>
                <th className="px-5 py-3.5">Campus</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4"><p className="font-semibold text-slate-800">{u.name}</p><p className="mt-1 text-xs text-slate-400">{u.email}</p></td>
                  <td className="px-5 py-4 text-slate-500">{u.phone || "—"}</td>
                  <td className="px-5 py-4 text-slate-500">{u.campus || "Not assigned"}</td>
                  <td className="px-5 py-4 text-slate-600">{humanize(u.role)}</td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No users found" message="Try another search or campus. Registered users will appear here." />
      )}
    </TableFrame>
  );
}

export function SettingsSection({
  admin, token, onProfileSaved, onAction,
}: {
  admin: AdminUser; token: string; onProfileSaved: (user: AdminUser) => void;
  onAction: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
}) {
  const [profile, setProfile] = useState({ name: admin.name, email: admin.email, phone: admin.phone || "" });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState(admin.avatarUrl || "");
  const [avatarError, setAvatarError] = useState("");

  useEffect(() => {
    setProfile({ name: admin.name, email: admin.email, phone: admin.phone || "" });
  }, [admin.email, admin.name, admin.phone]);

  useEffect(() => {
    if (!avatarFile) return setAvatarPreview(admin.avatarUrl || "");
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [admin.avatarUrl, avatarFile]);

  const saveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onAction(async () => {
      const res = await apiRequest<UserResponse>("/auth/profile", token, {
        method: "PUT",
        body: JSON.stringify({ name: profile.name.trim(), email: profile.email.trim().toLowerCase(), phone: profile.phone.trim() }),
      });
      onProfileSaved(res.user);
    }, "Profile saved.");
  };

  const changePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const nextPassword = String(d.get("newPassword") || "");
    const saved = await onAction(async () => {
      if (nextPassword.length < 6) throw new Error("New password must be at least 6 characters.");
      return apiRequest("/auth/password", token, {
        method: "PUT",
        body: JSON.stringify({ currentPassword: String(d.get("currentPassword") || ""), newPassword: nextPassword }),
      });
    }, "Password updated.");
    if (saved) form.reset();
  };

  const uploadAvatar = async () => {
    if (!avatarFile) return;
    if (!avatarFile.type.startsWith("image/")) return setAvatarError("Choose an image file.");
    if (avatarFile.size > 5 * 1024 * 1024) return setAvatarError("The profile photo must be 5 MB or smaller.");
    setAvatarError("");
    const saved = await onAction(async () => {
      const form = new FormData();
      form.append("avatar", avatarFile);
      const res = await apiRequest<{ url?: string; imageUrl?: string; user?: AdminUser }>("/auth/avatar", token, { method: "POST", body: form });
      const url = res.url || res.imageUrl || res.user?.avatarUrl;
      if (!url) throw new Error("The avatar upload response did not include a URL.");
      onProfileSaved(res.user || { ...admin, avatarUrl: url });
      return res;
    }, "Profile photo updated.");
    if (saved) { setAvatarFile(null); setAvatarError(""); }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={(e) => void saveProfile(e)} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-bold text-slate-900">Admin profile</h2>
        <p className="mt-1 mb-6 text-sm text-slate-500">Update account details on the shared backend.</p>
        <div className="mb-5 flex items-center gap-4">
          {avatarPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarPreview} alt="Admin profile preview" className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <div className="grid h-14 w-14 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">{profile.name.charAt(0).toUpperCase()}</div>
          )}
          <div className="min-w-0 flex-1">
            <label className="block cursor-pointer text-sm font-bold text-brand-700 hover:text-brand-600">
              {avatarFile ? avatarFile.name : "Choose profile photo"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { setAvatarFile(e.target.files?.[0] || null); setAvatarError(""); }} />
            </label>
            <p className="mt-1 text-xs text-slate-400">Maximum size: 5 MB</p>
          </div>
          <button type="button" onClick={() => void uploadAvatar()} disabled={!avatarFile} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
            Upload
          </button>
        </div>
        {avatarError && <p role="alert" className="mb-4 text-sm text-rose-700">{avatarError}</p>}
        <div className="space-y-4">
          <Field label="Name"><input className={inputClass} name="name" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} required minLength={2} /></Field>
          <Field label="Email"><input className={inputClass} name="email" type="email" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} required /></Field>
          <Field label="Phone"><input className={inputClass} name="phone" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} /></Field>
        </div>
        <button type="submit" className={`mt-6 ${btnPrimary}`}>Save profile</button>
      </form>
      <form onSubmit={(e) => void changePassword(e)} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-bold text-slate-900">Change password</h2>
        <p className="mt-1 mb-6 text-sm text-slate-500">Use your current password to confirm this change.</p>
        <div className="space-y-4">
          <Field label="Current password"><input className={inputClass} name="currentPassword" type="password" required /></Field>
          <Field label="New password"><input className={inputClass} name="newPassword" type="password" minLength={6} required /></Field>
        </div>
        <button type="submit" className={`mt-6 ${btnPrimary}`}>Update password</button>
      </form>
      <div className="rounded-2xl border border-brand-100 bg-brand-50 p-5 text-sm text-brand-800 xl:col-span-2">
        <p className="font-bold">Shared backend connection</p>
        <p className="mt-1 leading-6">This website uses the configured backend API. Catalog and seller changes update the same records fetched by the mobile app.</p>
      </div>
    </div>
  );
}