import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import { UOG_THEME } from '../../data/campusData';

const PLATFORM_FEE_RATE = 0.05;

const SellerEarningsScreen = () => {
  const { activeSeller, campusOrders } = useApp();
  const [payoutModal, setPayoutModal] = useState(false);
  const [payoutNotice, setPayoutNotice] = useState<string | null>(null);

  const validOrders = useMemo(
    () =>
      activeSeller
        ? campusOrders.filter((o) => {
            if (o.sellerId !== activeSeller.id) return false;
            const st = String(o.status).toLowerCase();
            return st !== 'rejected' && st !== 'cancelled';
          })
        : [],
    [campusOrders, activeSeller?.id]
  );

  const metrics = useMemo(() => {
    let grossTotal = 0;
    let settledNet = 0;
    let pendingNet = 0;

    validOrders.forEach((o) => {
      const gross = Number(o.totalAmount ?? o.total ?? 0);
      const net = gross * (1 - PLATFORM_FEE_RATE);
      grossTotal += gross;
      if (String(o.status).toLowerCase() === 'delivered') {
        settledNet += net;
      } else {
        pendingNet += net;
      }
    });

    const feeTotal = grossTotal * PLATFORM_FEE_RATE;
    const netTotal = grossTotal - feeTotal;

    return {
      grossTotal,
      feeTotal,
      netTotal,
      settledNet,
      pendingNet,
      count: validOrders.length,
    };
  }, [validOrders]);

  const handleRequestPayout = () => {
    setPayoutModal(false);
    const phone = activeSeller?.payoutPhone || activeSeller?.phone || 'your account';
    setPayoutNotice(
      `Payout request submitted to Telebirr/Chapa (${phone}).`
    );
    setTimeout(() => setPayoutNotice(null), 3500);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Store Earnings</Text>
          <Text style={styles.headerSub}>
            {activeSeller?.businessName || 'Campus Store'} • {activeSeller?.campus || 'UoG'} Campus
          </Text>
        </View>
        <View style={styles.feeTag}>
          <Text style={styles.feeTagText}>95% Payout</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {payoutNotice ? (
          <View style={styles.noticeBanner}>
            <Text style={styles.noticeText}>{payoutNotice}</Text>
          </View>
        ) : null}

        {/* ─── Hero Balance Card ─── */}
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>NET SELLER EARNINGS</Text>
          <PriceText
            amount={metrics.netTotal}
            style={styles.heroValue}
            currencyStyle={styles.heroCurrency}
          />

          <View style={styles.heroBreakdown}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricLabel}>Gross Sales</Text>
              <PriceText
                amount={metrics.grossTotal}
                style={styles.heroMetricVal}
                currencyStyle={{ color: '#D1FAE5' }}
              />
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricLabel}>Platform Fee (5%)</Text>
              <PriceText
                amount={metrics.feeTotal}
                style={styles.heroMetricVal}
                currencyStyle={{ color: '#D1FAE5' }}
              />
            </View>
          </View>

          <TouchableOpacity
            style={styles.payoutBtn}
            onPress={() => setPayoutModal(true)}
            activeOpacity={0.88}
          >
            <Text style={styles.payoutBtnText}>Withdraw / Request Payout</Text>
          </TouchableOpacity>
        </View>

        {/* ─── Summary Cards ─── */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { borderTopColor: UOG_THEME.green }]}>
            <PriceText
              amount={metrics.settledNet}
              style={styles.summaryVal}
              currencyStyle={styles.summaryCurrency}
            />
            <Text style={styles.summaryLabel}>Settled (Delivered)</Text>
          </View>

          <View style={[styles.summaryCard, { borderTopColor: '#D97706' }]}>
            <PriceText
              amount={metrics.pendingNet}
              style={styles.summaryVal}
              currencyStyle={styles.summaryCurrency}
            />
            <Text style={styles.summaryLabel}>Pending Clearance</Text>
          </View>
        </View>

        {/* ─── Payout Destination Card ─── */}
        <View style={styles.methodCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.methodTitle}>Telebirr / Chapa Settlement</Text>
            <Text style={styles.methodSub}>
              {activeSeller?.payoutPhone || activeSeller?.phone || 'Not configured'} •{' '}
              {metrics.count} eligible orders
            </Text>
          </View>
        </View>

        {/* ─── Order Earnings Ledger ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Order Earnings Ledger</Text>
          <Text style={styles.sectionCount}>{validOrders.length} orders</Text>
        </View>

        {validOrders.length > 0 ? (
          validOrders.map((order) => {
            const gross = Number(order.totalAmount ?? order.total ?? 0);
            const net = gross * (1 - PLATFORM_FEE_RATE);
            const isSettled = String(order.status).toLowerCase() === 'delivered';
            return (
              <View key={order.id} style={styles.ledgerCard}>
                <View style={styles.ledgerLeft}>
                  <View style={styles.ledgerTitleRow}>
                    <Text style={styles.ledgerId}>
                      #{order.id.slice(-6).toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor: isSettled
                            ? UOG_THEME.openBg
                            : UOG_THEME.goldLight,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusPillText,
                          {
                            color: isSettled ? UOG_THEME.openText : '#B45309',
                          },
                        ]}
                      >
                        {isSettled ? 'Settled' : 'Pending'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.ledgerSub} numberOfLines={1}>
                    {order.user?.name || 'Student'} •{' '}
                    {String(order.paymentMethod || 'cash').toUpperCase()}
                  </Text>
                </View>

                <View style={styles.ledgerRight}>
                  <PriceText
                    amount={net}
                    prefix="+"
                    style={styles.ledgerNet}
                  />
                  <Text style={styles.ledgerGross}>
                    Gross: <PriceText amount={gross} style={styles.ledgerGross} />
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No Earnings Yet</Text>
            <Text style={styles.emptyText}>
              Completed and active order earnings will appear here.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* ─── Payout Confirmation Modal ─── */}
      <Modal
        visible={payoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setPayoutModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Request Telebirr Payout</Text>
            <Text style={styles.modalBody}>
              Transfer available balance (<PriceText amount={metrics.settledNet} style={styles.modalAmt} />) to{' '}
              {activeSeller?.payoutPhone || activeSeller?.phone || 'registered phone'}?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setPayoutModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={handleRequestPayout}
              >
                <Text style={styles.modalConfirmText}>Confirm Request</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  feeTag: {
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  feeTagText: { fontSize: 11, fontWeight: '800', color: UOG_THEME.green },
  content: { padding: 16, gap: 14, paddingBottom: 28 },
  noticeBanner: {
    backgroundColor: UOG_THEME.green,
    padding: 12,
    borderRadius: 14,
  },
  noticeText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },

  heroCard: {
    backgroundColor: UOG_THEME.green,
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
  },
  heroLabel: { fontSize: 11, fontWeight: '800', color: UOG_THEME.gold, letterSpacing: 0.6 },
  heroValue: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', marginTop: 6 },
  heroCurrency: { fontSize: 13, fontWeight: '700', color: '#D1FAE5' },
  heroBreakdown: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  heroMetric: { flex: 1, alignItems: 'center' },
  heroMetricLabel: { fontSize: 11, color: '#D1FAE5', fontWeight: '600' },
  heroMetricVal: { fontSize: 14, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  heroDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  payoutBtn: {
    marginTop: 14,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UOG_THEME.gold,
    paddingVertical: 12,
    borderRadius: 12,
  },
  payoutBtnText: { fontSize: 14, fontWeight: '800', color: '#1F2937' },

  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  summaryVal: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  summaryCurrency: { fontSize: 10, fontWeight: '700', color: UOG_THEME.textMuted },
  summaryLabel: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 4, fontWeight: '600' },

  methodCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  methodTitle: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  methodSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: UOG_THEME.textDark },
  sectionCount: { fontSize: 12, fontWeight: '700', color: UOG_THEME.textMuted },

  ledgerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  ledgerLeft: { flex: 1, paddingRight: 10 },
  ledgerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ledgerId: { fontSize: 14, fontWeight: '800', color: UOG_THEME.textDark },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  ledgerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 3 },
  ledgerRight: { alignItems: 'flex-end' },
  ledgerNet: { fontSize: 15, fontWeight: '800', color: UOG_THEME.green },
  ledgerGross: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 2 },

  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted, textAlign: 'center' },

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
  modalTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  modalBody: {
    fontSize: 13,
    color: UOG_THEME.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },
  modalAmt: { fontSize: 13, fontWeight: '800', color: UOG_THEME.green },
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

export default SellerEarningsScreen;
