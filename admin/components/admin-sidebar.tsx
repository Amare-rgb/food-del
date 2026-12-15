"use client";

import Image from "next/image";
import type { AdminUser } from "@/lib/types";
import { NAV_ITEMS, type Section } from "./admin-ui";
import logo from "@/app/public/logo.jpeg";

type Props = {
  section: Section;
  pendingOrders: number;
  admin: AdminUser;
  open: boolean;
  onSelect: (next: Section) => void;
  onClose: () => void;
  onLogout: () => void;
};

export default function AdminSidebar({
  section,
  pendingOrders,
  admin,
  open,
  onSelect,
  onClose,
  onLogout,
}: Props) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-emerald-950/35 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-emerald-100 px-4 py-6 text-emerald-950 shadow-xl transition-transform lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:translate-x-0 lg:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          backgroundColor: "#d1fae5",
          backgroundImage:
            "linear-gradient(135deg, rgba(255,255,255,0.65), rgba(167,243,208,0.72)), linear-gradient(rgba(6, 95, 70, 0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(6, 95, 70, 0.07) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 30px 30px, 30px 30px",
        }}
      >
        <div className="flex items-center justify-between px-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
              <Image src={logo} alt="Food Delivery logo" width={40} height={40} />
            </div>
            <div>
              <p className="font-bold leading-5">Food Delivery</p>
              <p className="text-xs font-semibold text-emerald-800">Admin workspace</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg px-2 py-1 text-sm font-semibold text-emerald-800 hover:bg-emerald-200 lg:hidden"
          >
            Close
          </button>
        </div>
        <div className="mb-3 mt-9 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
          Workspace
        </div>
        <nav className="space-y-1.5">
          {NAV_ITEMS.map(({ label }) => (
            <button
              key={label}
              type="button"
              onClick={() => onSelect(label)}
              className={`flex w-full items-center rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                section === label
                  ? "bg-emerald-700 text-white ring-1 ring-inset ring-emerald-800 shadow-md"
                  : "text-emerald-950/85 hover:bg-emerald-200/90 hover:text-emerald-950"
              }`}
            >
              {label}
              {label === "Orders" && pendingOrders > 0 && (
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold ${section === label ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-900"}`}>
                  {pendingOrders}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-slate-200 bg-white/90 p-4 text-slate-800 shadow-sm">
          <p className="truncate text-sm font-semibold">{admin.name}</p>
          <p className="truncate text-xs text-slate-500">{admin.email}</p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-4 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
