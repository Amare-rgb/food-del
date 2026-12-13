import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

import { useApp } from '../../context/AppContext';
import { formatPrice } from '../../utils/format';
import { UOG_THEME } from '../../data/campusData';
import SlideToCompleteButton from '../../components/SlideToCompleteButton';
import { riderService } from '../../services/rider.service';

const RiderDeliveryMapScreen = ({ route, navigation }: any) => {
  const { campusOrders, updateCampusOrderStatus } = useApp();
  const [notice, setNotice] = useState<string | null>(null);
  const [locationStatus, setLocationStatus] = useState('GPS sharing is not active.');

  const activeOrder = useMemo(() => {
    const targetId = route?.params?.orderId;
    if (targetId) {
      const found = campusOrders.find((o) => o.id === targetId);
      if (found) return found;
    }
    return (
      campusOrders.find((o) => {
        const s = String(o.status).toLowerCase();
        return s === 'on_the_way' || s === 'picked_up' || s === 'ready_for_pickup';
      }) || null
    );
  }, [campusOrders, route?.params?.orderId]);

  useEffect(() => {
    if (!activeOrder) return;
    if (!activeOrder.courierId) {
      setLocationStatus('Accept the order to enable GPS sharing.');
      return;
    }
    const status = String(activeOrder.status).toLowerCase();
    if (!['ready_for_pickup', 'picked_up', 'on_the_way', 'out_for_delivery'].includes(status)) {
      setLocationStatus('GPS sharing is not active for this order.');
      return;
    }

    let mounted = true;
    let subscription: Location.LocationSubscription | null = null;

    const startLocationUpdates = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') {
          if (mounted) {
            setLocationStatus('Location permission denied. Enable it to share delivery progress.');
          }
          return;
        }

        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 15000,
            distanceInterval: 20,
          },
          async ({ coords }) => {
            try {
              await riderService.updateLocation({
                lat: coords.latitude,
                lng: coords.longitude,
                heading: coords.heading ?? 0,
                speed: coords.speed ?? 0,
                accuracy: coords.accuracy ?? 0,
                orderId: activeOrder.id,
              });
              if (mounted) setLocationStatus('Live location is being shared.');
            } catch (error) {
              console.error('Rider location update failed:', error);
              if (mounted) {
                setLocationStatus('Could not send GPS location. Check your connection.');
              }
            }
          }
        );
        if (mounted) setLocationStatus('Waiting for GPS location…');
      } catch (error) {
        console.error('Could not start rider location updates:', error);
        if (mounted) setLocationStatus('Could not start GPS sharing.');
      }
    };

    startLocationUpdates();
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, [activeOrder?.courierId, activeOrder?.id, activeOrder?.status]);

  const handleContact = async (type: 'tel' | 'sms', phone?: string) => {
    if (!phone) return setNotice('Phone number unavailable.');
    const url = `${type}:${phone}`;
    try {
      const ok = await Linking.canOpenURL(url);
      if (ok) await Linking.openURL(url);
      else setNotice(`${type === 'tel' ? 'Call' : 'SMS'}: ${phone}`);
    } catch {
      setNotice(`${type === 'tel' ? 'Call' : 'SMS'}: ${phone}`);
    }
  };

  if (!activeOrder) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyWrap}>
          <View style={styles.emptyCard}>
            <Ionicons name="map-outline" size={46} color={UOG_THEME.green} />
            <Text style={styles.emptyTitle}>No Active Route Selected</Text>
            <Text style={styles.emptySub}>
              Pick up a task from the Tasks tab to start campus route navigation.
            </Text>
            <TouchableOpacity
              style={styles.goTasksBtn}
              onPress={() => navigation.navigate('RiderTasks')}
            >
              <Text style={styles.goTasksText}>Go to Tasks</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const isCod =
    String(activeOrder.paymentMethod || 'cash').toLowerCase() === 'cash' &&
    String(activeOrder.paymentStatus || '').toLowerCase() !== 'paid';
  const fee = Number(activeOrder.deliveryFee ?? 15);
  const cashDue =
    activeOrder.cashToCollect ??
    Number(activeOrder.totalAmount ?? activeOrder.total ?? 0) + fee;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Active Campus Route</Text>
        <View style={styles.etaBadge}>
          <Ionicons name="navigate-outline" size={14} color={UOG_THEME.green} />
          <Text style={styles.etaText}>GPS</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Visual UoG Campus Route Map Card */}
        <View style={styles.mapCanvas}>
          <View style={styles.mapGrid}>
            <View style={styles.mapPinCard}>
              <Ionicons name="storefront" size={20} color="#FFFFFF" />
              <View style={{ flex: 1 }}>
                <Text style={styles.mapPinOverline}>PICKUP</Text>
                <Text style={styles.mapPinName}>
                  {activeOrder.sellerName || 'Campus Lounge'}
                </Text>
              </View>
            </View>

            <View style={styles.dashedConnector}>
              <Ionicons name="bicycle" size={22} color={UOG_THEME.gold} />
              <Text style={styles.routeDist}>{locationStatus}</Text>
            </View>

            <View style={[styles.mapPinCard, { backgroundColor: UOG_THEME.amber }]}>
              <Ionicons name="location" size={20} color="#1F2937" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.mapPinOverline, { color: '#1F2937' }]}>
                  DROPOFF
                </Text>
                <Text style={[styles.mapPinName, { color: '#1F2937' }]}>
                  {activeOrder.deliveryAddr ||
                    `${activeOrder.campus || 'UoG'} • ${activeOrder.dormBlock || ''} ${activeOrder.dormRoom || ''}`}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Customer Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Customer & Dropoff</Text>
          <Text style={styles.customerName}>
            {activeOrder.user?.name || 'Student'} • {activeOrder.user?.phone || ''}
          </Text>
          <Text style={styles.addrText}>
            {activeOrder.deliveryAddr ||
              `${activeOrder.campus || 'Campus'}, ${activeOrder.dormBlock || 'Block'} Room ${activeOrder.dormRoom || ''}`}
          </Text>
          <View style={styles.contactRow}>
            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => handleContact('tel', activeOrder.user?.phone)}
            >
              <Ionicons name="call" size={16} color="#FFFFFF" />
              <Text style={styles.callText}>Call Student</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.msgBtn}
              onPress={() => handleContact('sms', activeOrder.user?.phone)}
            >
              <Ionicons name="chatbubble-outline" size={16} color={UOG_THEME.green} />
              <Text style={styles.msgText}>Message</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Payment Summary */}
        <View style={styles.card}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Your Delivery Fee</Text>
            <Text style={styles.summaryGreen}>{formatPrice(fee)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {isCod ? 'Cash to Collect (COD)' : 'Payment'}
            </Text>
            <Text style={isCod ? styles.summaryAmber : styles.summaryGreen}>
              {isCod ? formatPrice(cashDue) : 'Prepaid Online'}
            </Text>
          </View>
        </View>

        <SlideToCompleteButton
          onComplete={async () => {
            const updated = await updateCampusOrderStatus(activeOrder.id, 'delivered');
            if (updated) {
              setNotice(`Order #${activeOrder.id} delivered! Earned ${formatPrice(fee)}.`);
            }
          }}
        />
      </ScrollView>

      <Modal
        visible={Boolean(notice)}
        transparent
        animationType="fade"
        onRequestClose={() => setNotice(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Ionicons name="checkmark-circle" size={34} color={UOG_THEME.green} />
            <Text style={styles.modalText}>{notice}</Text>
            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => {
                setNotice(null);
                navigation.navigate('RiderTasks');
              }}
            >
              <Text style={styles.modalBtnText}>Done</Text>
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
  etaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  etaText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },
  content: { padding: 16, gap: 14, paddingBottom: 28 },
  mapCanvas: {
    backgroundColor: '#E8F5E9',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  mapGrid: { gap: 10 },
  mapPinCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: UOG_THEME.green,
    borderRadius: 14,
    padding: 12,
  },
  mapPinOverline: { fontSize: 10, fontWeight: '800', color: '#E5E7EB' },
  mapPinName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginTop: 1 },
  dashedConnector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 14,
    paddingVertical: 4,
  },
  routeDist: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark },
  customerName: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  addrText: { fontSize: 13, color: UOG_THEME.textMuted },
  contactRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: UOG_THEME.green,
    paddingVertical: 11,
    borderRadius: 12,
  },
  callText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  msgBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: UOG_THEME.greenLight,
    paddingVertical: 11,
    borderRadius: 12,
  },
  msgText: { fontSize: 13, fontWeight: '700', color: UOG_THEME.green },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { fontSize: 14, color: UOG_THEME.textMuted },
  summaryGreen: { fontSize: 15, fontWeight: '800', color: UOG_THEME.green },
  summaryAmber: { fontSize: 15, fontWeight: '800', color: '#B45309' },

  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  emptySub: { fontSize: 13, color: UOG_THEME.textMuted, textAlign: 'center' },
  goTasksBtn: {
    marginTop: 8,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  goTasksText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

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

export default RiderDeliveryMapScreen;
