import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Linking,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import { formatPrice } from '../../utils/format';
import { UOG_THEME } from '../../data/campusData';
import SlideToCompleteButton from '../../components/SlideToCompleteButton';
import type { Order } from '../../types/types';

const RiderTasksScreen = ({ navigation }: any) => {
  const { user, campusOrders, updateCampusOrderStatus, logout } = useApp();
  const [notice, setNotice] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const activeTasks = useMemo(
    () =>
      campusOrders.filter((o) => {
        const s = String(o.status).toLowerCase();
        return (
          s === 'ready_for_pickup' ||
          s === 'picked_up' ||
          s === 'on_the_way' ||
          s === 'preparing'
        );
      }),
    [campusOrders]
  );

  const handleCallOrSms = async (type: 'tel' | 'sms', phone?: string) => {
    if (!phone) {
      return setNotice('Customer phone number is not available for this order.');
    }
    const url = `${type}:${phone}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        setNotice(
          `${type === 'tel' ? 'Call' : 'Message'} customer at ${phone}`
        );
      }
    } catch {
      setNotice(`${type === 'tel' ? 'Call' : 'Message'} customer at ${phone}`);
    }
  };

  const handleStartDelivery = async (order: Order) => {
    setNotice(null);
    setUpdatingOrderId(order.id);
    try {
      if (String(order.status).toLowerCase() !== 'picked_up') {
        await updateCampusOrderStatus(order.id, 'picked_up');
      }
      await updateCampusOrderStatus(order.id, 'on_the_way');
      navigation.navigate('RiderDeliveryMap', { orderId: order.id });
    } catch (error: any) {
      setNotice(
        error?.response?.data?.error ||
          error?.message ||
          'Could not accept the order and start the delivery.'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleCompleteDelivery = async (order: Order, fee: number) => {
    setNotice(null);
    setUpdatingOrderId(order.id);
    try {
      await updateCampusOrderStatus(order.id, 'delivered');
      setNotice(`Delivery completed! Earned ${formatPrice(fee)}.`);
    } catch (error: any) {
      setNotice(
        error?.response?.data?.error ||
          error?.message ||
          'Could not confirm delivery. Please try again.'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const renderTask = ({ item }: { item: Order }) => {
    const statusKey = String(item.status).toLowerCase();
    const isCod =
      String(item.paymentMethod || 'cash').toLowerCase() === 'cash' &&
      String(item.paymentStatus || '').toLowerCase() !== 'paid';
    const cashAmount =
      item.cashToCollect ??
      Number(item.totalAmount ?? item.total ?? 0);
    const fee = Number(item.deliveryFee ?? 15);

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>
              {statusKey.replace(/_/g, ' ').toUpperCase()}
            </Text>
          </View>
          <Text style={styles.feeHighlight}>Earn {formatPrice(fee)}</Text>
        </View>

        {/* Pickup & Dropoff */}
        <View style={styles.routeBox}>
          <View style={styles.routePoint}>
            <View style={[styles.dot, { backgroundColor: UOG_THEME.green }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.pointLabel}>PICKUP LOUNGE</Text>
              <Text style={styles.pointValue}>
                {item.sellerName || 'Campus Store'}
              </Text>
            </View>
          </View>

          <View style={styles.routeLine} />

          <View style={styles.routePoint}>
            <View style={[styles.dot, { backgroundColor: UOG_THEME.amber }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.pointLabel}>DROPOFF DORM BLOCK & ROOM</Text>
              <Text style={styles.pointValue}>
                {item.deliveryAddr ||
                  `${item.campus || 'Tewodros'} Campus • ${item.dormBlock || 'Block'} ${item.dormRoom || ''}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Customer & Contact */}
        <View style={styles.customerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.customerLabel}>Customer</Text>
            <Text style={styles.customerName}>
              {item.user?.name || 'UoG Student'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.contactBtn}
            onPress={() => handleCallOrSms('tel', item.user?.phone)}
          >
            <Ionicons name="call" size={16} color="#FFFFFF" />
            <Text style={styles.contactBtnText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.contactBtn, styles.msgBtn]}
            onPress={() => handleCallOrSms('sms', item.user?.phone)}
          >
            <Ionicons name="chatbubble-ellipses" size={16} color={UOG_THEME.green} />
            <Text style={[styles.contactBtnText, { color: UOG_THEME.green }]}>
              Message
            </Text>
          </TouchableOpacity>
        </View>

        {/* Payment / Cash to Collect */}
        <View style={styles.moneyRow}>
          <View style={styles.moneyChip}>
            <Text style={styles.moneyLabel}>Delivery Fee</Text>
            <Text style={styles.moneyVal}>{formatPrice(fee)}</Text>
          </View>
          <View
            style={[
              styles.moneyChip,
              { backgroundColor: isCod ? UOG_THEME.goldLight : UOG_THEME.greenLight },
            ]}
          >
            <Text style={styles.moneyLabel}>
              {isCod ? 'Cash to Collect (COD)' : 'Payment Status'}
            </Text>
            <Text
              style={[
                styles.moneyVal,
                { color: isCod ? '#B45309' : UOG_THEME.openText },
              ]}
            >
              {isCod ? formatPrice(cashAmount) : 'Paid Online'}
            </Text>
          </View>
        </View>

        {/* Actions */}
        {statusKey === 'ready_for_pickup' || statusKey === 'preparing' || statusKey === 'picked_up' ? (
          <TouchableOpacity
            style={[styles.startBtn, (statusKey === 'preparing' || updatingOrderId === item.id) && { opacity: 0.6 }]}
            onPress={() => {
              if (statusKey !== 'preparing') void handleStartDelivery(item);
            }}
            disabled={statusKey === 'preparing' || updatingOrderId === item.id}
            activeOpacity={0.85}
          >
            <Ionicons name="navigate" size={18} color="#FFFFFF" />
            <Text style={styles.startBtnText}>
              {statusKey === 'preparing'
                ? 'Waiting for food to be ready'
                : statusKey === 'picked_up'
                  ? 'Start Delivery'
                  : updatingOrderId === item.id
                    ? 'Accepting order…'
                    : 'Accept & Start Delivery'}
            </Text>
          </TouchableOpacity>
        ) : (
          <SlideToCompleteButton
            onComplete={() => handleCompleteDelivery(item, fee)}
            disabled={updatingOrderId === item.id}
          />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Campus Delivery Tasks</Text>
          <Text style={styles.headerSub}>
            {user?.name || 'Campus Rider'} • {user?.campus || 'Tewodros'} Campus
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={activeTasks}
        keyExtractor={(item) => item.id}
        renderItem={renderTask}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Ionicons name="bicycle-outline" size={44} color={UOG_THEME.textMuted} />
            <Text style={styles.emptyTitle}>No Active Delivery Tasks</Text>
            <Text style={styles.emptySub}>
              New deliveries from approved campus lounges will appear here automatically.
            </Text>
          </View>
        }
      />

      <Modal
        visible={Boolean(notice)}
        transparent
        animationType="fade"
        onRequestClose={() => setNotice(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Ionicons name="information-circle" size={32} color={UOG_THEME.green} />
            <Text style={styles.modalText}>{notice}</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => setNotice(null)}>
              <Text style={styles.modalBtnText}>OK</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  headerTitle: { fontSize: 19, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: { padding: 16, gap: 14, paddingBottom: 28 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusPill: {
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPillText: { fontSize: 11, fontWeight: '800', color: UOG_THEME.green },
  feeHighlight: { fontSize: 14, fontWeight: '800', color: UOG_THEME.green },

  routeBox: {
    backgroundColor: UOG_THEME.background,
    borderRadius: 14,
    padding: 12,
  },
  routePoint: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  routeLine: {
    width: 2,
    height: 14,
    backgroundColor: '#D1D5DB',
    marginLeft: 4,
    marginVertical: 2,
  },
  pointLabel: { fontSize: 10, fontWeight: '800', color: UOG_THEME.textMuted },
  pointValue: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark, marginTop: 1 },

  customerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  customerLabel: { fontSize: 11, color: UOG_THEME.textMuted },
  customerName: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  msgBtn: {
    backgroundColor: UOG_THEME.greenLight,
    borderWidth: 1,
    borderColor: UOG_THEME.green,
  },
  contactBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  moneyRow: { flexDirection: 'row', gap: 10 },
  moneyChip: {
    flex: 1,
    backgroundColor: UOG_THEME.background,
    borderRadius: 12,
    padding: 10,
  },
  moneyLabel: { fontSize: 11, fontWeight: '600', color: UOG_THEME.textMuted },
  moneyVal: { fontSize: 14, fontWeight: '800', color: UOG_THEME.textDark, marginTop: 2 },

  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.green,
    borderRadius: 14,
    paddingVertical: 13,
  },
  startBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: UOG_THEME.textDark },
  emptySub: { fontSize: 13, color: UOG_THEME.textMuted, textAlign: 'center' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  modalText: { fontSize: 14, color: UOG_THEME.textDark, textAlign: 'center' },
  modalBtn: {
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 12,
  },
  modalBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default RiderTasksScreen;
