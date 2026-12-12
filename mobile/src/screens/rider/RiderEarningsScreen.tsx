import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import { formatPrice } from '../../utils/format';
import { UOG_THEME } from '../../data/campusData';
import type { Order } from '../../types/types';

const RiderEarningsScreen = () => {
  const { user, campusOrders } = useApp();

  const completedDeliveries = useMemo(
    () =>
      campusOrders.filter(
        (o) => String(o.status).toLowerCase() === 'delivered'
      ),
    [campusOrders]
  );

  const totalEarned = useMemo(
    () =>
      completedDeliveries.reduce(
        (sum, o) => sum + Number(o.deliveryFee ?? 15),
        0
      ),
    [completedDeliveries]
  );

  const renderDelivery = ({ item }: { item: Order }) => (
    <View style={styles.itemCard}>
      <View style={styles.itemIcon}>
        <Ionicons name="checkmark-circle" size={22} color={UOG_THEME.green} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.itemTitle}>
          {item.sellerName || 'Lounge'} → {item.dormBlock || item.campus || 'Dorm'}
        </Text>
        <Text style={styles.itemSub}>
          {item.user?.name || 'Student'} • #{item.id.toUpperCase()}
        </Text>
      </View>
      <Text style={styles.itemFee}>+{formatPrice(item.deliveryFee ?? 15)}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Today's Earnings</Text>
        <Text style={styles.headerSub}>
          {user?.name || 'Campus Rider'} • UoG Delivery
        </Text>
      </View>

      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>TOTAL ETB EARNED TODAY</Text>
        <Text style={styles.heroValue}>{formatPrice(totalEarned)}</Text>
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Ionicons name="bicycle" size={16} color={UOG_THEME.green} />
            <Text style={styles.statText}>
              {completedDeliveries.length} Completed Deliveries
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Completed Deliveries</Text>

      <FlatList
        data={completedDeliveries}
        keyExtractor={(item) => item.id}
        renderItem={renderDelivery}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No completed deliveries today yet.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  headerTitle: { fontSize: 19, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  heroCard: {
    margin: 16,
    backgroundColor: UOG_THEME.green,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
  },
  heroLabel: { fontSize: 11, fontWeight: '800', color: UOG_THEME.gold },
  heroValue: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', marginTop: 6 },
  statsRow: { marginTop: 12 },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: UOG_THEME.textDark,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  itemSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  itemFee: { fontSize: 15, fontWeight: '800', color: UOG_THEME.green },
  emptyBox: { paddingVertical: 32, alignItems: 'center' },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted },
});

export default RiderEarningsScreen;
