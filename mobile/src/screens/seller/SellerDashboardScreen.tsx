import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Modal,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import { UOG_THEME } from '../../data/campusData';
import type { Order } from '../../types/types';

const SellerDashboardScreen = ({ navigation }: any) => {
  const {
    activeSeller,
    toggleSellerOpen,
    renewSellerSubscription,
    products,
    toggleProductStock,
    campusOrders,
    updateCampusOrderStatus,
  } = useApp();

  const [renewModalVisible, setRenewModalVisible] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'Monthly' | 'Quarterly'>('Monthly');
  const [notice, setNotice] = useState<string | null>(null);

  const sellerProducts = useMemo(
    () => (activeSeller ? products.filter((p) => p.sellerId === activeSeller.id) : []),
    [products, activeSeller?.id]
  );

  const inStockCount = useMemo(
    () => sellerProducts.filter((p) => p.inStock).length,
    [sellerProducts]
  );

  const sellerOrders = useMemo(
    () => (activeSeller ? campusOrders.filter((o) => o.sellerId === activeSeller.id) : []),
    [campusOrders, activeSeller?.id]
  );

  const incomingOrders = useMemo(
    () =>
      sellerOrders.filter((o) => {
        const s = String(o.status).toLowerCase();
        return s === 'pending' || s === 'approved' || s === 'preparing';
      }),
    [sellerOrders]
  );

  const pendingCount = useMemo(
    () =>
      sellerOrders.filter((o) => String(o.status).toLowerCase() === 'pending')
        .length,
    [sellerOrders]
  );

  const completedCount = useMemo(
    () =>
      sellerOrders.filter((o) => {
        const s = String(o.status).toLowerCase();
        return (
          s === 'ready_for_pickup' ||
          s === 'picked_up' ||
          s === 'on_the_way' ||
          s === 'delivered'
        );
      }).length,
    [sellerOrders]
  );

  const todaysSales = useMemo(
    () =>
      sellerOrders
        .filter((o) => {
          const s = String(o.status).toLowerCase();
          return s !== 'rejected' && s !== 'cancelled';
        })
        .reduce((sum, o) => sum + Number(o.totalAmount ?? o.total ?? 0), 0),
    [sellerOrders]
  );

  const subInfo = useMemo(() => {
    const expiryDate = new Date(activeSeller?.subscriptionExpiry || 0);
    const diff = expiryDate.getTime() - Date.now();
    const daysLeft = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    const totalCycle = activeSeller?.subscriptionPlan === 'Quarterly' ? 90 : 30;
    const progressPct = Math.min(100, Math.round((daysLeft / totalCycle) * 100));
    const formattedExpiry = Number.isFinite(expiryDate.getTime()) && expiryDate.getTime() > 0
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
    status: Order['status'],
    label: string
  ) => {
    try {
      await updateCampusOrderStatus(order.id, status);
      showNotice(`Order #${order.id.slice(-6).toUpperCase()} marked ${label}.`);
    } catch (e: any) {
      showNotice(e?.message || 'Could not update order status.');
    }
  };

  if (!activeSeller) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.heroHeader, { margin: 16, alignItems: 'center', gap: 8 }]}>
          <Ionicons name="storefront-outline" size={38} color={UOG_THEME.green} />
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
      >
        {/* ─── Toast Notification Banner ─── */}
        {notice ? (
          <View style={styles.toastBanner}>
            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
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
                <Ionicons name="storefront" size={24} color="#FFFFFF" />
              </View>
            )}

            <View style={styles.heroTitleCol}>
              <View style={styles.nameBadgeRow}>
                <Text style={styles.loungeName} numberOfLines={1}>
                  {activeSeller.businessName}
                </Text>
                {activeSeller.isApproved ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={17}
                    color={UOG_THEME.green}
                  />
                ) : null}
              </View>
              <Text style={styles.loungeMeta} numberOfLines={1}>
                {activeSeller.category} • {activeSeller.campus} Campus
              </Text>
              <View style={styles.heroMetaPills}>
                <View style={styles.miniPill}>
                  <Ionicons name="star" size={12} color={UOG_THEME.amber} />
                  <Text style={styles.miniPillText}>
                    {(activeSeller.rating ?? 4.8).toFixed(1)}
                  </Text>
                </View>
                <View style={styles.miniPill}>
                  <Ionicons name="time-outline" size={12} color={UOG_THEME.green} />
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
              <Ionicons name="card-outline" size={14} color="#1F2937" />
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

        {/* ─── 2x2 Bento KPI Cards ─── */}
        <View style={styles.kpiGrid}>
          <TouchableOpacity
            style={styles.kpiCard}
            activeOpacity={0.85}
            onPress={() => navigation?.navigate('SellerEarnings')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: UOG_THEME.greenLight }]}>
              <Ionicons name="wallet-outline" size={20} color={UOG_THEME.green} />
            </View>
            <PriceText
              amount={todaysSales}
              style={styles.kpiValue}
              currencyStyle={styles.kpiCurrency}
              numberOfLines={1}
            />
            <Text style={styles.kpiLabel}>Today's Earnings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.kpiCard}
            activeOpacity={0.85}
            onPress={() => navigation?.navigate('SellerOrders')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: UOG_THEME.goldLight }]}>
              <Ionicons name="hourglass-outline" size={20} color="#B45309" />
            </View>
            <Text style={styles.kpiValue}>{pendingCount}</Text>
            <Text style={styles.kpiLabel}>Pending Orders</Text>
          </TouchableOpacity>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIcon, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="checkmark-done-outline" size={20} color="#1D4ED8" />
            </View>
            <Text style={styles.kpiValue}>{completedCount}</Text>
            <Text style={styles.kpiLabel}>Ready / Delivered</Text>
          </View>

          <TouchableOpacity
            style={styles.kpiCard}
            activeOpacity={0.85}
            onPress={() => navigation?.navigate('SellerProducts')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="cube-outline" size={20} color="#7E22CE" />
            </View>
            <Text style={styles.kpiValue}>
              {inStockCount}
              <Text style={styles.kpiFraction}>/{sellerProducts.length}</Text>
            </Text>
            <Text style={styles.kpiLabel}>Menu In Stock</Text>
          </TouchableOpacity>
        </View>

        {/* ─── Quick Merchant Actions ─── */}
        <View style={styles.quickRow}>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => navigation?.navigate('SellerAddEditProduct')}
            activeOpacity={0.85}
          >
            <Ionicons name="add-circle" size={18} color={UOG_THEME.green} />
            <Text style={styles.quickText}>Add Product</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => navigation?.navigate('SellerEarnings')}
            activeOpacity={0.85}
          >
            <Ionicons name="wallet" size={18} color="#15803D" />
            <Text style={styles.quickText}>Earnings</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => navigation?.navigate('SellerOrders')}
            activeOpacity={0.85}
          >
            <Ionicons name="bag-handle" size={18} color="#1D4ED8" />
            <Text style={styles.quickText}>Orders</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => navigation?.navigate('SellerProducts')}
            activeOpacity={0.85}
          >
            <Ionicons name="pricetags" size={18} color="#B45309" />
            <Text style={styles.quickText}>Stock Edit</Text>
          </TouchableOpacity>
        </View>

        {/* ─── Live Incoming Orders ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Live Incoming Orders</Text>
          <TouchableOpacity onPress={() => navigation?.navigate('SellerOrders')}>
            <Text style={styles.sectionAction}>See All ({sellerOrders.length}) ›</Text>
          </TouchableOpacity>
        </View>

        {incomingOrders.length > 0 ? (
          incomingOrders.map((order) => {
            const st = String(order.status).toLowerCase();
            const itemList = Array.isArray(order.items) ? order.items : [];
            const isPaid = String(order.paymentStatus).toLowerCase() === 'paid';
            return (
              <View key={order.id} style={styles.orderCard}>
                <View style={styles.orderTop}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.orderBadgeRow}>
                      <Text style={styles.orderCode}>
                        #{order.id.slice(-6).toUpperCase()}
                      </Text>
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

                <View style={styles.orderActions}>
                  {st === 'pending' && (
                    <React.Fragment>
                      <TouchableOpacity
                        style={styles.rejectBtn}
                        onPress={() => handleOrderStatus(order, 'rejected', 'Rejected')}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.rejectBtnText}>Decline</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.acceptBtn}
                        onPress={() => handleOrderStatus(order, 'preparing', 'Preparing')}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.actionBtnText}>Accept & Prepare</Text>
                      </TouchableOpacity>
                    </React.Fragment>
                  )}
                  {(st === 'preparing' || st === 'approved') && (
                    <TouchableOpacity
                      style={styles.readyBtn}
                      onPress={() =>
                        handleOrderStatus(
                          order,
                          'ready_for_pickup',
                          'Ready for Pickup'
                        )
                      }
                      activeOpacity={0.85}
                    >
                      <Ionicons name="checkmark-circle" size={16} color="#1F2937" />
                      <Text style={styles.readyBtnText}>Ready for Pickup</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="checkmark-done-circle-outline" size={28} color={UOG_THEME.green} />
            <Text style={styles.emptyText}>All caught up! No pending orders right now.</Text>
          </View>
        )}

        {/* ─── Quick Menu Stock Toggles ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Menu Stock</Text>
          <TouchableOpacity onPress={() => navigation?.navigate('SellerProducts')}>
            <Text style={styles.sectionAction}>Manage All ›</Text>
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
                    <Ionicons name="fast-food-outline" size={18} color={UOG_THEME.textMuted} />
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
                  onValueChange={() => toggleProductStock(prod.id)}
                  trackColor={{ false: '#FECACA', true: '#86EFAC' }}
                  thumbColor={prod.inStock ? UOG_THEME.green : '#DC2626'}
                />
              </View>
            </React.Fragment>
          ))}
        </View>
      </ScrollView>

      {/* ─── Renew via Chapa Modal ─── */}
      <Modal
        visible={renewModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRenewModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <Ionicons name="card" size={28} color={UOG_THEME.green} />
            </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  toastText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#FFFFFF' },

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
  heroTitleCol: { flex: 1 },
  nameBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  loungeName: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark, flexShrink: 1 },
  loungeMeta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  heroMetaPills: { flexDirection: 'row', gap: 8, marginTop: 6 },
  miniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 8,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: UOG_THEME.gold,
    paddingHorizontal: 12,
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
    borderRadius: 18,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  kpiIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  kpiValue: { fontSize: 19, fontWeight: '800', color: UOG_THEME.textDark },
  kpiCurrency: { fontSize: 10, fontWeight: '700', color: UOG_THEME.textMuted },
  kpiFraction: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textMuted },
  kpiLabel: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 3, fontWeight: '600' },

  quickRow: { flexDirection: 'row', gap: 10 },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  quickText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.textDark },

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
    gap: 8,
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
  orderBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  orderCode: { fontSize: 11, fontWeight: '800', color: UOG_THEME.textMuted },
  payPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  payPillText: { fontSize: 10, fontWeight: '800' },
  orderCustomer: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  orderTotal: { fontSize: 15, fontWeight: '800', color: UOG_THEME.green },
  orderItems: { fontSize: 13, color: UOG_THEME.textMuted, lineHeight: 18 },
  orderActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  rejectBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  rejectBtnText: { fontSize: 13, fontWeight: '700', color: '#B91C1C' },
  acceptBtn: {
    flex: 1,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  readyBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UOG_THEME.gold,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  readyBtnText: { fontSize: 13, fontWeight: '800', color: '#1F2937' },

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
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
    gap: 6,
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
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark, marginTop: 10 },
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
