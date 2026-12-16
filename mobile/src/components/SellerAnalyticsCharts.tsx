import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import PriceText from './PriceText';
import { UOG_THEME } from '../data/campusData';
import type { SellerAnalytics } from '../types/types';

interface Props {
  analytics: SellerAnalytics | null;
  loading: boolean;
}

/**
 * Native React Native charts fed directly by GET /api/sellers/me/analytics
 * (PostgreSQL orders, menu items, and category stock).
 */
const SellerAnalyticsCharts: React.FC<Props> = ({ analytics, loading }) => {
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(6);

  const daily = analytics?.dailyTrend || [];
  const statuses = analytics?.statusBreakdown || [];
  const topProducts = analytics?.topProducts || [];
  const categories = analytics?.categoryStock || [];
  const payments = analytics?.paymentBreakdown || [];

  const maxDailyRevenue = useMemo(
    () => Math.max(1, ...daily.map((d) => d.revenue || 0)),
    [daily]
  );

  const totalStatusOrders = useMemo(
    () => statuses.reduce((sum, s) => sum + s.count, 0),
    [statuses]
  );

  const maxProductQty = useMemo(
    () => Math.max(1, ...topProducts.map((p) => p.quantity || 0)),
    [topProducts]
  );

  const totalPayAmount = useMemo(
    () => Math.max(1, payments.reduce((sum, p) => sum + p.amount, 0)),
    [payments]
  );

  const activeDay = daily[selectedDayIndex] || daily[daily.length - 1];

  if (loading && !analytics) {
    return (
      <View style={styles.loadingCard}>
        <ActivityIndicator size="small" color={UOG_THEME.green} />
        <Text style={styles.loadingText}>Loading live database analytics...</Text>
      </View>
    );
  }

  if (!analytics) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      {/* ─── Chart 1: 7-Day Revenue & Orders Column Chart ─── */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>7-Day Sales Graph</Text>
            <Text style={styles.cardSub}>Live PostgreSQL order revenue</Text>
          </View>
          {activeDay ? (
            <View style={styles.selectedReadout}>
              <Text style={styles.selectedDayLabel}>
                {activeDay.label} ({activeDay.orders} orders)
              </Text>
              <PriceText
                amount={activeDay.revenue}
                style={styles.selectedDayVal}
                currencyStyle={styles.selectedDayCur}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.barChartRow}>
          {daily.map((day, idx) => {
            const pct = day.revenue > 0
              ? Math.max(10, Math.round((day.revenue / maxDailyRevenue) * 100))
              : 4;
            const isSelected = idx === (daily[selectedDayIndex] ? selectedDayIndex : daily.length - 1);
            return (
              <TouchableOpacity
                key={day.dateKey}
                style={styles.barCol}
                activeOpacity={0.8}
                onPress={() => setSelectedDayIndex(idx)}
              >
                <Text style={styles.barCountText}>
                  {day.orders > 0 ? day.orders : ''}
                </Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${pct}%`,
                        backgroundColor: isSelected
                          ? UOG_THEME.green
                          : day.revenue > 0
                          ? '#86EFAC'
                          : '#E5E7EB',
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[styles.barDayText, isSelected && styles.barDayTextActive]}
                  numberOfLines={1}
                >
                  {day.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ─── Chart 2: Order Status Breakdown Stacked Bar ─── */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Order Status Distribution</Text>
            <Text style={styles.cardSub}>
              {totalStatusOrders} total orders recorded in database
            </Text>
          </View>
        </View>

        {totalStatusOrders > 0 ? (
          <View style={styles.stackedTrack}>
            {statuses
              .filter((s) => s.count > 0)
              .map((s) => (
                <View
                  key={s.key}
                  style={{
                    flex: s.count,
                    backgroundColor: s.color,
                    height: '100%',
                  }}
                />
              ))}
          </View>
        ) : (
          <View style={styles.emptyBar} />
        )}

        <View style={styles.legendGrid}>
          {statuses.map((s) => (
            <View key={s.key} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: s.color }]} />
              <Text style={styles.legendLabel} numberOfLines={1}>
                {s.label}:
              </Text>
              <Text style={styles.legendCount}>{s.count}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ─── Chart 3: Top Ordered Items Horizontal Bar Graph ─── */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Top Selling Menu Items</Text>
            <Text style={styles.cardSub}>Ranked by units ordered</Text>
          </View>
        </View>

        {topProducts.length > 0 ? (
          <View style={styles.horizList}>
            {topProducts.map((prod) => {
              const pct = Math.max(8, Math.round((prod.quantity / maxProductQty) * 100));
              return (
                <View key={prod.name} style={styles.horizRow}>
                  <View style={styles.horizTop}>
                    <Text style={styles.horizName} numberOfLines={1}>
                      {prod.name}
                    </Text>
                    <Text style={styles.horizMeta}>
                      {prod.quantity} sold •{' '}
                      <PriceText amount={prod.revenue} style={styles.horizPrice} />
                    </Text>
                  </View>
                  <View style={styles.horizTrack}>
                    <View
                      style={[
                        styles.horizFill,
                        { width: `${pct}%`, backgroundColor: UOG_THEME.green },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.emptyHint}>No completed product orders yet.</Text>
        )}
      </View>

      {/* ─── Chart 4: Stock & Payment Split ─── */}
      <View style={styles.splitRow}>
        <View style={[styles.card, { flex: 1 }]}>
          <Text style={styles.cardTitle}>Category Stock</Text>
          <View style={styles.catList}>
            {categories.length > 0 ? (
              categories.map((cat) => {
                const pct =
                  cat.total > 0 ? Math.round((cat.inStock / cat.total) * 100) : 0;
                return (
                  <View key={cat.category} style={styles.catRow}>
                    <View style={styles.catTop}>
                      <Text style={styles.catName} numberOfLines={1}>
                        {cat.category}
                      </Text>
                      <Text style={styles.catVal}>
                        {cat.inStock}/{cat.total}
                      </Text>
                    </View>
                    <View style={styles.miniTrack}>
                      <View
                        style={[
                          styles.miniFill,
                          { width: `${pct}%`, backgroundColor: '#15803D' },
                        ]}
                      />
                    </View>
                  </View>
                );
              })
            ) : (
              <Text style={styles.emptyHint}>No items</Text>
            )}
          </View>
        </View>

        <View style={[styles.card, { flex: 1 }]}>
          <Text style={styles.cardTitle}>Payment Split</Text>
          <View style={styles.catList}>
            {payments.map((pm) => {
              const pct = Math.round((pm.amount / totalPayAmount) * 100);
              const color = pm.method === 'Chapa' ? '#2563EB' : '#D97706';
              return (
                <View key={pm.method} style={styles.catRow}>
                  <View style={styles.catTop}>
                    <Text style={styles.catName}>{pm.method}</Text>
                    <Text style={styles.catVal}>{pm.count} ord</Text>
                  </View>
                  <View style={styles.miniTrack}>
                    <View
                      style={[
                        styles.miniFill,
                        { width: `${pm.amount > 0 ? Math.max(6, pct) : 0}%`, backgroundColor: color },
                      ]}
                    />
                  </View>
                  <PriceText
                    amount={pm.amount}
                    style={styles.payAmt}
                    currencyStyle={styles.payCur}
                  />
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  loadingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textMuted },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark },
  cardSub: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 2 },
  selectedReadout: { alignItems: 'flex-end' },
  selectedDayLabel: { fontSize: 10, fontWeight: '700', color: UOG_THEME.textMuted },
  selectedDayVal: { fontSize: 15, fontWeight: '800', color: UOG_THEME.green },
  selectedDayCur: { fontSize: 9, fontWeight: '700', color: UOG_THEME.textMuted },

  barChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 136,
    gap: 6,
    paddingTop: 8,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: UOG_THEME.green,
    height: 14,
  },
  barTrack: {
    width: '72%',
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    marginVertical: 4,
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barDayText: {
    fontSize: 10,
    fontWeight: '600',
    color: UOG_THEME.textMuted,
  },
  barDayTextActive: {
    color: UOG_THEME.green,
    fontWeight: '800',
  },

  stackedTrack: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  emptyBar: {
    height: 12,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: '44%',
  },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, color: UOG_THEME.textMuted, fontWeight: '600' },
  legendCount: { fontSize: 12, color: UOG_THEME.textDark, fontWeight: '800' },

  horizList: { gap: 10 },
  horizRow: { gap: 4 },
  horizTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  horizName: { flex: 1, fontSize: 12, fontWeight: '700', color: UOG_THEME.textDark },
  horizMeta: { fontSize: 11, fontWeight: '600', color: UOG_THEME.textMuted },
  horizPrice: { fontSize: 11, fontWeight: '800', color: UOG_THEME.green },
  horizTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  horizFill: { height: '100%', borderRadius: 999 },

  splitRow: { flexDirection: 'row', gap: 10 },
  catList: { gap: 9 },
  catRow: { gap: 3 },
  catTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catName: { fontSize: 11, fontWeight: '700', color: UOG_THEME.textDark, flex: 1 },
  catVal: { fontSize: 11, fontWeight: '700', color: UOG_THEME.textMuted },
  miniTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  miniFill: { height: '100%', borderRadius: 999 },
  payAmt: { fontSize: 12, fontWeight: '800', color: UOG_THEME.textDark },
  payCur: { fontSize: 9, fontWeight: '700', color: UOG_THEME.textMuted },
  emptyHint: { fontSize: 12, color: UOG_THEME.textMuted },
});

export default SellerAnalyticsCharts;
