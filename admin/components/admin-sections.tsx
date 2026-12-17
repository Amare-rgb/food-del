"use client";

import { type FormEvent, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { AdminUser, Campus, DeliveryRegion, Food, Order, OrderStats, OrderStatus, Seller, UserRole } from "@/lib/types";
import { EmptyState, Field, Modal, ORDER_STATUSES, SearchBox, StatusBadge, TableFrame, USER_ROLES, formatDate, formatMoney, humanize, inputClass } from "./admin-ui";

type UserResponse = { user: AdminUser };
const selectClass = "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none";
const btnPrimary = "rounded-xl bg-brand-600 px-3.5 py-2.5 text-sm font-bold text-white hover:bg-brand-700";

function PaginationControls({
  page,
  pageCount,
  itemCount,
  pageSize,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  itemCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const firstItem = itemCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, itemCount);

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">
        Showing <span className="font-semibold text-slate-700">{firstItem}–{lastItem}</span> of{" "}
        <span className="font-semibold text-slate-700">{itemCount}</span>
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <span className="min-w-16 text-center text-sm font-semibold text-slate-600">
          {page} / {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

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
  onStatusChange,
  busy = false,
}: {
  orders: Order[];
  compact?: boolean;
  onDelete?: (id: string) => void;
  onStatusChange?: (id: string, status: OrderStatus) => void;
  busy?: boolean;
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
            {(onDelete || onStatusChange) && <th className="px-5 py-3.5 text-right">Actions</th>}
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
                {(onDelete || onStatusChange) && (
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {onStatusChange && (
                        <select
                          value={order.status}
                          onChange={(event) => onStatusChange(order.id, event.target.value as OrderStatus)}
                          disabled={busy}
                          aria-label={`Update status for order ${order.id}`}
                          className={selectClass}
                        >
                          {ORDER_STATUSES.map((status) => <option key={status} value={status}>{humanize(status)}</option>)}
                        </select>
                      )}
                      {onDelete && (
                        <button type="button" aria-label="Delete order" onClick={() => onDelete(order.id)} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                          Delete
                        </button>
                      )}
                    </div>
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
  orders, search, setSearch, onDelete, onStatusChange, busy,
}: {
  orders: Order[]; search: string; setSearch: (v: string) => void; onDelete: (id: string) => void;
  onStatusChange: (id: string, status: OrderStatus) => void; busy: boolean;
}) {
  const pageSize = 20;
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(orders.length / pageSize));
  const visibleOrders = orders.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return (
    <TableFrame
      title="Order management"
      description={`${orders.length} orders · delivery status updates are separate from payment verification.`}
      actions={<SearchBox value={search} onChange={setSearch} placeholder="Search customer or ID" />}
    >
      <OrderTable orders={visibleOrders} onDelete={onDelete} onStatusChange={onStatusChange} busy={busy} />
      {orders.length > 0 && (
        <PaginationControls
          page={page}
          pageCount={pageCount}
          itemCount={orders.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      )}
    </TableFrame>
  );
}

function FoodFormModal({
  food,
  sellers,
  defaultSellerId,
  onClose,
  onSave,
}: {
  food: Food | null;
  sellers: Seller[];
  defaultSellerId: string;
  onClose: () => void;
  onSave: (data: Record<string, string | number | boolean>) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);

  return (
    <Modal title={food ? `Edit ${food.name}` : "Create food item"} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          const form = new FormData(event.currentTarget);
          try {
            await onSave({
              name: String(form.get("name") || "").trim(),
              description: String(form.get("description") || "").trim(),
              price: Number(form.get("price")),
              category: String(form.get("category") || "").trim(),
              imageUrl: String(form.get("imageUrl") || "").trim(),
              ...(!food && { sellerId: String(form.get("sellerId") || "") }),
              isAvailable: form.get("isAvailable") === "on",
              isPopular: form.get("isPopular") === "on",
              isNew: form.get("isNew") === "on",
              isMostSold: form.get("isMostSold") === "on",
            });
          } finally {
            setSaving(false);
          }
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Food name"><input className={inputClass} name="name" defaultValue={food?.name} required minLength={2} /></Field>
          {food ? (
            <Field label="Seller"><input className={inputClass} value={food.sellerName || "Current seller"} readOnly /></Field>
          ) : (
            <Field label="Seller">
              <select className={inputClass} name="sellerId" defaultValue={defaultSellerId !== "all" ? defaultSellerId : ""} required>
                <option value="" disabled>Select seller</option>
                {sellers.map((seller) => <option key={seller.id} value={seller.id}>{seller.businessName} · {seller.campus}</option>)}
              </select>
            </Field>
          )}
          <Field label="Price (ETB)"><input className={inputClass} name="price" type="number" min="0.01" step="0.01" defaultValue={food?.price} required /></Field>
          <Field label="Category"><input className={inputClass} name="category" defaultValue={food?.category || "Lunch"} required /></Field>
          <Field label="Hosted image URL"><input className={inputClass} name="imageUrl" type="url" defaultValue={food?.imageUrl} placeholder="https://…" /></Field>
        </div>
        <Field label="Description"><textarea className={inputClass} name="description" rows={3} defaultValue={food?.description} /></Field>
        <div className="flex flex-wrap gap-5">
          {[
            ["isAvailable", "Available", food?.isAvailable ?? food?.inStock ?? true],
            ["isPopular", "Popular", food?.isPopular ?? false],
            ["isNew", "New item", food?.isNew ?? false],
            ["isMostSold", "Most sold", food?.isMostSold ?? false],
          ].map(([name, label, checked]) => (
            <label key={String(name)} className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" name={String(name)} defaultChecked={Boolean(checked)} className="h-4 w-4 accent-brand-600" />
              {String(label)}
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
          <button type="submit" disabled={saving} className={`${btnPrimary} disabled:opacity-50`}>{saving ? "Saving…" : food ? "Save changes" : "Create food"}</button>
        </div>
      </form>
    </Modal>
  );
}

export function FoodsSection({
  foods, sellers, campuses, selectedCampus, setSelectedCampus, selectedSellerId, setSelectedSellerId, search, setSearch, onDelete, onSave,
}: {
  foods: Food[]; sellers: Seller[]; selectedSellerId: string; setSelectedSellerId: (id: string) => void;
  campuses: string[]; selectedCampus: string; setSelectedCampus: (campus: string) => void;
  search: string; setSearch: (v: string) => void;
  onDelete: (food: Food) => void;
  onSave: (data: Record<string, string | number | boolean>, foodId?: string) => Promise<boolean>;
}) {
  const pageSize = 15;
  const [page, setPage] = useState(1);
  const [editingFood, setEditingFood] = useState<Food | null | undefined>(undefined);
  const pageCount = Math.max(1, Math.ceil(foods.length / pageSize));
  const visibleFoods = foods.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, selectedCampus, selectedSellerId]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return (
    <TableFrame
      title="Seller food menus"
      description="Create or edit food items and manage the live campus menus."
      actions={
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={search} onChange={setSearch} placeholder="Search food" />
          <select
            value={selectedCampus}
            onChange={(event) => setSelectedCampus(event.target.value)}
            aria-label="Filter foods by campus"
            className={selectClass}
          >
            <option value="all">All campuses</option>
            {campuses.map((campus) => <option key={campus} value={campus}>{campus}</option>)}
          </select>
          <select
            value={selectedSellerId}
            onChange={(event) => setSelectedSellerId(event.target.value)}
            aria-label="Filter foods by seller"
            className={selectClass}
          >
            <option value="all">All sellers</option>
            {sellers.map((seller) => <option key={seller.id} value={seller.id}>{seller.businessName}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setEditingFood(null)}
            className={`${btnPrimary} px-3 py-2 text-xs`}
          >
            Add food
          </button>
        </div>
      }
    >
      {foods.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Item</th>
                <th className="px-5 py-3.5">Seller</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Availability</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleFoods.map((food) => (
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
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setEditingFood(food)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Edit</button>
                      <button
                        type="button"
                        onClick={() => onDelete(food)}
                        aria-label={`Delete ${food.name}`}
                        className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No food items found" message="Try a different campus or seller, or clear your search. New vendor menu items appear here." />
      )}
      {foods.length > 0 && (
        <PaginationControls
          page={page}
          pageCount={pageCount}
          itemCount={foods.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      )}
      {editingFood !== undefined && (
        <FoodFormModal
          food={editingFood}
          sellers={sellers}
          defaultSellerId={selectedSellerId}
          onClose={() => setEditingFood(undefined)}
          onSave={async (data) => {
            if (await onSave(data, editingFood?.id)) setEditingFood(undefined);
          }}
        />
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
                  <p>Default fallback: <span className="font-semibold text-slate-700">{s.deliveryTime || "15-20 mins"} · {formatMoney(s.deliveryFee || 0)}</span></p>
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
                  ["Default fallback fee", formatMoney(selectedSeller.deliveryFee || 0)],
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

function UserFormModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (data: Record<string, string>) => Promise<boolean>;
}) {
  const [saving, setSaving] = useState(false);

  return (
    <Modal title="Create user account" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          const form = new FormData(event.currentTarget);
          const data = Object.fromEntries(
            ["name", "email", "password", "phone", "campus", "role"].map((key) => [
              key,
              String(form.get(key) || "").trim(),
            ])
          );
          try {
            if (await onSave(data)) onClose();
          } finally {
            setSaving(false);
          }
        }}
      >
        <p className="text-sm text-slate-500">Seller accounts should be created in the Sellers section so each account gets a linked campus business profile.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input className={inputClass} name="name" required minLength={2} /></Field>
          <Field label="Email"><input className={inputClass} name="email" type="email" required /></Field>
          <Field label="Initial password"><input className={inputClass} name="password" type="password" minLength={6} required /></Field>
          <Field label="Phone"><input className={inputClass} name="phone" type="tel" /></Field>
          <Field label="Campus"><input className={inputClass} name="campus" /></Field>
          <Field label="Role">
            <select className={inputClass} name="role" defaultValue="customer">
              {USER_ROLES.filter((role) => role !== "seller").map((role) => <option key={role} value={role}>{humanize(role)}</option>)}
            </select>
          </Field>
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
          <button type="submit" disabled={saving} className={`${btnPrimary} disabled:opacity-50`}>{saving ? "Creating…" : "Create account"}</button>
        </div>
      </form>
    </Modal>
  );
}

export function UsersSection({
  users, campuses, selectedCampus, setSelectedCampus, search, setSearch, currentUserId, onDelete, onCreate, onRoleChange,
}: {
  users: AdminUser[]; campuses: string[]; selectedCampus: string; setSelectedCampus: (campus: string) => void;
  search: string; setSearch: (v: string) => void;
  currentUserId: string; onDelete: (user: AdminUser) => void;
  onCreate: (data: Record<string, string>) => Promise<boolean>;
  onRoleChange: (user: AdminUser, role: UserRole) => void;
}) {
  const pageSize = 20;
  const [page, setPage] = useState(1);
  const [creatingUser, setCreatingUser] = useState(false);
  const pageCount = Math.max(1, Math.ceil(users.length / pageSize));
  const visibleUsers = users.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, selectedCampus]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return (
    <TableFrame
      title="Registered users"
      description="Create accounts, adjust non-seller roles, and manage registered users."
      actions={
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or email" />
          <select value={selectedCampus} onChange={(e) => setSelectedCampus(e.target.value)} aria-label="Filter users by campus" className={selectClass}>
            <option value="all">All campuses</option>
            {campuses.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button type="button" onClick={() => setCreatingUser(true)} className={btnPrimary}>Create user</button>
        </div>
      }
    >
      {users.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Phone</th>
                <th className="px-5 py-3.5">Campus</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4"><p className="font-semibold text-slate-800">{u.name}</p><p className="mt-1 text-xs text-slate-400">{u.email}</p></td>
                  <td className="px-5 py-4 text-slate-500">{u.phone || "—"}</td>
                  <td className="px-5 py-4 text-slate-500">{u.campus || "Not assigned"}</td>
                  <td className="px-5 py-4">
                    <select
                      value={u.role}
                      disabled={u.id === currentUserId || u.role === "seller"}
                      onChange={(event) => onRoleChange(u, event.target.value as UserRole)}
                      aria-label={`Change role for ${u.name}`}
                      title={u.role === "seller" ? "Manage seller roles from the Sellers section." : undefined}
                      className={selectClass}
                    >
                      {USER_ROLES.filter((role) => role !== "seller" || role === u.role).map((role) => (
                        <option key={role} value={role}>{humanize(role)}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-4 text-right">
                    {u.id === currentUserId ? (
                      <span className="text-xs font-medium text-slate-400">Current account</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDelete(u)}
                        aria-label={`Delete ${u.name}`}
                        className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No users found" message="Try another search or campus. Registered users will appear here." />
      )}
      {users.length > 0 && (
        <PaginationControls
          page={page}
          pageCount={pageCount}
          itemCount={users.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      )}
      {creatingUser && (
        <UserFormModal
          onClose={() => setCreatingUser(false)}
          onSave={onCreate}
        />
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

export function DeliveryRegionsSection({
  regions,
  sellers,
  onSave,
  onToggleActive,
  onDelete,
}: {
  regions: DeliveryRegion[];
  sellers: Seller[];
  onSave: (data: {
    sellerId: string;
    name: string;
    description?: string;
    deliveryFee: number;
    isActive: boolean;
  }, id?: string) => Promise<boolean>;
  onToggleActive: (region: DeliveryRegion) => void;
  onDelete: (region: DeliveryRegion) => void;
}) {
  const [editing, setEditing] = useState<DeliveryRegion | null | undefined>(undefined);
  const [sellerId, setSellerId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [fee, setFee] = useState("15");
  const [isActive, setIsActive] = useState(true);

  const openForm = (region: DeliveryRegion | null) => {
    setEditing(region);
    setSellerId(region?.sellerId || sellers[0]?.id || "");
    setName(region?.name || "");
    setDescription(region?.description || "");
    setFee(String(region?.deliveryFee ?? 15));
    setIsActive(region?.isActive ?? true);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = await onSave({
      sellerId,
      name: name.trim(),
      description: description.trim() || undefined,
      deliveryFee: Number(fee),
      isActive,
    }, editing?.id);
    if (saved) setEditing(undefined);
  };

  return (
    <>
      <TableFrame
        title="Seller delivery places"
        description="Set named delivery destinations and the fee customers pay for each seller."
        actions={<button type="button" onClick={() => openForm(null)} disabled={!sellers.length} className={btnPrimary}>Add delivery place</button>}
      >
        {regions.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Place</th>
                  <th className="px-5 py-3.5">Seller</th>
                  <th className="px-5 py-3.5">Delivery fee</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {regions.map((region) => (
                  <tr key={region.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">{region.name}</p>
                      {region.description && <p className="mt-1 text-xs text-slate-500">{region.description}</p>}
                    </td>
                    <td className="px-5 py-4 text-slate-600">{region.seller?.businessName || sellers.find((seller) => seller.id === region.sellerId)?.businessName || "Seller"}</td>
                    <td className="px-5 py-4 font-semibold text-slate-800">{formatMoney(region.deliveryFee)}</td>
                    <td className="px-5 py-4"><StatusBadge status={region.isActive ? "approved" : "cancelled"} /></td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => openForm(region)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Edit</button>
                        <button type="button" onClick={() => onToggleActive(region)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">{region.isActive ? "Disable" : "Enable"}</button>
                        <button type="button" onClick={() => onDelete(region)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No delivery places yet" message="Add a place for a seller to make it available in the customer checkout dropdown." />
        )}
      </TableFrame>

      {editing !== undefined && (
        <Modal title={editing ? "Edit delivery place" : "Add delivery place"} onClose={() => setEditing(undefined)}>
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <Field label="Seller">
              <select className={inputClass} value={sellerId} onChange={(event) => setSellerId(event.target.value)} disabled={Boolean(editing)} required>
                {sellers.map((seller) => <option key={seller.id} value={seller.id}>{seller.businessName} — {seller.campus}</option>)}
              </select>
            </Field>
            <Field label="Delivery place">
              <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Maraki Campus, Main Gate" minLength={2} maxLength={100} required />
            </Field>
            <Field label="Directions or specific landmark (optional)">
              <input className={inputClass} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Near the library entrance" maxLength={250} />
            </Field>
            <Field label="Delivery fee (ETB)">
              <input className={inputClass} type="number" value={fee} onChange={(event) => setFee(event.target.value)} min="0" step="0.01" required />
            </Field>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
              Available at customer checkout
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditing(undefined)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
              <button type="submit" className={btnPrimary}>{editing ? "Save changes" : "Create place"}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

function CampusFormModal({
  campus,
  busy,
  onClose,
  onSave,
}: {
  campus: Campus | null;
  busy: boolean;
  onClose: () => void;
  onSave: (
    data: Record<string, string | number | boolean>,
    imageFile: File | null
  ) => Promise<void>;
}) {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const oversized = Boolean(imageFile && imageFile.size > 10 * 1024 * 1024);

  return (
    <Modal title={campus ? `Edit ${campus.name}` : "Add campus"} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void onSave({
            name: String(form.get("name") || "").trim(),
            subtitle: String(form.get("subtitle") || "").trim(),
            imageUrl: String(form.get("imageUrl") || "").trim(),
            sortOrder: Number(form.get("sortOrder") || 0),
            isActive: form.get("isActive") === "on",
          }, imageFile);
        }}
        className="space-y-4"
      >
        <p className="text-sm leading-6 text-slate-500">
          Campuses appear as cards on the mobile app home screen. The name must match the campus
          sellers and students use (e.g. Tewodros, Maraki, Atse Fasil, GC).
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Campus name">
            <input className={inputClass} name="name" defaultValue={campus?.name || ""} minLength={2} maxLength={80} required />
          </Field>
          <Field label="Display order">
            <input className={inputClass} name="sortOrder" type="number" defaultValue={campus?.sortOrder ?? 0} />
          </Field>
        </div>
        <Field label="Subtitle (shown under the name)">
          <input
            className={inputClass}
            name="subtitle"
            defaultValue={campus?.subtitle || ""}
            placeholder="e.g. Main Science & Humanities"
            maxLength={120}
          />
        </Field>
        <Field label="Campus image URL (optional)">
          <input
            className={inputClass}
            name="imageUrl"
            type="url"
            defaultValue={campus?.imageUrl || ""}
            placeholder="Or upload an image below"
          />
        </Field>
        <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center text-sm font-semibold text-slate-600 transition hover:border-brand-500 hover:bg-brand-50">
          <span>{imageFile ? imageFile.name : "Upload campus image"}</span>
          <span className="text-xs font-normal text-slate-400">PNG, JPG or WebP · max 10 MB</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(event) => setImageFile(event.target.files?.[0] || null)}
          />
        </label>
        {oversized && <p className="text-sm text-rose-700">The image must be 10 MB or smaller.</p>}
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" name="isActive" defaultChecked={campus ? campus.isActive : true} className="h-4 w-4 accent-brand-600" />
          Show this campus in the mobile app
        </label>
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
          <button type="submit" disabled={busy || oversized} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? "Saving…" : campus ? "Save changes" : "Create campus"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CampusesSection({
  campuses,
  sellers,
  search,
  setSearch,
  onSave,
  onToggleActive,
  onDelete,
}: {
  campuses: Campus[];
  sellers: Seller[];
  search: string;
  setSearch: (value: string) => void;
  onSave: (
    data: Record<string, string | number | boolean>,
    imageFile: File | null,
    campusId?: string
  ) => Promise<boolean>;
  onToggleActive: (campus: Campus) => Promise<unknown>;
  onDelete: (campus: Campus) => void;
}) {
  const [editing, setEditing] = useState<Campus | "new" | null>(null);
  const [saving, setSaving] = useState(false);

  const q = search.trim().toLowerCase();
  const visible = campuses.filter(
    (campus) =>
      !q ||
      campus.name.toLowerCase().includes(q) ||
      (campus.subtitle || "").toLowerCase().includes(q)
  );

  const sellerCountFor = (name: string) =>
    sellers.filter((seller) => seller.campus.trim().toLowerCase() === name.trim().toLowerCase()).length;

  const handleSave = async (data: Record<string, string | number | boolean>, imageFile: File | null) => {
    setSaving(true);
    try {
      const saved = await onSave(data, imageFile, editing && editing !== "new" ? editing.id : undefined);
      if (saved) setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <TableFrame
        title="Campuses"
        description="Manage the campus cards students see on the mobile app home screen."
        actions={
          <div className="flex flex-col gap-2 sm:flex-row">
            <SearchBox value={search} onChange={setSearch} placeholder="Search campuses" />
            <button type="button" onClick={() => setEditing("new")} className={btnPrimary}>Add campus</button>
          </div>
        }
      >
        <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((campus) => {
            const sellerCount = sellerCountFor(campus.name);
            return (
              <article key={campus.id} className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg">
                <div className="relative h-32 overflow-hidden bg-emerald-50">
                  {campus.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={campus.imageUrl} alt={`${campus.name} campus`} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  )}
                  <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${campus.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                    {campus.isActive ? "Visible in app" : "Hidden"}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="truncate font-bold text-slate-900">{campus.name}</h3>
                  <p className="mt-1 truncate text-xs text-slate-500">{campus.subtitle || "No subtitle"}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {sellerCount} seller{sellerCount === 1 ? "" : "s"} · order {campus.sortOrder}
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <button type="button" onClick={() => setEditing(campus)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void onToggleActive(campus)}
                      className={`rounded-lg border px-3 py-2 text-xs font-bold ${campus.isActive ? "border-amber-200 text-amber-700 hover:bg-amber-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"}`}
                    >
                      {campus.isActive ? "Hide" : "Publish"}
                    </button>
                    <button type="button" onClick={() => onDelete(campus)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50">
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!visible.length && <EmptyState title="No campuses found" message="Add a campus to show it on the mobile app home screen." />}
      </TableFrame>

      {editing !== null && (
        <CampusFormModal
          key={editing === "new" ? "new" : editing.id}
          campus={editing === "new" ? null : editing}
          busy={saving}
          onClose={() => setEditing(null)}
          onSave={(data, imageFile) => handleSave(data, imageFile)}
        />
      )}
    </>
  );
}