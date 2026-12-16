import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  Linking,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import { UOG_THEME } from '../../data/campusData';
import type { Order } from '../../types/types';

interface SellerCustomerRow {
  key: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string;
  orders: Order[];
}

const SellerUsersScreen: React.FC = () => {
  const { activeSeller, campusOrders, refreshOrders } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<SellerCustomerRow | null>(null);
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

  const customers = useMemo<SellerCustomerRow[]>(() => {
    if (!activeSeller) return [];
    const storeOrders = campusOrders.filter((o) => o.sellerId === activeSeller.id);
    const map = new Map<string, SellerCustomerRow>();

    for (const order of storeOrders) {
      const rawCustomer: any = (order as any).customer || order.user || {};
      const key =
        order.customerId ||
        rawCustomer.id ||
        rawCustomer.email ||
        rawCustomer.phone ||
        rawCustomer.name ||
        order.id;

      const name = rawCustomer.name || order.user?.name || 'Campus Customer';
      const email = rawCustomer.email || '';
      const phone = rawCustomer.phone || order.user?.phone || '';
      const campusLabel = order.campus || rawCustomer.campus || activeSeller.campus || 'UoG';
      const dorm = [order.dormBlock || rawCustomer.dormBlock, order.dormRoom || rawCustomer.dormRoom]
        .filter(Boolean)
        .join(' ');
      const location =
        order.deliveryAddr ||
        (dorm ? `${campusLabel} • ${dorm}` : `${campusLabel} Campus`);

      const st = String(order.status).toLowerCase();
      const orderAmount =
        st === 'rejected' || st === 'cancelled'
          ? 0
          : Number(order.totalAmount ?? order.total ?? 0);

      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += orderAmount;
        existing.orders.push(order);
        if (!existing.phone && phone) existing.phone = phone;
        if (!existing.email && email) existing.email = email;
        if (
          order.createdAt &&
          (!existing.lastOrderAt || order.createdAt > existing.lastOrderAt)
        ) {
          existing.lastOrderAt = order.createdAt;
          existing.location = location;
        }
      } else {
        map.set(key, {
          key,
          name,
          email,
          phone,
          location,
          orderCount: 1,
          totalSpent: orderAmount,
          lastOrderAt: order.createdAt || '',
          orders: [order],
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.orderCount - a.orderCount);
  }, [activeSeller, campusOrders]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const repeatCount = useMemo(
    () => customers.filter((c) => c.orderCount > 1).length,
    [customers]
  );

  const totalStoreOrders = useMemo(
    () => customers.reduce((sum, c) => sum + c.orderCount, 0),
    [customers]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.headerTitle}>Store Users</Text>
            <Text style={styles.headerSub}>
              {activeSeller?.businessName || 'Campus Store'} • {customers.length} customers
            </Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{totalStoreOrders} orders</Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search user name, phone, campus or dorm..."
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
        {/* ─── Summary Strip ─── */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryVal}>{customers.length}</Text>
            <Text style={styles.summaryLabel}>Customers</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryVal}>{repeatCount}</Text>
            <Text style={styles.summaryLabel}>Repeat Users</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryVal}>{totalStoreOrders}</Text>
            <Text style={styles.summaryLabel}>Total Orders</Text>
          </View>
        </View>

        {/* ─── Column Table of Store Users ─── */}
        {filteredCustomers.length > 0 ? (
          <View style={styles.tableCard}>
            <Text style={styles.tableHint}>Tap any user row to view their orders</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={true}>
              <View>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.colHeader, styles.colName]}>User</Text>
                  <Text style={[styles.colHeader, styles.colPhone]}>Phone</Text>
                  <Text style={[styles.colHeader, styles.colLocation]}>Campus / Dorm</Text>
                  <Text style={[styles.colHeader, styles.colOrders]}>Orders</Text>
                  <Text style={[styles.colHeader, styles.colSpent]}>Total</Text>
                </View>

                {filteredCustomers.map((cust, index) => (
                  <TouchableOpacity
                    key={cust.key}
                    style={[
                      styles.tableRow,
                      index % 2 === 1 && styles.tableRowAlt,
                    ]}
                    onPress={() => setSelectedUser(cust)}
                    activeOpacity={0.75}
                  >
                    <View style={styles.colName}>
                      <Text style={styles.cellBold} numberOfLines={1}>
                        {cust.name}
                      </Text>
                      {cust.email ? (
                        <Text style={styles.cellSub} numberOfLines={1}>
                          {cust.email}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={[styles.cellText, styles.colPhone]} numberOfLines={1}>
                      {cust.phone || '—'}
                    </Text>
                    <Text style={[styles.cellText, styles.colLocation]} numberOfLines={2}>
                      {cust.location}
                    </Text>
                    <View style={[styles.colOrders, styles.ordersPillWrap]}>
                      <View style={styles.ordersPill}>
                        <Text style={styles.ordersPillText}>{cust.orderCount}</Text>
                      </View>
                    </View>
                    <View style={styles.colSpent}>
                      <PriceText
                        amount={cust.totalSpent}
                        style={styles.spentVal}
                        currencyStyle={styles.spentCur}
                      />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No Store Users Yet</Text>
            <Text style={styles.emptyText}>
              Students and staff who place orders at {activeSeller?.businessName || 'your store'} will appear here.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* ─── Customer Detail Modal ─── */}
      <Modal
        visible={Boolean(selectedUser)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedUser(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{selectedUser?.name}</Text>
                <Text style={styles.modalSub}>{selectedUser?.location}</Text>
              </View>
              {selectedUser?.phone ? (
                <TouchableOpacity
                  style={styles.callPill}
                  onPress={() => Linking.openURL(`tel:${selectedUser.phone}`)}
                >
                  <Text style={styles.callPillText}>Call</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {selectedUser?.phone ? (
              <Text style={styles.modalMeta}>Phone: {selectedUser.phone}</Text>
            ) : null}
            {selectedUser?.email ? (
              <Text style={styles.modalMeta}>Email: {selectedUser.email}</Text>
            ) : null}

            <Text style={styles.modalSection}>
              Order History ({selectedUser?.orderCount || 0})
            </Text>

            <ScrollView style={{ maxHeight: 240 }}>
              {(selectedUser?.orders || []).map((ord) => {
                const items = Array.isArray(ord.items) ? ord.items : [];
                return (
                  <View key={ord.id} style={styles.histRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.histId}>
                        #{ord.id.slice(-6).toUpperCase()} • {String(ord.status).replace(/_/g, ' ').toUpperCase()}
                      </Text>
                      <Text style={styles.histItems} numberOfLines={2}>
                        {items.map((it: any) => `${it.quantity}x ${it.name}`).join(', ') || 'Order items'}
                      </Text>
                    </View>
                    <PriceText
                      amount={ord.totalAmount ?? ord.total ?? 0}
                      style={styles.histAmt}
                    />
                  </View>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setSelectedUser(null)}
            >
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  header: {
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

  content: { padding: 16, gap: 14, paddingBottom: 28 },
  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    alignItems: 'center',
  },
  summaryVal: { fontSize: 18, fontWeight: '800', color: UOG_THEME.green },
  summaryLabel: { fontSize: 11, fontWeight: '700', color: UOG_THEME.textMuted, marginTop: 2 },

  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  tableHint: {
    fontSize: 11,
    fontWeight: '600',
    color: UOG_THEME.textMuted,
    marginBottom: 8,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UOG_THEME.greenLight,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 4,
  },
  colHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: UOG_THEME.green,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableRowAlt: { backgroundColor: '#F9FAFB' },
  colName: { width: 145, paddingRight: 8 },
  colPhone: { width: 112, paddingRight: 8 },
  colLocation: { width: 150, paddingRight: 8 },
  colOrders: { width: 64, alignItems: 'center' },
  colSpent: { width: 92, alignItems: 'flex-end' },
  cellBold: { fontSize: 13, fontWeight: '700', color: UOG_THEME.textDark },
  cellSub: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 1 },
  cellText: { fontSize: 12, color: UOG_THEME.textDark, fontWeight: '500' },
  ordersPillWrap: { justifyContent: 'center' },
  ordersPill: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ordersPillText: { fontSize: 11, fontWeight: '800', color: '#1D4ED8' },
  spentVal: { fontSize: 13, fontWeight: '800', color: UOG_THEME.green },
  spentCur: { fontSize: 9, fontWeight: '700', color: UOG_THEME.textMuted },

  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted, textAlign: 'center' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    gap: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark },
  modalSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  callPill: {
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  callPillText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  modalMeta: { fontSize: 12, color: UOG_THEME.textDark, fontWeight: '600' },
  modalSection: {
    fontSize: 13,
    fontWeight: '800',
    color: UOG_THEME.textDark,
    marginTop: 6,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  histId: { fontSize: 11, fontWeight: '800', color: UOG_THEME.textMuted },
  histItems: { fontSize: 12, color: UOG_THEME.textDark, marginTop: 2 },
  histAmt: { fontSize: 13, fontWeight: '800', color: UOG_THEME.green },
  closeBtn: {
    marginTop: 10,
    backgroundColor: UOG_THEME.green,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default SellerUsersScreen;
