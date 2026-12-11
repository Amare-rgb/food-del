import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import { formatPrice } from '../../utils/format';
import { UOG_THEME } from '../../data/campusData';

const SellerDashboardScreen = () => {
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

  const sellerProducts = useMemo(
    () => products.filter((p) => p.sellerId === activeSeller.id),
    [products, activeSeller.id]
  );

  const sellerOrders = useMemo(
    () => campusOrders.filter((o) => o.sellerId === activeSeller.id),
    [campusOrders, activeSeller.id]
  );

  const incomingOrders = useMemo(
    () =>
      sellerOrders.filter((o) => {
        const s = String(o.status).toLowerCase();
        return s === 'pending' || s === 'approved' || s === 'preparing';
      }),
    [sellerOrders]
  );

  const pendingCount = sellerOrders.filter(
    (o) => String(o.status).toLowerCase() === 'pending'
  ).length;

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

  const subDaysLeft = useMemo(() => {
    const diff =
      new Date(activeSeller.subscriptionExpiry).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [activeSeller.subscriptionExpiry]);

  const subActive = subDaysLeft > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Header with Lounge Name + Open/Closed Master Toggle ─── */}
        <View style={styles.headerCard}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.loungeName}>{activeSeller.businessName}</Text>
            <Text style={styles.loungeMeta}>
              {activeSeller.category} • {activeSeller.campus} Campus
            </Text>
          </View>
          <View style={styles.toggleWrap}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: activeSeller.isOpen
                    ? UOG_THEME.openBg
                    : UOG_THEME.closedBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  {
                    color: activeSeller.isOpen
                      ? UOG_THEME.openText
                      : UOG_THEME.closedText,
                  },
                ]}
              >
                {activeSeller.isOpen ? '• Open' : '• Closed'}
              </Text>
            </View>
            <Switch
              value={activeSeller.isOpen}
              onValueChange={(v) => toggleSellerOpen(activeSeller.id, v)}
              trackColor={{ false: '#D1D5DB', true: '#86EFAC' }}
              thumbColor={activeSeller.isOpen ? UOG_THEME.green : '#9CA3AF'}
            />
          </View>
        </View>

        {/* ─── Subscription Status Card ─── */}
        <View style={styles.subCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subOverline}>SUBSCRIPTION STATUS</Text>
            <Text style={styles.subTitle}>
              {subActive
                ? `Monthly Plan: Active • ${subDaysLeft} Days Left`
                : 'Monthly Plan: Expired — Renew to stay visible'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.renewBtn}
            onPress={() => setRenewModalVisible(true)}
            activeOpacity={0.85}
          >
            <Text style={styles.renewBtnText}>Renew via Chapa</Text>
          </TouchableOpacity>
        </View>

        {/* ─── Summary KPI Cards ─── */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIcon, { backgroundColor: UOG_THEME.greenLight }]}>
              <Ionicons name="cash-outline" size={20} color={UOG_THEME.green} />
            </View>
            <Text style={styles.kpiValue}>{formatPrice(todaysSales)}</Text>
            <Text style={styles.kpiLabel}>Today's Sales (ETB)</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIcon, { backgroundColor: UOG_THEME.goldLight }]}>
              <Ionicons name="time-outline" size={20} color="#B45309" />
            </View>
            <Text style={styles.kpiValue}>{pendingCount}</Text>
            <Text style={styles.kpiLabel}>Pending Orders</Text>
          </View>
        </View>

        {/* ─── Live Incoming Orders ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Live Incoming Orders</Text>
          <Text style={styles.sectionCount}>{incomingOrders.length} active</Text>
        </View>

        {incomingOrders.length > 0 ? (
          incomingOrders.map((order) => {
            const st = String(order.status).toLowerCase();
            const itemList = Array.isArray(order.items) ? order.items : [];
            return (
              <View key={order.id} style={styles.orderCard}>
                <View style={styles.orderTop}>
                  <Text style={styles.orderCustomer}>
                    {order.user?.name || 'Student'} • {order.dormBlock || 'Campus'}{' '}
                    {order.dormRoom ? `Rm ${order.dormRoom}` : ''}
                  </Text>
                  <Text style={styles.orderTotal}>
                    {formatPrice(order.totalAmount ?? order.total)}
                  </Text>
                </View>

                <Text style={styles.orderItems}>
                  {itemList.map((i: any) => `${i.quantity}x ${i.name}`).join(', ')}
                </Text>

                <View style={styles.orderActions}>
                  {st === 'pending' && (
                    <TouchableOpacity
                      style={styles.acceptBtn}
                      onPress={() => updateCampusOrderStatus(order.id, 'preparing')}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.actionBtnText}>Accept</Text>
                    </TouchableOpacity>
                  )}
                  {(st === 'preparing' || st === 'approved') && (
                    <TouchableOpacity
                      style={styles.readyBtn}
                      onPress={() =>
                        updateCampusOrderStatus(order.id, 'ready_for_pickup')
                      }
                      activeOpacity={0.85}
                    >
                      <Text style={styles.readyBtnText}>Ready for Pickup</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No active incoming orders right now.</Text>
          </View>
        )}

        {/* ─── Quick Menu Stock Toggles ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Menu Stock Toggles</Text>
          <Text style={styles.sectionCount}>{sellerProducts.length} items</Text>
        </View>

        <View style={styles.stockCard}>
          {sellerProducts.map((prod, idx) => (
            <React.Fragment key={prod.id}>
              {idx > 0 && <View style={styles.divider} />}
              <View style={styles.stockRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.stockName}>{prod.name}</Text>
                  <Text style={styles.stockMeta}>
                    {formatPrice(prod.price)} •{' '}
                    <Text
                      style={{
                        color: prod.inStock
                          ? UOG_THEME.openText
                          : UOG_THEME.closedText,
                        fontWeight: '700',
                      }}
                    >
                      {prod.inStock ? 'In Stock' : 'Out of Stock'}
                    </Text>
                  </Text>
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
            <Ionicons name="card" size={32} color={UOG_THEME.green} />
            <Text style={styles.modalTitle}>Renew Monthly Plan</Text>
            <Text style={styles.modalBody}>
              Extend {activeSeller.businessName}'s subscription by 30 days via Chapa / Telebirr (ETB 500.00).
            </Text>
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
                  renewSellerSubscription(activeSeller.id, 30);
                  setRenewModalVisible(false);
                }}
              >
                <Text style={styles.modalConfirmText}>Pay & Extend 30d</Text>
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
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  loungeName: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  loungeMeta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  toggleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusText: { fontSize: 12, fontWeight: '700' },

  subCard: {
    backgroundColor: UOG_THEME.green,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  subOverline: { fontSize: 10, fontWeight: '800', color: UOG_THEME.gold },
  subTitle: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginTop: 4 },
  renewBtn: {
    backgroundColor: UOG_THEME.gold,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  renewBtnText: { fontSize: 12, fontWeight: '800', color: '#1F2937' },

  kpiRow: { flexDirection: 'row', gap: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  kpiIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  kpiValue: { fontSize: 19, fontWeight: '800', color: UOG_THEME.textDark },
  kpiLabel: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: UOG_THEME.textDark },
  sectionCount: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textMuted },

  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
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
    alignItems: 'center',
  },
  orderCustomer: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark, flex: 1 },
  orderTotal: { fontSize: 14, fontWeight: '800', color: UOG_THEME.green },
  orderItems: { fontSize: 13, color: UOG_THEME.textMuted },
  orderActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  acceptBtn: {
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  actionBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  readyBtn: {
    backgroundColor: UOG_THEME.gold,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  readyBtnText: { fontSize: 13, fontWeight: '800', color: '#1F2937' },

  stockCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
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
    paddingVertical: 11,
  },
  stockName: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  stockMeta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: '#F3F4F6' },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark, marginTop: 10 },
  modalBody: {
    fontSize: 13,
    color: UOG_THEME.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },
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
