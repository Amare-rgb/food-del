"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { AdminUser } from "@/lib/types";
import type { Section } from "./admin-ui";
import AdminNotifications, { type AdminNotification } from "./admin-notifications";

type Props = {
  section: Section;
  admin: AdminUser;
  dataLoading: boolean;
  notifications: AdminNotification[];
  liveConnected: boolean;
  onOpenMenu: () => void;
  onRefresh: () => void;
  onLogout: () => void;
  onOpenSettings: () => void;
  onMarkAllRead: () => void;
  onOpenOrders: () => void;
};

function initialsOf(name?: string) {
  const parts = (name || "Admin").trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1
      ? parts[0][0] + parts[parts.length - 1][0]
      : (parts[0] || "A").slice(0, 2);
  return letters.toUpperCase();
}

function ProfileMenu({
  admin,
  onOpenSettings,
  onLogout,
}: {
  admin: AdminUser;
  onOpenSettings: () => void;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initials = initialsOf(admin.name);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 transition hover:bg-slate-50 sm:pr-3.5"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-xs font-bold text-white">
          {initials}
        </span>
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-[140px] truncate text-sm font-semibold leading-4 text-slate-900">
            {admin.name}
          </span>
          <span className="block text-[11px] font-medium leading-4 text-slate-500">
            Administrator
          </span>
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-sm font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{admin.name}</p>
              <p className="truncate text-xs text-slate-500">{admin.email}</p>
              <span className="mt-1.5 inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                Admin
              </span>
            </div>
          </div>
          <div className="p-2">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenSettings();
              }}
              className="flex w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Profile &amp; settings
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminHeader({
  section,
  admin,
  dataLoading,
  notifications,
  liveConnected,
  onOpenMenu,
  onRefresh,
  onLogout,
  onOpenSettings,
  onMarkAllRead,
  onOpenOrders,
}: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-3 sm:px-7 lg:px-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 lg:hidden"
          >
            Menu
          </button>
          <div>
            <p className="text-xs font-semibold text-slate-400">Admin workspace / {section}</p>
            <h1 className="mt-0.5 text-lg font-bold text-slate-900 sm:text-xl">
              {section === "Overview" ? "Dashboard overview" : section}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onRefresh}
            disabled={dataLoading}
            aria-label={dataLoading ? "Refreshing data" : "Refresh data"}
            title={dataLoading ? "Refreshing data" : "Refresh data"}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={17} aria-hidden="true" className={dataLoading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">{dataLoading ? "Refreshing…" : "Refresh"}</span>
          </button>
          <AdminNotifications
            notifications={notifications}
            connected={liveConnected}
            onMarkAllRead={onMarkAllRead}
            onOpenOrders={onOpenOrders}
          />
          <ProfileMenu admin={admin} onOpenSettings={onOpenSettings} onLogout={onLogout} />
        </div>
      </div>
    </header>
  );
}