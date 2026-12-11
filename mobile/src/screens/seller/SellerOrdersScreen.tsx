import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import { formatPrice } from '../../utils/format';
import { UOG_THEME } from '../../data/campusData';
import type { Order } from '../../types/types';

type FilterTab = 'All' | 'Pending' | 'Preparing' | 'Ready' | 'Completed';

const FILTER_TABS: FilterTab[] = ['All', 'Pending', 'Preparing', 'Ready', 'Completed'];

const STATUS_BADGES: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: 'Pending', bg: '#FEF3C7', fg: '#B45309' },
  approved: { label: 'Approved', bg: '#DCFCE7', fg: '#15803D' },
  preparing: { label: 'Preparing', bg: '#DBEAFE', fg: '#1D4ED8' },
  ready_for_pickup: { label: 'Ready for Pickup', bg: '#E0E7FF', fg: '#4338CA' },
  picked_up: { label: 'Picked Up', bg: '#F3E8FF', fg: '#7E22CE' },
  on_the_way: { label: 'On the Way', bg: '#FFEDD5', fg: '#C2410C' },
  delivered: { label: 'Delivered', bg: '#DCFCE7', fg: '#15803D' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', fg: '#B91C1C' },
  cancelled: { label: 'Cancelled', bg: '#F3F4F6', fg: '#4B5563' },
};

const SellerOrdersScreen = () => {
  const { activeSeller, campusOrders, updateCampusOrderStatus } = useApp();
  const [filter, setFilter] = useState<FilterTab>('All');

  const sellerOrders = useMemo(
    () => campusOrders.filter((o) => o.sellerId === activeSeller.id),
    [campusOrders, activeSeller.id]
  );

  const filteredOrders = useMemo(() => {
    return sellerOrders.filter((o) => {
      const s = String(o.status).toLowerCase();
      if (filter === 'Pending') return s === 'pending';
      if (filter === 'Preparing') return s === 'preparing' || s === 'approved';
      if (filter === 'Ready') return s === 'ready_for_pickup';
      if (filter === 'Completed') {
        return s === 'delivered' || s === 'picked_up' || s === 'on_the_way';
      }
      return true;
    });
  }, [sellerOrders, filter]);

  const renderOrder = ({ item }: { item: Order }) => {
    const statusKey = String(item.status).toLowerCase();
    const badge = STATUS_BADGES[statusKey] || {
      label: item.status,
      bg: '#F3F4F6',
      fg: '#374151',
    };
    const itemsList = Array.isArray(item.items) ? item.items : [];

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.orderId}>#{item.id.toUpperCase()}</Text>
            <Text style={styles.customerName}>
              {item.user?.name || 'Student'} • {item.user?.phone || ''}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.fg }]}>{badge.label}</Text>
          </View>
        </View>

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={15} color={UOG_THEME.green} />
          <Text style={styles.locationText}>
            {item.deliveryAddr ||
              `${item.campus || 'UoG'} Campus • ${item.dormBlock || ''} ${item.dormRoom || ''}`}
          </Text>
        </View>

        <View style={styles.itemsBox}>
          {itemsList.map((it: any, idx: number) => (
            <View key={idx} style={styles.itemRow}>
              <Text style={styles.itemName}>
                {it.quantity}x {it.name}
              </Text>
              <Text style={styles.itemPrice}>
                {formatPrice(Number(it.price || 0) * Number(it.quantity || 1))}
              </Text>
            </View>
          ))}
        </View>

        {item.notes ? (
          <Text style={styles.notesText}>Note: "{item.notes}"</Text>
        ) : null}

        <View style={styles.footerRow}>
          <View>
            <Text style={styles.totalLabel}>
              Total ({String(item.paymentMethod || 'cash').toUpperCase()})
            </Text>
            <Text style={styles.totalValue}>
              {formatPrice(item.totalAmount ?? item.total)}
            </Text>
          </View>

          <View style={styles.actionsRow}>
            {statusKey === 'pending' && (
              <React.Fragment>
                <TouchableOpacity
                  style={styles.rejectBtn}
                  onPress={() => updateCampusOrderStatus(item.id, 'rejected')}
                >
                  <Text style={styles.rejectText}>Reject</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.acceptBtn}
                  onPress={() => updateCampusOrderStatus(item.id, 'preparing')}
                >
                  <Text style={styles.acceptText}>Accept</Text>
                </TouchableOpacity>
              </React.Fragment>
            )}
            {(statusKey === 'preparing' || statusKey === 'approved') && (
              <TouchableOpacity
                style={styles.readyBtn}
                onPress={() =>
                  updateCampusOrderStatus(item.id, 'ready_for_pickup')
                }
              >
                <Text style={styles.readyText}>Ready for Pickup</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>Incoming Orders</Text>
        <Text style={styles.headerSub}>{activeSeller.businessName}</Text>
      </View>

      <View style={styles.tabsRow}>
        {FILTER_TABS.map((tab) => {
          const active = filter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabChip, active && styles.tabChipActive]}
              onPress={() => setFilter(tab)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="receipt-outline" size={38} color={UOG_THEME.textMuted} />
            <Text style={styles.emptyText}>No orders in "{filter}"</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  topHeader: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 13, color: UOG_THEME.textMuted, marginTop: 2 },
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tabChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  tabChipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  tabText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textDark },
  tabTextActive: { color: '#FFFFFF' },
  listContent: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  orderId: { fontSize: 12, fontWeight: '800', color: UOG_THEME.textMuted },
  customerName: { fontSize: 15, fontWeight: '700', color: UOG_THEME.textDark, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationText: { flex: 1, fontSize: 13, color: UOG_THEME.textDark },
  itemsBox: {
    backgroundColor: UOG_THEME.background,
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between' },
  itemName: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textDark },
  itemPrice: { fontSize: 13, fontWeight: '700', color: UOG_THEME.textDark },
  notesText: { fontSize: 12, fontStyle: 'italic', color: UOG_THEME.textMuted },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  totalLabel: { fontSize: 11, color: UOG_THEME.textMuted, fontWeight: '600' },
  totalValue: { fontSize: 16, fontWeight: '800', color: UOG_THEME.green },
  actionsRow: { flexDirection: 'row', gap: 8 },
  rejectBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
  },
  rejectText: { fontSize: 13, fontWeight: '700', color: '#B91C1C' },
  acceptBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: UOG_THEME.green,
  },
  acceptText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  readyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: UOG_THEME.gold,
  },
  readyText: { fontSize: 13, fontWeight: '800', color: '#1F2937' },
  emptyBox: { paddingVertical: 48, alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 14, color: UOG_THEME.textMuted },
});

export default SellerOrdersScreen;
