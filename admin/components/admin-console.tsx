"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_URL, apiRequest, unwrapList, unwrapObject } from "@/lib/api";
import type { AdminUser, Campus, DeliveryRegion, Food, Order, OrderStats, OrderStatus, Seller, UserRole } from "@/lib/types";
import {
  ErrorBanner,
  LoginResponse,
  NoticeBanner,
  Section,
  UserResponse,
  emptyStats,
  errorText,
} from "./admin-ui";
import { CampusesSection, DeliveryRegionsSection, FoodsSection, OrdersSection, Overview, SellersSection, SettingsSection, UsersSection } from "./admin-sections";
import { type AdminNotification } from "./admin-notifications";
import AdminLogin from "./admin-login";
import AdminSidebar from "./admin-sidebar";
import AdminHeader from "./admin-header";
import AdminModalHost, { type ModalKind } from "./admin-modal-host";
import { diffOrders, mergeNotifications, uploadImageFile } from "./admin-helpers";

const TOKEN_KEY = "food-del-admin-token";

export default function AdminConsole() {
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [section, setSection] = useState<Section>("Overview");
  const [stats, setStats] = useState<OrderStats>(emptyStats);
  const [orders, setOrders] = useState<Order[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [deliveryRegions, setDeliveryRegions] = useState<DeliveryRegion[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [liveConnected, setLiveConnected] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [sellerFilter, setSellerFilter] = useState("all");
  const [foodSellerFilter, setFoodSellerFilter] = useState("all");
  const [foodCampusFilter, setFoodCampusFilter] = useState("all");
  const [userCampusFilter, setUserCampusFilter] = useState("all");
  const [modal, setModal] = useState<ModalKind>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const previousOrderStatuses = useRef<Map<string, string> | null>(null);

  const refreshData = useCallback(async (authToken: string) => {
    const [statsRes, ordersRes, foodsRes, usersRes, sellersRes, regionsRes, campusesRes] = await Promise.all([
      apiRequest<{ data: OrderStats }>("/orders/stats", authToken),
      apiRequest<unknown>("/orders/all", authToken),
      apiRequest<unknown>("/foods/all", authToken),
      apiRequest<unknown>("/auth/users", authToken),
      apiRequest<unknown>("/sellers/all", authToken),
      apiRequest<unknown>("/delivery-regions/all", authToken),
      apiRequest<unknown>("/campuses/all", authToken),
    ]);
    setStats(unwrapObject<OrderStats>(statsRes, "order stats"));
    const nextOrders = unwrapList<Order>(ordersRes, "orders");
    setOrders(nextOrders);
    const changes = diffOrders(previousOrderStatuses.current, nextOrders);
    previousOrderStatuses.current = new Map(nextOrders.map((o) => [o.id, o.status]));
    if (changes.length) setNotifications((current) => mergeNotifications(current, changes));
    setFoods(unwrapList<Food>(foodsRes, "foods").filter((food) => Boolean(food.sellerId)));
    setUsers(unwrapList<AdminUser>(usersRes, "users"));
    setSellers(unwrapList<Seller>(sellersRes, "sellers"));
    setDeliveryRegions(unwrapList<DeliveryRegion>(regionsRes, "delivery regions"));
    setCampuses(unwrapList<Campus>(campusesRes, "campuses"));
  }, []);

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setAdmin(null);
    setSidebarOpen(false);
  }, []);

  useEffect(() => {
    let active = true;
    const savedToken = window.localStorage.getItem(TOKEN_KEY);
    if (!savedToken) {
      setAuthLoading(false);
      return () => { active = false; };
    }
    (async () => {
      try {
        const res = await apiRequest<UserResponse>("/auth/me", savedToken);
        if (res.user?.role !== "admin") throw new Error("This account does not have admin permissions.");
        if (!active) return;
        setToken(savedToken);
        setAdmin(res.user);
        setDataLoading(true);
        await refreshData(savedToken);
      } catch (err) {
        if (active) { clearSession(); setError(errorText(err)); }
      } finally {
        if (active) { setDataLoading(false); setAuthLoading(false); }
      }
    })();
    return () => { active = false; };
  }, [clearSession, refreshData]);

  useEffect(() => {
    if (!token) return;
    const sync = () => {
      if (document.visibilityState === "visible") {
        void refreshData(token).catch((err: unknown) => setError(errorText(err)));
      }
    };
    window.addEventListener("focus", sync);
    const timer = window.setInterval(sync, 15_000);
    return () => { window.removeEventListener("focus", sync); window.clearInterval(timer); };
  }, [token, refreshData]);

  useEffect(() => {
    if (!token) return;
    const socket = io(`${API_URL.replace(/\/api\/?$/, "")}/admin`, { auth: { token } });
    const handleNotification = (incoming: Omit<AdminNotification, "read">) => {
      const notification: AdminNotification = {
        ...incoming,
        id: incoming.id || `${incoming.type}:${incoming.orderId}:${incoming.status}`,
        read: false,
      };
      setNotifications((current) => mergeNotifications(current, [notification]));
      void refreshData(token).catch((err: unknown) => setError(errorText(err)));
    };
    socket.on("connect", () => {
      setLiveConnected(true);
      void refreshData(token).catch((err: unknown) => setError(errorText(err)));
    });
    socket.on("disconnect", () => setLiveConnected(false));
    socket.on("connect_error", () => setLiveConnected(false));
    socket.on("admin:notification", handleNotification);
    return () => {
      setLiveConnected(false);
      socket.disconnect();
    };
  }, [token, refreshData]);

  const runAction = useCallback(
    async (action: () => Promise<unknown>, successMessage: string): Promise<boolean> => {
      if (!token) return false;
      setBusy(true);
      setError("");
      setNotice("");
      try {
        await action();
        await refreshData(token);
        setNotice(successMessage);
        return true;
      } catch (err) {
        setError(errorText(err));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [refreshData, token]
  );

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await apiRequest<LoginResponse>("/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify({
          email: String(formData.get("email") || "").trim().toLowerCase(),
          password: String(formData.get("password") || ""),
        }),
      });
      if (!res.token || res.user?.role !== "admin") {
        throw new Error("Admin access is required to sign in to this website.");
      }
      window.localStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setAdmin(res.user);
      setDataLoading(true);
      await refreshData(res.token);
      setNotice("Welcome back.");
    } catch (err) {
      clearSession();
      setError(errorText(err));
    } finally {
      setDataLoading(false);
      setBusy(false);
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    setSection("Overview");
    setError("");
    setNotice("");
  };

  const q = search.toLowerCase();
  const visibleOrders = useMemo(
    () =>
      orders.filter((o) => {
        const customer = o.customer?.name || o.user?.name || "";
        return !q || customer.toLowerCase().includes(q) || o.id.toLowerCase().includes(q);
      }),
    [orders, q]
  );
  const visibleFoods = useMemo(
    () => foods.filter((food) => {
      const matchesSeller = foodSellerFilter === "all" || food.sellerId === foodSellerFilter;
      const selectedCampus = sellers.find((seller) => seller.id === food.sellerId)?.campus;
      const matchesCampus = foodCampusFilter === "all" || selectedCampus === foodCampusFilter;
      const matchesSearch = `${food.name} ${food.category || ""} ${food.sellerName || ""}`.toLowerCase().includes(q);
      return matchesSeller && matchesCampus && matchesSearch;
    }),
    [foodCampusFilter, foodSellerFilter, foods, q, sellers]
  );
  const foodCampuses = useMemo(
    () => [...new Set(sellers.map((seller) => seller.campus.trim()).filter(Boolean))].sort(),
    [sellers]
  );
  const foodSellers = useMemo(
    () => foodCampusFilter === "all"
      ? sellers
      : sellers.filter((seller) => seller.campus === foodCampusFilter),
    [foodCampusFilter, sellers]
  );
  const visibleUsers = useMemo(
    () => users.filter((user) => {
      const matchesCampus = userCampusFilter === "all" || user.campus === userCampusFilter;
      const matchesSearch = `${user.name} ${user.email} ${user.role} ${user.campus || ""}`.toLowerCase().includes(q);
      return matchesCampus && matchesSearch;
    }),
    [q, userCampusFilter, users]
  );
  const userCampuses = useMemo(
    () => [...new Set(users.map((user) => user.campus?.trim()).filter((campus): campus is string => Boolean(campus)))].sort(),
    [users]
  );
  const visibleSellers = useMemo(() => {
    const now = Date.now();
    return sellers.filter((s) => {
      const state = !s.isApproved ? "pending" : new Date(s.subscriptionExpiry).getTime() > now ? "active" : "expired";
      return (sellerFilter === "all" || sellerFilter === state) && `${s.businessName} ${s.ownerName || ""} ${s.campus}`.toLowerCase().includes(q);
    });
  }, [q, sellerFilter, sellers]);

  if (authLoading) {
    return <div className="grid min-h-screen place-items-center text-sm font-semibold text-slate-500">Checking admin session…</div>;
  }

  if (!token || !admin) {
    return <AdminLogin error={error} busy={busy} onSubmit={(e) => void handleLogin(e)} />;
  }

  const refresh = () => {
    setDataLoading(true);
    void refreshData(token)
      .then(() => setNotice("Data refreshed."))
      .catch((err: unknown) => setError(errorText(err)))
      .finally(() => setDataLoading(false));
  };

  const selectSection = (next: Section) => {
    setSection(next);
    setSearch("");
    setSidebarOpen(false);
  };

  const closeModal = () => {
    setModal(null);
  };

  return (
    <div className="min-h-screen bg-[#f5f7f6] lg:flex">
      <AdminSidebar
        section={section}
        pendingOrders={stats.pending}
        admin={admin}
        open={sidebarOpen}
        onSelect={selectSection}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          section={section}
          admin={admin}
          dataLoading={dataLoading}
          notifications={notifications}
          liveConnected={liveConnected}
          onOpenMenu={() => setSidebarOpen(true)}
          onRefresh={refresh}
          onLogout={handleLogout}
          onOpenSettings={() => selectSection("Settings")}
          onMarkAllRead={() => setNotifications((current) => current.map((item) => ({ ...item, read: true })))}
          onOpenOrders={() => selectSection("Orders")}
        />

        <div className="mx-auto w-full max-w-[1500px] flex-1 space-y-6 px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
          {error && <ErrorBanner message={error} onClose={() => setError("")} />}
          {notice && <NoticeBanner message={notice} onClose={() => setNotice("")} />}

          {section === "Overview" && (
            <Overview
              stats={stats}
              sellers={sellers}
              users={users}
              orders={orders.slice(0, 6)}
              onGoToOrders={() => setSection("Orders")}
            />
          )}

          {section === "Orders" && (
            <OrdersSection
              orders={visibleOrders}
              search={search}
              setSearch={setSearch}
              busy={busy}
              onStatusChange={(id, status: OrderStatus) =>
                runAction(
                  () => apiRequest(`/orders/${id}/status`, token, { method: "PATCH", body: JSON.stringify({ status }) }),
                  `Order status changed to ${status.replaceAll("_", " ")}.`
                )
              }
              onDelete={(id) => {
                if (window.confirm("Permanently delete this order?")) {
                  void runAction(() => apiRequest(`/orders/${id}`, token, { method: "DELETE" }), "Order deleted.");
                }
              }}
            />
          )}

          {section === "Foods" && (
            <FoodsSection
              foods={visibleFoods}
              sellers={foodSellers}
              campuses={foodCampuses}
              selectedCampus={foodCampusFilter}
              setSelectedCampus={(campus) => {
                setFoodCampusFilter(campus);
                setFoodSellerFilter("all");
              }}
              selectedSellerId={foodSellerFilter}
              setSelectedSellerId={setFoodSellerFilter}
              search={search}
              setSearch={setSearch}
              onSave={(data, foodId) =>
                runAction(
                  () => apiRequest(foodId ? `/foods/${foodId}` : "/foods", token, {
                    method: foodId ? "PUT" : "POST",
                    body: JSON.stringify(data),
                  }),
                  foodId ? "Food item updated." : "Food item created."
                )
              }
              onDelete={(food) => {
                if (!window.confirm(`Permanently delete "${food.name}" from ${food.sellerName || "this seller"}'s menu?`)) return;
                void runAction(
                  () => apiRequest(`/foods/${food.id}`, token, { method: "DELETE" }),
                  `${food.name} was deleted.`
                );
              }}
            />
          )}

          {section === "Sellers" && (
            <SellersSection
              sellers={visibleSellers}
              search={search}
              setSearch={setSearch}
              filter={sellerFilter}
              setFilter={setSellerFilter}
              onAdd={() => setModal("seller")}
              onApprove={(seller) =>
                runAction(
                  () => apiRequest(`/sellers/${seller.id}`, token, { method: "PATCH", body: JSON.stringify({ isApproved: true, extendDays: 30 }) }),
                  `${seller.businessName} approved and published.`
                )
              }
              onSetApproval={(seller, isApproved) =>
                runAction(
                  () => apiRequest(`/sellers/${seller.id}`, token, { method: "PATCH", body: JSON.stringify({ isApproved }) }),
                  `${seller.businessName} ${isApproved ? "published" : "unpublished"}.`
                )
              }
              onToggleOpen={(seller) =>
                runAction(
                  () => apiRequest(`/sellers/${seller.id}`, token, { method: "PATCH", body: JSON.stringify({ isOpen: !seller.isOpen }) }),
                  `${seller.businessName} ${seller.isOpen ? "paused" : "opened"}.`
                )
              }
              onRenew={(seller) => {
                const rawDays = window.prompt("How many days should be added to this seller’s subscription?", "30");
                if (rawDays === null) return;
                const days = Number(rawDays);
                if (!Number.isInteger(days) || days < 1) { setError("Enter a whole number of at least 1 day."); return; }
                void runAction(
                  () => apiRequest(`/sellers/${seller.id}`, token, { method: "PATCH", body: JSON.stringify({ extendDays: days, subscriptionPlan: days >= 90 ? "Quarterly" : "Monthly" }) }),
                  `Subscription extended by ${days} days.`
                );
              }}
              onDelete={(seller) => {
                if (!window.confirm(`Permanently remove ${seller.businessName} as a seller? Its menu items will be unpublished and the seller login will become a customer account.`)) return;
                void runAction(
                  () => apiRequest(`/sellers/${seller.id}`, token, { method: "DELETE" }),
                  `${seller.businessName} was removed as a seller.`
                );
              }}
            />
          )}

          {section === "Users" && (
            <UsersSection
              users={visibleUsers}
              campuses={userCampuses}
              selectedCampus={userCampusFilter}
              setSelectedCampus={setUserCampusFilter}
              search={search}
              setSearch={setSearch}
              currentUserId={admin.id}
              onCreate={(data) =>
                runAction(
                  () => apiRequest("/auth/users", token, { method: "POST", body: JSON.stringify(data) }),
                  "User account created."
                )
              }
              onRoleChange={(user, role: UserRole) =>
                runAction(
                  () => apiRequest(`/auth/users/${user.id}/role`, token, { method: "PUT", body: JSON.stringify({ role }) }),
                  `${user.name}'s role changed to ${role}.`
                )
              }
              onDelete={(user) => {
                if (!window.confirm(
                  `Permanently delete ${user.name} (${user.email})? This can also delete their account-owned records and cannot be undone.`
                )) return;
                void runAction(
                  () => apiRequest(`/auth/users/${user.id}`, token, { method: "DELETE" }),
                  `${user.name} was deleted.`
                );
              }}
            />
          )}

          {section === "Campuses" && (
            <CampusesSection
              campuses={campuses}
              sellers={sellers}
              search={search}
              setSearch={setSearch}
              onSave={(data, imageFile, campusId) =>
                runAction(async () => {
                  const uploadedImage = imageFile
                    ? await uploadImageFile(imageFile, token)
                    : undefined;
                  await apiRequest(campusId ? `/campuses/${campusId}` : "/campuses", token, {
                    method: campusId ? "PATCH" : "POST",
                    body: JSON.stringify({
                      ...data,
                      ...(uploadedImage ? { imageUrl: uploadedImage } : {}),
                    }),
                  });
                }, campusId ? "Campus updated." : "Campus created.")
              }
              onToggleActive={(campus) =>
                runAction(
                  () => apiRequest(`/campuses/${campus.id}`, token, {
                    method: "PATCH",
                    body: JSON.stringify({ isActive: !campus.isActive }),
                  }),
                  `${campus.name} ${campus.isActive ? "hidden from the app" : "published to the app"}.`
                )
              }
              onDelete={(campus) => {
                if (!window.confirm(`Permanently delete campus "${campus.name}"?`)) return;
                void runAction(
                  () => apiRequest(`/campuses/${campus.id}`, token, { method: "DELETE" }),
                  `${campus.name} was deleted.`
                );
              }}
            />
          )}

          {section === "Delivery Regions" && (
            <DeliveryRegionsSection
              regions={deliveryRegions}
              sellers={sellers}
              onSave={(data, id) =>
                runAction(
                  () => apiRequest(id ? `/delivery-regions/${id}` : "/delivery-regions", token, {
                    method: id ? "PATCH" : "POST",
                    body: JSON.stringify(data),
                  }),
                  id ? "Delivery place updated." : "Delivery place created."
                )
              }
              onToggleActive={(region) =>
                void runAction(
                  () => apiRequest(`/delivery-regions/${region.id}`, token, {
                    method: "PATCH",
                    body: JSON.stringify({ isActive: !region.isActive }),
                  }),
                  `${region.name} ${region.isActive ? "disabled" : "enabled"}.`
                )
              }
              onDelete={(region) => {
                if (!window.confirm(`Delete "${region.name}" for ${region.seller?.businessName || "this seller"}? Existing orders will keep their saved delivery fee and place name.`)) return;
                void runAction(
                  () => apiRequest(`/delivery-regions/${region.id}`, token, { method: "DELETE" }),
                  `${region.name} deleted.`
                );
              }}
            />
          )}

          {section === "Settings" && <SettingsSection admin={admin} token={token} onProfileSaved={setAdmin} onAction={runAction} />}
        </div>
      </main>

      <AdminModalHost
        modal={modal}
        token={token}
        busy={busy}
        onClose={closeModal}
        runAction={runAction}
      />
    </div>
  );
}