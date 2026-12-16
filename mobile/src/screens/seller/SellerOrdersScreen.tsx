import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Linking,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import SellerOrderStatusModal, {
  SELLER_STATUS_META,
} from '../../components/SellerOrderStatusModal';
import { UOG_THEME } from '../../data/campusData';
import type { Order, OrderStatus } from '../../types/types';

const SellerOrdersScreen = () => {
  const { activeSeller, campusOrders, updateCampusOrderStatus, refreshOrders } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshOrders();
    }, [refreshOrders])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshOrders();
    setRefreshing(false);
  };

  const sellerOrders = useMemo(
    () => (activeSeller ? campusOrders.filter((o) => o.sellerId === activeSeller.id) : []),
    [campusOrders, activeSeller?.id]
  );

  const activeCount = useMemo(
    () =>
      sellerOrders.filter((o) => {
        const s = String(o.status).toLowerCase();
        return s === 'pending' || s === 'approved' || s === 'preparing';
      }).length,
    [sellerOrders]
  );

  const visibleOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sellerOrders;
    return sellerOrders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        (o.user?.name || '').toLowerCase().includes(q) ||
        (o.dormBlock || '').toLowerCase().includes(q) ||
        (o.user?.phone || '').toLowerCase().includes(q) ||
        String(o.status).toLowerCase().includes(q)
    );
  }, [sellerOrders, searchQuery]);

  const handleStatusChange = async (
    order: Order,
    nextStatus: OrderStatus,
    label: string
  ) => {
    try {
      await updateCampusOrderStatus(order.id, nextStatus);
      const msg = `Order #${order.id.slice(-6).toUpperCase()} updated to ${label}`;
      setStatusNotice(msg);
      setTimeout(() => {
        setStatusNotice((curr) => (curr === msg ? null : curr));
      }, 2800);
    } catch (e: any) {
      setStatusNotice(e?.message || 'Could not update order status.');
    }
  };

  const renderOrder = ({ item }: { item: Order }) => {
    const statusKey = String(item.status).toLowerCase();
    const badge = SELLER_STATUS_META[statusKey] || {
      label: item.status,
      bg: '#F3F4F6',
      fg: '#374151',
      stripe: '#9CA3AF',
    };
    const itemsList = Array.isArray(item.items) ? item.items : [];
    const isPaid = String(item.paymentStatus).toLowerCase() === 'paid';
    const timeStr = item.createdAt
      ? new Date(item.createdAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

    return (
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: badge.stripe }]}
        onPress={() => setSelectedOrder(item)}
        activeOpacity={0.86}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.orderIdRow}>
              <Text style={styles.orderId}>#{item.id.slice(-6).toUpperCase()}</Text>
              {timeStr ? <Text style={styles.timeText}>• {timeStr}</Text> : null}
            </View>
            <Text style={styles.customerName}>
              {item.user?.name || 'Student'}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.fg }]}>{badge.label}</Text>
          </View>
        </View>

        <View style={styles.locationRow}>
          <View style={styles.locationChip}>
            <Text style={styles.locationText} numberOfLines={1}>
              {item.deliveryAddr ||
                `${item.campus || 'UoG'} Campus • ${item.dormBlock || ''} ${item.dormRoom || ''}`}
            </Text>
          </View>
          {item.user?.phone ? (
            <TouchableOpacity
              style={styles.callBtn}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                Linking.openURL(`tel:${item.user?.phone}`);
              }}
              accessibilityLabel={`Call ${item.user?.name || 'customer'}`}
            >
              <Text style={styles.callBtnText}>Call</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.itemsBox}>
          {itemsList.map((it: any, idx: number) => (
            <View key={idx} style={styles.itemRow}>
              <Text style={styles.itemName}>
                {it.quantity}x {it.name}
              </Text>
              <PriceText
                amount={Number(it.price || 0) * Number(it.quantity || 1)}
                style={styles.itemPrice}
              />
            </View>
          ))}
        </View>

        {item.notes ? (
          <View style={styles.notesBox}>
            <Text style={styles.notesText}>Note: {item.notes}</Text>
          </View>
        ) : null}

        <View style={styles.footerRow}>
          <View>
            <View style={styles.payMetaRow}>
              <Text style={styles.totalLabel}>
                {String(item.paymentMethod || 'cash').toUpperCase()}
              </Text>
              <View
                style={[
                  styles.paidDot,
                  { backgroundColor: isPaid ? '#16A34A' : '#F59E0B' },
                ]}
              />
              <Text style={styles.totalLabel}>{isPaid ? 'Paid' : 'COD'}</Text>
            </View>
            <PriceText
              amount={item.totalAmount ?? item.total}
              style={styles.totalValue}
              currencyStyle={styles.totalCurrency}
            />
          </View>

          <View style={styles.statusTapHint}>
            <Text style={styles.statusTapHintText}>Tap to change status</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topHeader}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.headerTitle}>Incoming Orders</Text>
            <Text style={styles.headerSub}>
              {activeSeller?.businessName || 'Campus Store'} • Tap any order to update status
            </Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{activeCount} active</Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search order #ID, student, dorm, status..."
            placeholderTextColor={UOG_THEME.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {statusNotice ? (
        <View style={styles.noticeBanner}>
          <Text style={styles.noticeText}>{statusNotice}</Text>
        </View>
      ) : null}

      <FlatList
        data={visibleOrders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[UOG_THEME.green]}
            tintColor={UOG_THEME.green}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No Incoming Orders</Text>
            <Text style={styles.emptyText}>
              New customer orders for {activeSeller?.businessName || 'your store'} will appear here.
            </Text>
          </View>
        }
      />

      <SellerOrderStatusModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onSelectStatus={handleStatusChange}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  topHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  countPill: {
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  countPillText: { fontSize: 12, fontWeight: '800', color: UOG_THEME.green },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: UOG_THEME.textDark },
  clearText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },

  noticeBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  noticeText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  listContent: { padding: 16, paddingBottom: 24, gap: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderLeftWidth: 4,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  orderIdRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  orderId: { fontSize: 12, fontWeight: '800', color: UOG_THEME.textMuted },
  timeText: { fontSize: 11, color: UOG_THEME.textMuted, fontWeight: '600' },
  customerName: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '700' },

  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  locationChip: {
    flex: 1,
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  locationText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textDark },
  callBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callBtnText: { fontSize: 12, fontWeight: '800', color: UOG_THEME.green },

  itemsBox: {
    backgroundColor: UOG_THEME.background,
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemName: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textDark },
  itemPrice: { fontSize: 13, fontWeight: '700', color: UOG_THEME.textDark },
  notesBox: {
    backgroundColor: UOG_THEME.goldLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  notesText: { fontSize: 12, color: '#92400E', fontWeight: '600' },

  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  payMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  paidDot: { width: 6, height: 6, borderRadius: 3 },
  totalLabel: { fontSize: 11, color: UOG_THEME.textMuted, fontWeight: '700' },
  totalValue: { fontSize: 17, fontWeight: '800', color: UOG_THEME.green, marginTop: 2 },
  totalCurrency: { fontSize: 10, fontWeight: '700', color: UOG_THEME.textMuted },
  statusTapHint: {
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  statusTapHintText: { fontSize: 12, fontWeight: '800', color: UOG_THEME.green },

  emptyBox: { paddingVertical: 48, alignItems: 'center', gap: 6 },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted, textAlign: 'center' },
});

export default SellerOrdersScreen;
