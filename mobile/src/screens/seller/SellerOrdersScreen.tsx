import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import { UOG_THEME } from '../../data/campusData';
import type { Order } from '../../types/types';

type FilterTab = 'All' | 'Pending' | 'Preparing' | 'Ready' | 'History';

const FILTER_TABS: FilterTab[] = ['All', 'Pending', 'Preparing', 'Ready', 'History'];

const STATUS_BADGES: Record<string, { label: string; bg: string; fg: string; stripe: string }> = {
  pending: { label: 'Pending', bg: '#FEF3C7', fg: '#B45309', stripe: '#F59E0B' },
  approved: { label: 'Approved', bg: '#DCFCE7', fg: '#15803D', stripe: '#16A34A' },
  preparing: { label: 'Preparing', bg: '#DBEAFE', fg: '#1D4ED8', stripe: '#2563EB' },
  ready_for_pickup: { label: 'Ready for Pickup', bg: '#E0E7FF', fg: '#4338CA', stripe: '#4F46E5' },
  picked_up: { label: 'Picked Up', bg: '#F3E8FF', fg: '#7E22CE', stripe: '#9333EA' },
  on_the_way: { label: 'On the Way', bg: '#FFEDD5', fg: '#C2410C', stripe: '#EA580C' },
  delivered: { label: 'Delivered', bg: '#DCFCE7', fg: '#15803D', stripe: '#1B5E20' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', fg: '#B91C1C', stripe: '#DC2626' },
  cancelled: { label: 'Cancelled', bg: '#F3F4F6', fg: '#4B5563', stripe: '#6B7280' },
};

const matchesTab = (status: string, tab: FilterTab): boolean => {
  const s = status.toLowerCase();
  if (tab === 'Pending') return s === 'pending';
  if (tab === 'Preparing') return s === 'preparing' || s === 'approved';
  if (tab === 'Ready') return s === 'ready_for_pickup';
  if (tab === 'History') {
    return (
      s === 'delivered' ||
      s === 'picked_up' ||
      s === 'on_the_way' ||
      s === 'rejected' ||
      s === 'cancelled'
    );
  }
  return true;
};

const SellerOrdersScreen = () => {
  const { activeSeller, campusOrders, updateCampusOrderStatus } = useApp();
  const [filter, setFilter] = useState<FilterTab>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmReject, setConfirmReject] = useState<Order | null>(null);

  const sellerOrders = useMemo(
    () => (activeSeller ? campusOrders.filter((o) => o.sellerId === activeSeller.id) : []),
    [campusOrders, activeSeller?.id]
  );

  const tabCounts = useMemo(() => {
    const counts: Record<FilterTab, number> = {
      All: sellerOrders.length,
      Pending: 0,
      Preparing: 0,
      Ready: 0,
      History: 0,
    };
    sellerOrders.forEach((o) => {
      const s = String(o.status).toLowerCase();
      if (s === 'pending') counts.Pending += 1;
      else if (s === 'preparing' || s === 'approved') counts.Preparing += 1;
      else if (s === 'ready_for_pickup') counts.Ready += 1;
      else counts.History += 1;
    });
    return counts;
  }, [sellerOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sellerOrders.filter((o) => {
      if (!matchesTab(String(o.status), filter)) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        (o.user?.name || '').toLowerCase().includes(q) ||
        (o.dormBlock || '').toLowerCase().includes(q) ||
        (o.user?.phone || '').toLowerCase().includes(q)
      );
    });
  }, [sellerOrders, filter, searchQuery]);

  const renderOrder = ({ item }: { item: Order }) => {
    const statusKey = String(item.status).toLowerCase();
    const badge = STATUS_BADGES[statusKey] || {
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
      <View style={[styles.card, { borderLeftColor: badge.stripe }]}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.orderIdRow}>
              <Text style={styles.orderId}>#{item.id.toUpperCase()}</Text>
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
            <Ionicons name="location" size={14} color={UOG_THEME.green} />
            <Text style={styles.locationText} numberOfLines={1}>
              {item.deliveryAddr ||
                `${item.campus || 'UoG'} Campus • ${item.dormBlock || ''} ${item.dormRoom || ''}`}
            </Text>
          </View>
          {item.user?.phone ? (
            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => Linking.openURL(`tel:${item.user?.phone}`)}
              accessibilityLabel={`Call ${item.user?.name || 'customer'}`}
            >
              <Ionicons name="call-outline" size={16} color={UOG_THEME.green} />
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
            <Ionicons name="chatbubble-ellipses-outline" size={13} color="#B45309" />
            <Text style={styles.notesText}>{item.notes}</Text>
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

          <View style={styles.actionsRow}>
            {statusKey === 'pending' && (
              <React.Fragment>
                <TouchableOpacity
                  style={styles.rejectBtn}
                  onPress={() => setConfirmReject(item)}
                >
                  <Text style={styles.rejectText}>Reject</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.acceptBtn}
                  onPress={() => updateCampusOrderStatus(item.id, 'preparing')}
                >
                  <Text style={styles.acceptText}>Accept Order</Text>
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
                <Ionicons name="checkmark-circle" size={16} color="#1F2937" />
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
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.headerTitle}>Incoming Orders</Text>
            <Text style={styles.headerSub}>{activeSeller?.businessName || 'Campus Store'}</Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>
              {tabCounts.Pending + tabCounts.Preparing} active
            </Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={UOG_THEME.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search order #ID, student, dorm..."
            placeholderTextColor={UOG_THEME.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={UOG_THEME.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsScroll}
        contentContainerStyle={styles.tabsRow}
      >
        {FILTER_TABS.map((tab) => {
          const active = filter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabChip, active && styles.tabChipActive]}
              onPress={() => setFilter(tab)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab} ({tabCounts[tab]})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="bag-handle-outline" size={40} color={UOG_THEME.textMuted} />
            <Text style={styles.emptyText}>No orders in "{filter}"</Text>
          </View>
        }
      />

      <Modal
        visible={Boolean(confirmReject)}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmReject(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reject Order?</Text>
            <Text style={styles.modalBody}>
              Decline order #{confirmReject?.id.toUpperCase()} for{' '}
              {confirmReject?.user?.name || 'Student'}?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setConfirmReject(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDelete}
                onPress={() => {
                  if (confirmReject) {
                    updateCampusOrderStatus(confirmReject.id, 'rejected');
                  }
                  setConfirmReject(null);
                }}
              >
                <Text style={styles.modalDeleteText}>Reject Order</Text>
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

  tabsScroll: { flexGrow: 0 },
  tabsRow: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tabChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  tabChipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  tabText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.textDark },
  tabTextActive: { color: '#FFFFFF' },

  listContent: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  locationText: { flex: 1, fontSize: 12, fontWeight: '600', color: UOG_THEME.textDark },
  callBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UOG_THEME.goldLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  notesText: { flex: 1, fontSize: 12, color: '#92400E', fontWeight: '600' },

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
  actionsRow: { flexDirection: 'row', gap: 8 },
  rejectBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
  },
  rejectText: { fontSize: 13, fontWeight: '700', color: '#B91C1C' },
  acceptBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: UOG_THEME.green,
  },
  acceptText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  readyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: UOG_THEME.gold,
  },
  readyText: { fontSize: 13, fontWeight: '800', color: '#1F2937' },
  emptyBox: { paddingVertical: 48, alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 14, color: UOG_THEME.textMuted },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  modalBody: { fontSize: 14, color: UOG_THEME.textMuted, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  modalCancel: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 14, fontWeight: '600', color: UOG_THEME.textMuted },
  modalDelete: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  modalDeleteText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default SellerOrdersScreen;
