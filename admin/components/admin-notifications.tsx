"use client";

import { useState } from "react";
import { Bell } from "lucide-react";

export interface AdminNotification {
  id: string;
  type: "order_created" | "order_status_changed";
  orderId: string;
  status: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export default function AdminNotifications({
  notifications,
  connected,
  onMarkAllRead,
  onOpenOrders,
}: {
  notifications: AdminNotification[];
  connected: boolean;
  onMarkAllRead: () => void;
  onOpenOrders: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const unreadCount = notifications.filter((notification) => !notification.read).length;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        title="Notifications"
        className="relative flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
      >
        <Bell size={17} aria-hidden="true" />
        <span className="hidden sm:inline">Notifications</span>
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          aria-label="Recent notifications"
          className="absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        >
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Notifications</h2>
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-500" : "bg-amber-500"}`} />
                {connected ? "Live order updates" : "Reconnecting to live updates"}
              </p>
            </div>
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={!unreadCount}
              className="text-xs font-semibold text-brand-700 disabled:text-slate-300"
            >
              Read all
            </button>
          </header>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length ? (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onMarkAllRead();
                    onOpenOrders();
                  }}
                  className={`block w-full border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${
                    notification.read ? "bg-white" : "bg-brand-50/60"
                  }`}
                >
                  <span className="flex items-start gap-2">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        notification.read ? "bg-slate-300" : "bg-brand-600"
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-slate-800">
                        {notification.title}
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-slate-600">
                        {notification.message}
                      </span>
                      <time
                        className="mt-1 block text-[11px] text-slate-400"
                        dateTime={notification.createdAt}
                      >
                        {new Date(notification.createdAt).toLocaleString()}
                      </time>
                    </span>
                  </span>
                </button>
              ))
            ) : (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                No notifications yet. New orders will appear here.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
