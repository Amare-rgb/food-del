import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Modal,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import SellerAnalyticsCharts from '../../components/SellerAnalyticsCharts';
import SellerOrderStatusModal, {
  SELLER_STATUS_META,
} from '../../components/SellerOrderStatusModal';
import { UOG_THEME } from '../../data/campusData';
import type { Order, OrderStatus, SellerAnalytics } from '../../types/types';

const toDayKey = (value: string | Date) => {
  const dt = new Date(value);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const SellerDashboardScreen = ({ navigation }: any) => {
  const {
    activeSeller,
    toggleSellerOpen,
    renewSellerSubscription,
    products,
    toggleProductStock,
    campusOrders,
    updateCampusOrderStatus,
    refreshOrders,
    refreshCatalog,
  } = useApp();

  const [refreshing, setRefreshing] = useState(false);
  const [renewModalVisible, setRenewModalVisible] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'Monthly' | 'Quarterly'>('Monthly');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refreshOrders();
    }, [refreshOrders])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshOrders(), refreshCatalog()]);
    setRefreshing(false);
  };

  const sellerProducts = useMemo(
    () => (activeSeller ? products.filter((p) => p.sellerId === activeSeller.id) : []),
    [products, activeSeller?.id]
  );

  const sellerOrders = useMemo(
    () => (activeSeller ? campusOrders.filter((o) => o.sellerId === activeSeller.id) : []),
    [campusOrders, activeSeller?.id]
  );

  const analytics = useMemo<SellerAnalytics>(() => {
    const todayKey = toDayKey(new Date());
    const dailyMap = new Map<
      string,
      { dateKey: string; label: string; revenue: number; orders: number }
    >();

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - offset);
      const key = toDayKey(d);
      const label =
        offset === 0
          ? 'Today'
          : d.toLocaleDateString('en-US', { weekday: 'short' });
      dailyMap.set(key, { dateKey: key, label, revenue: 0, orders: 0 });
    }

    const statusCounts = {
      pending: 0,
      preparing: 0,
      ready_for_pickup: 0,
      delivered: 0,
      other: 0,
    };

    const uniqueCustomers = new Set<string>();
    const productStatsMap = new Map<
      string,
      { name: string; quantity: number; revenue: number }
    >();
    const menuNameById = new Map(sellerProducts.map((m) => [m.id, m.name]));
    const menuPriceById = new Map(
      sellerProducts.map((m) => [m.id, Number(m.price || 0)])
    );

    let totalRevenue = 0;
    let validOrders = 0;
    let todayRevenue = 0;
    let todayOrders = 0;
    const paymentMap = {
      chapa: { method: 'Chapa', count: 0, amount: 0 },
      cash: { method: 'Cash', count: 0, amount: 0 },
    };

    for (const o of sellerOrders) {
      const cust: any = (o as any).customer || o.user || {};
      uniqueCustomers.add(
        o.customerId || cust.id || cust.email || cust.name || o.id
      );

      const st = String(o.status || 'pending').toLowerCase();
      const amt = Number(o.totalAmount ?? o.total ?? 0);
      const isCancelled = st === 'rejected' || st === 'cancelled';

      if (st === 'pending') statusCounts.pending += 1;
      else if (st === 'approved' || st === 'preparing') statusCounts.preparing += 1;
      else if (
        st === 'ready_for_pickup' ||
        st === 'picked_up' ||
        st === 'on_the_way'
      ) {
        statusCounts.ready_for_pickup += 1;
      } else if (st === 'delivered') {
        statusCounts.delivered += 1;
      } else {
        statusCounts.other += 1;
      }

      if (!isCancelled) {
        validOrders += 1;
        totalRevenue += amt;

        if (o.createdAt) {
          const key = toDayKey(o.createdAt);
          if (dailyMap.has(key)) {
            const entry = dailyMap.get(key)!;
            entry.revenue += amt;
            entry.orders += 1;
          }
          if (key === todayKey) {
            todayRevenue += amt;
            todayOrders += 1;
          }
        }

        const pm = String(o.paymentMethod || 'cash').toLowerCase();
        const pmBucket = pm === 'chapa' ? paymentMap.chapa : paymentMap.cash;
        pmBucket.count += 1;
        pmBucket.amount += amt;

        const rawItems = Array.isArray(o.items) ? o.items : [];
        for (const it of rawItems) {
          const qty = Number(it?.quantity || 1);
          const foodId = it?.foodId;
          const itemName =
            it?.name || (foodId && menuNameById.get(foodId)) || 'Menu Item';
          const unitPrice = Number(
            it?.price ?? (foodId && menuPriceById.get(foodId)) ?? 0
          );
          const prev = productStatsMap.get(itemName) || {
            name: itemName,
            quantity: 0,
            revenue: 0,
          };
          prev.quantity += qty;
          prev.revenue += unitPrice * qty;
          productStatsMap.set(itemName, prev);
        }
      }
    }

    const categoryMap = new Map<
      string,
      { category: string; inStock: number; outOfStock: number; total: number }
    >();
    let inStockProducts = 0;
    for (const item of sellerProducts) {
      if (item.inStock) inStockProducts += 1;
      const catName = item.category || 'Other';
      const bucket = categoryMap.get(catName) || {
        category: catName,
        inStock: 0,
        outOfStock: 0,
        total: 0,
      };
      bucket.total += 1;
      if (item.inStock) bucket.inStock += 1;
      else bucket.outOfStock += 1;
      categoryMap.set(catName, bucket);
    }

    const statusBreakdown = [
      { key: 'pending', label: 'Pending', count: statusCounts.pending, color: '#F59E0B' },
      { key: 'preparing', label: 'Preparing', count: statusCounts.preparing, color: '#2563EB' },
      { key: 'ready_for_pickup', label: 'Ready / Transit', count: statusCounts.ready_for_pickup, color: '#7C3AED' },
      { key: 'delivered', label: 'Delivered', count: statusCounts.delivered, color: '#1B5E20' },
      { key: 'other', label: 'Rejected / Cancelled', count: statusCounts.other, color: '#DC2626' },
    ];

    const topProducts = Array.from(productStatsMap.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 5);

    return {
      summary: {
        totalOrders: sellerOrders.length,
        validOrders,
        pendingOrders: statusCounts.pending,
        preparingOrders: statusCounts.preparing,
        readyOrders: statusCounts.ready_for_pickup,
        deliveredOrders: statusCounts.delivered,
        rejectedOrders: statusCounts.other,
        totalRevenue,
        todayRevenue,
        todayOrders,
        uniqueCustomers: uniqueCustomers.size,
        totalProducts: sellerProducts.length,
        inStockProducts,
        outOfStockProducts: sellerProducts.length - inStockProducts,
      },
      dailyTrend: Array.from(dailyMap.values()),
      statusBreakdown,
      topProducts,
      categoryStock: Array.from(categoryMap.values()),
      paymentBreakdown: [paymentMap.chapa, paymentMap.cash],
    };
  }, [sellerOrders, sellerProducts]);

  const inStockCount = analytics.summary.inStockProducts;
  const totalProductsCount = analytics.summary.totalProducts;

  const incomingOrders = useMemo(
    () =>
      sellerOrders.filter((o) => {
        const s = String(o.status).toLowerCase();
        return s === 'pending' || s === 'approved' || s === 'preparing';
      }),
    [sellerOrders]
  );

  const pendingCount = analytics.summary.pendingOrders;
  const uniqueCustomersCount = analytics.summary.uniqueCustomers;
  const displayRevenue = analytics.summary.totalRevenue;

  const subInfo = useMemo(() => {
    const expiryDate = new Date(activeSeller?.subscriptionExpiry || 0);
    const diff = expiryDate.getTime() - Date.now();
    const daysLeft = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    const totalCycle = activeSeller?.subscriptionPlan === 'Quarterly' ? 90 : 30;
    const progressPct = Math.min(100, Math.round((daysLeft / totalCycle) * 100));
    const formattedExpiry =
      Number.isFinite(expiryDate.getTime()) && expiryDate.getTime() > 0
        ? expiryDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : 'Not active';
    return {
      active: daysLeft > 0,
      expiringSoon: daysLeft > 0 && daysLeft <= 5,
      daysLeft,
      progressPct,
      formattedExpiry,
    };
  }, [activeSeller?.subscriptionExpiry, activeSeller?.subscriptionPlan]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const handleOrderStatus = async (
    order: Order,
    status: OrderStatus,
    label: string
  ) => {
    try {
      await updateCampusOrderStatus(order.id, status);
      showNotice(`Order #${order.id.slice(-6).toUpperCase()} marked ${label}.`);
    } catch (e: any) {
      showNotice(e?.message || 'Could not update order status.');
    }
  };

  const handleToggleStock = async (productId: string) => {
    await toggleProductStock(productId);
  };

  if (!activeSeller) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.heroHeader, { margin: 16, alignItems: 'center', gap: 8 }]}>
          <Text style={styles.loungeName}>No Storefront Linked</Text>
          <Text style={[styles.loungeMeta, { textAlign: 'center' }]}>
            Ask an Admin to create or link your Campus Seller storefront profile.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[UOG_THEME.green]}
            tintColor={UOG_THEME.green}
          />
        }
      >
        {/* ─── Toast Notification Banner ─── */}
        {notice ? (
          <View style={styles.toastBanner}>
            <Text style={styles.toastText}>{notice}</Text>
          </View>
        ) : null}

        {/* ─── Merchant Hero Header ─── */}
        <View style={styles.heroHeader}>
          <View style={styles.heroTopRow}>
            {activeSeller.imageUrl ? (
              <Image
                source={{ uri: activeSeller.imageUrl }}
                style={styles.storeLogo}
              />
            ) : (
              <View style={[styles.storeLogo, styles.storeLogoFallback]}>
                <Text style={styles.storeLogoText}>
                  {activeSeller.businessName?.[0]?.toUpperCase() || 'S'}
                </Text>
              </View>
            )}

            <View style={styles.heroTitleCol}>
              <View style={styles.nameBadgeRow}>
                <Text style={styles.loungeName} numberOfLines={1}>
                  {activeSeller.businessName}
                </Text>
                {activeSeller.isApproved ? (
                  <View style={styles.verifiedTag}>
                    <Text style={styles.verifiedTagText}>Verified</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.loungeMeta} numberOfLines={1}>
                {activeSeller.category} • {activeSeller.campus} Campus
              </Text>
              <View style={styles.heroMetaPills}>
                <View style={styles.miniPill}>
                  <Text style={styles.miniPillText}>
                    Rating {(activeSeller.rating ?? 4.8).toFixed(1)}
                  </Text>
                </View>
                <View style={styles.miniPill}>
                  <Text style={styles.miniPillText}>
                    {activeSeller.deliveryTime || '15-20 mins'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.liveControlBar}>
            <View style={styles.liveLabelWrap}>
              <View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor: activeSeller.isOpen ? '#16A34A' : '#DC2626',
                  },
                ]}
              />
              <Text style={styles.liveTitle}>
                {activeSeller.isOpen
                  ? 'Storefront is LIVE & accepting orders'
                  : 'Storefront is PAUSED (Closed)'}
              </Text>
            </View>
            <Switch
              value={activeSeller.isOpen}
              onValueChange={(v) => {
                toggleSellerOpen(activeSeller.id, v);
                showNotice(
                  v
                    ? `${activeSeller.businessName} is now Open!`
                    : `${activeSeller.businessName} paused incoming orders.`
                );
              }}
              trackColor={{ false: '#FCA5A5', true: '#86EFAC' }}
              thumbColor={activeSeller.isOpen ? UOG_THEME.green : '#DC2626'}
            />
          </View>
        </View>

        {/* ─── Subscription Card with Progress Bar ─── */}
        <View style={styles.subCard}>
          <View style={styles.subTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.subOverline}>
                {activeSeller.subscriptionPlan?.toUpperCase() || 'MONTHLY'} SUBSCRIPTION
              </Text>
              <Text style={styles.subTitle}>
                {subInfo.active
                  ? `${subInfo.daysLeft} Days Left • Renews ${subInfo.formattedExpiry}`
                  : 'Expired — Renew now to appear on Campus Home'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.renewBtn}
              onPress={() => setRenewModalVisible(true)}
              activeOpacity={0.85}
            >
              <Text style={styles.renewBtnText}>Renew</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.subProgressTrack}>
            <View
              style={[
                styles.subProgressFill,
                {
                  width: `${subInfo.progressPct}%`,
                  backgroundColor: subInfo.active
                    ? subInfo.expiringSoon
                      ? '#F59E0B'
                      : UOG_THEME.gold
                    : '#FCA5A5',
                },
              ]}
            />
          </View>
        </View>

        {/* ─── 2x2 Bento KPI Cards (Database totals) ─── */}
        <View style={styles.kpiGrid}>
          <TouchableOpacity
            style={[styles.kpiCard, { borderTopColor: UOG_THEME.green }]}
            activeOpacity={0.85}
            onPress={() => navigation?.navigate('SellerEarnings')}
          >
            <PriceText
              amount={displayRevenue}
              style={styles.kpiValue}
              currencyStyle={styles.kpiCurrency}
              numberOfLines={1}
            />
            <Text style={styles.kpiLabel}>Total Sales</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.kpiCard, { borderTopColor: '#D97706' }]}
            activeOpacity={0.85}
            onPress={() => navigation?.navigate('SellerOrders')}
          >
            <Text style={styles.kpiValue}>{pendingCount}</Text>
            <Text style={styles.kpiLabel}>Pending Orders</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.kpiCard, { borderTopColor: '#7E22CE' }]}
            activeOpacity={0.85}
            onPress={() => navigation?.navigate('SellerUsers')}
          >
            <Text style={styles.kpiValue}>{uniqueCustomersCount}</Text>
            <Text style={styles.kpiLabel}>Store Users</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.kpiCard, { borderTopColor: '#1D4ED8' }]}
            activeOpacity={0.85}
            onPress={() => navigation?.navigate('SellerProducts')}
          >
            <Text style={styles.kpiValue}>
              {inStockCount}
              <Text style={styles.kpiFraction}>/{totalProductsCount}</Text>
            </Text>
            <Text style={styles.kpiLabel}>Menu In Stock</Text>
          </TouchableOpacity>
        </View>

        {/* ─── Graphical Overview Charts from Database Orders & Menu ─── */}
        <SellerAnalyticsCharts analytics={analytics} loading={false} />

        {/* ─── Live Incoming Orders (Tap card to change status) ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Live Incoming Orders</Text>
          <TouchableOpacity onPress={() => navigation?.navigate('SellerOrders')}>
            <Text style={styles.sectionAction}>See All ({sellerOrders.length})</Text>
          </TouchableOpacity>
        </View>

        {incomingOrders.length > 0 ? (
          incomingOrders.map((order) => {
            const st = String(order.status).toLowerCase();
            const badge = SELLER_STATUS_META[st] || {
              label: order.status,
              bg: '#F3F4F6',
              fg: '#374151',
              stripe: '#9CA3AF',
            };
            const itemList = Array.isArray(order.items) ? order.items : [];
            const isPaid = String(order.paymentStatus).toLowerCase() === 'paid';
            return (
              <TouchableOpacity
                key={order.id}
                style={[styles.orderCard, { borderLeftColor: badge.stripe }]}
                onPress={() => setSelectedOrder(order)}
                activeOpacity={0.88}
              >
                <View style={styles.orderTop}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.orderBadgeRow}>
                      <Text style={styles.orderCode}>
                        #{order.id.slice(-6).toUpperCase()}
                      </Text>
                      <View style={[styles.payPill, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.payPillText, { color: badge.fg }]}>
                          {badge.label}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.payPill,
                          {
                            backgroundColor: isPaid
                              ? UOG_THEME.openBg
                              : UOG_THEME.goldLight,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.payPillText,
                            { color: isPaid ? UOG_THEME.openText : '#B45309' },
                          ]}
                        >
                          {isPaid ? 'CHAPA PAID' : 'CASH'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.orderCustomer}>
                      {order.user?.name || 'Student'} • {order.dormBlock || 'Campus'}{' '}
                      {order.dormRoom ? `Rm ${order.dormRoom}` : ''}
                    </Text>
                  </View>
                  <PriceText
                    amount={order.totalAmount ?? order.total}
                    style={styles.orderTotal}
                  />
                </View>

                <Text style={styles.orderItems}>
                  {itemList.map((i: any) => `${i.quantity}x ${i.name}`).join(', ')}
                </Text>

                <Text style={styles.tapHint}>Tap order to change status</Text>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              All caught up! No pending orders right now.
            </Text>
          </View>
        )}

        {/* ─── Quick Menu Stock Toggles ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Menu Stock</Text>
          <TouchableOpacity onPress={() => navigation?.navigate('SellerProducts')}>
            <Text style={styles.sectionAction}>Manage All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.stockCard}>
          {sellerProducts.slice(0, 5).map((prod, idx) => (
            <React.Fragment key={prod.id}>
              {idx > 0 && <View style={styles.divider} />}
              <View style={styles.stockRow}>
                {prod.imageUrl ? (
                  <Image source={{ uri: prod.imageUrl }} style={styles.stockThumb} />
                ) : (
                  <View style={[styles.stockThumb, styles.stockThumbFallback]}>
                    <Text style={styles.stockThumbLetter}>
                      {prod.name?.[0]?.toUpperCase() || 'M'}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1, paddingHorizontal: 10 }}>
                  <Text style={styles.stockName} numberOfLines={1}>
                    {prod.name}
                  </Text>
                  <View style={styles.stockMetaRow}>
                    <PriceText amount={prod.price} style={styles.stockPrice} />
                    <Text style={styles.stockDot}>•</Text>
                    <Text
                      style={{
                        fontSize: 12,
                        color: prod.inStock
                          ? UOG_THEME.openText
                          : UOG_THEME.closedText,
                        fontWeight: '700',
                      }}
                    >
                      {prod.inStock ? 'In Stock' : 'Out'}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={prod.inStock}
                  onValueChange={() => handleToggleStock(prod.id)}
                  trackColor={{ false: '#FECACA', true: '#86EFAC' }}
                  thumbColor={prod.inStock ? UOG_THEME.green : '#DC2626'}
                />
              </View>
            </React.Fragment>
          ))}
        </View>
      </ScrollView>

      {/* ─── Clickable Order Status Modal ─── */}
      <SellerOrderStatusModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onSelectStatus={handleOrderStatus}
      />

      {/* ─── Renew via Chapa Modal ─── */}
      <Modal
        visible={renewModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRenewModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Renew Store Subscription</Text>
            <Text style={styles.modalBody}>
              Choose a Chapa / Telebirr plan for {activeSeller.businessName}:
            </Text>

            <View style={styles.planSelectorRow}>
              <TouchableOpacity
                style={[
                  styles.planOption,
                  selectedPlan === 'Monthly' && styles.planOptionActive,
                ]}
                onPress={() => setSelectedPlan('Monthly')}
              >
                <Text style={styles.planOptionLabel}>Monthly (30d)</Text>
                <PriceText amount={500} style={styles.planOptionPrice} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.planOption,
                  selectedPlan === 'Quarterly' && styles.planOptionActive,
                ]}
                onPress={() => setSelectedPlan('Quarterly')}
              >
                <Text style={styles.planOptionLabel}>Quarterly (90d)</Text>
                <PriceText amount={1275} style={styles.planOptionPrice} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setRenewModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={() => {
                  const days = selectedPlan === 'Quarterly' ? 90 : 30;
                  renewSellerSubscription(activeSeller.id, days, selectedPlan);
                  setRenewModalVisible(false);
                  showNotice(`Extended subscription by ${days} days!`);
                }}
              >
                <Text style={styles.modalConfirmText}>
                  Pay & Extend {selectedPlan === 'Quarterly' ? '90d' : '30d'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  content: { padding: 16, gap: 14, paddingBottom: 28 },
  toastBanner: {
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  toastText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },

  heroHeader: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  storeLogo: { width: 58, height: 58, borderRadius: 16 },
  storeLogoFallback: {
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storeLogoText: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  heroTitleCol: { flex: 1 },
  nameBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  loungeName: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark, flexShrink: 1 },
  verifiedTag: {
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  verifiedTagText: { fontSize: 10, fontWeight: '800', color: UOG_THEME.green },
  loungeMeta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  heroMetaPills: { flexDirection: 'row', gap: 8, marginTop: 6 },
  miniPill: {
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  miniPillText: { fontSize: 11, fontWeight: '700', color: UOG_THEME.textDark },
  liveControlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: UOG_THEME.background,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  liveLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  liveDot: { width: 9, height: 9, borderRadius: 5 },
  liveTitle: { fontSize: 12, fontWeight: '700', color: UOG_THEME.textDark },

  subCard: {
    backgroundColor: UOG_THEME.green,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  subTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subOverline: { fontSize: 10, fontWeight: '800', color: UOG_THEME.gold, letterSpacing: 0.6 },
  subTitle: { fontSize: 13, fontWeight: '700', color: '#FFFFFF', marginTop: 4 },
  renewBtn: {
    backgroundColor: UOG_THEME.gold,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  renewBtnText: { fontSize: 12, fontWeight: '800', color: '#1F2937' },
  subProgressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  subProgressFill: { height: '100%', borderRadius: 999 },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.3%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  kpiValue: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  kpiCurrency: { fontSize: 10, fontWeight: '700', color: UOG_THEME.textMuted },
  kpiFraction: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textMuted },
  kpiLabel: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 4, fontWeight: '600' },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: UOG_THEME.textDark },
  sectionAction: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },

  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderLeftWidth: 4,
    gap: 7,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  orderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  orderBadgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 4 },
  orderCode: { fontSize: 11, fontWeight: '800', color: UOG_THEME.textMuted },
  payPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  payPillText: { fontSize: 10, fontWeight: '800' },
  orderCustomer: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  orderTotal: { fontSize: 15, fontWeight: '800', color: UOG_THEME.green },
  orderItems: { fontSize: 13, color: UOG_THEME.textMuted, lineHeight: 18 },
  tapHint: { fontSize: 11, fontWeight: '700', color: UOG_THEME.green, marginTop: 2 },

  stockCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  stockThumb: { width: 42, height: 42, borderRadius: 10 },
  stockThumbFallback: {
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stockThumbLetter: { fontSize: 16, fontWeight: '800', color: UOG_THEME.green },
  stockName: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  stockMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  stockPrice: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },
  stockDot: { fontSize: 12, color: UOG_THEME.textMuted },
  divider: { height: 1, backgroundColor: '#F3F4F6' },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted, fontWeight: '600' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  modalBody: {
    fontSize: 13,
    color: UOG_THEME.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  planSelectorRow: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 14 },
  planOption: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: UOG_THEME.border,
    borderRadius: 14,
    padding: 12,
    backgroundColor: UOG_THEME.background,
  },
  planOptionActive: {
    borderColor: UOG_THEME.green,
    backgroundColor: UOG_THEME.greenLight,
  },
  planOptionLabel: { fontSize: 12, fontWeight: '700', color: UOG_THEME.textDark },
  planOptionPrice: { fontSize: 17, fontWeight: '800', color: UOG_THEME.green, marginTop: 4 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18, width: '100%' },
  modalCancel: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 14, fontWeight: '600', color: UOG_THEME.textMuted },
  modalConfirm: {
    flex: 1.4,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.green,
    alignItems: 'center',
  },
  modalConfirmText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default SellerDashboardScreen;
