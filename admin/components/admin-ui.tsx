"use client";

import type { ReactNode } from "react";
import type { AdminUser, OrderStats, OrderStatus, UserRole } from "@/lib/types";

export type Section = "Overview" | "Orders" | "Foods" | "Sellers" | "Campuses" | "Delivery Regions" | "Users" | "Settings";
export type LoginResponse = { token: string; user: AdminUser };
export type UserResponse = { user: AdminUser };

export const NAV_ITEMS: Array<{ label: Section }> = [
  { label: "Overview" },
  { label: "Orders" },
  { label: "Foods" },
  { label: "Sellers" },
  { label: "Campuses" },
  { label: "Delivery Regions" },
  { label: "Users" },
  { label: "Settings" },
];
export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "approved",
  "rejected",
  "preparing",
  "ready_for_pickup",
  "picked_up",
  "on_the_way",
  "delivered",
  "cancelled",
];
export const USER_ROLES: UserRole[] = ["customer", "courier", "rider", "seller", "admin"];
export const SELLER_CATEGORIES = ["Lounge/Cafe", "Stationery", "Mini-Shop", "Juice Bar"];
export const CAMPUSES = ["Tewodros", "Maraki", "Atse Fasil", "GC"];
export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100";

export const emptyStats: OrderStats = {
  totalOrders: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  preparing: 0,
  pickedUp: 0,
  onTheWay: 0,
  delivered: 0,
  cancelled: 0,
  revenue: 0,
  todayOrders: 0,
  todayRevenue: 0,
};

export function formatMoney(value: number | undefined): string {
  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export function formatDate(value: string | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

export function humanize(value: string): string {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-2 text-sm font-semibold text-slate-700">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Modal({
  title,
  onClose,
  children,
  width = "max-w-2xl",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`max-h-[90vh] w-full ${width} overflow-y-auto rounded-2xl bg-white shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            onClick={onClose}
            aria-label="Close dialog"
          >
            Close
          </button>
        </div>
        <div className="p-6">{children}</div>
      </section>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    delivered: "bg-green-50 text-green-700 ring-green-200",
    rejected: "bg-rose-50 text-rose-700 ring-rose-200",
    cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
    preparing: "bg-blue-50 text-blue-700 ring-blue-200",
    picked_up: "bg-violet-50 text-violet-700 ring-violet-200",
    on_the_way: "bg-orange-50 text-orange-700 ring-orange-200",
    ready_for_pickup: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        colors[status] || "bg-slate-100 text-slate-600 ring-slate-200"
      }`}
    >
      {humanize(status)}
    </span>
  );
}

export function TableFrame({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="font-bold text-slate-900">{title}</h2>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function ErrorBanner({
  message,
  onClose,
}: {
  message: string;
  onClose?: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <p>{message}</p>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss error">
          Dismiss
        </button>
      )}
    </div>
  );
}

export function NoticeBanner({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
      <span className="flex items-center gap-2">
        {message}
      </span>
      <button type="button" onClick={onClose} aria-label="Dismiss notice">
        Dismiss
      </button>
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full min-w-32 bg-transparent text-sm outline-none placeholder:text-slate-400"
      />
    </label>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <h3 className="font-bold text-slate-800">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500">{message}</p>
    </div>
  );
}
