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
import { gpsService } from '../../services/gps.service';
import { formatPrice } from '../../utils/format';
import { UOG_THEME } from '../../data/campusData';
import SlideToCompleteButton from '../../components/SlideToCompleteButton';

const RiderDeliveryMapScreen = ({ route, navigation }: any) => {
  const { campusOrders, updateCampusOrderStatus } = useApp();
  const [notice, setNotice] = useState<string | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [sharingLocation, setSharingLocation] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const [liveEta, setLiveEta] = useState<string | null>(null);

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
    if (!activeOrder || !['picked_up', 'on_the_way'].includes(String(activeOrder.status).toLowerCase())) {
      setSharingLocation(false);
      return;
    }

    let active = true;
    let subscription: Location.LocationSubscription | null = null;
    const startLocationUpdates = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') {
          throw new Error('Location permission is required to share your delivery location.');
        }

        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 10000,
            distanceInterval: 20,
          },
          (position) => {
            if (!active) return;
            setCurrentLocation(position);
            setTrackingError(null);
            setSharingLocation(true);
            void gpsService.updateCourierLocation({
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              heading: position.coords.heading ?? 0,
              speed: position.coords.speed ?? 0,
              accuracy: position.coords.accuracy ?? 0,
              orderId: activeOrder.id,
            }).then((response) => {
              if (!active) return;
              setLiveEta(response.eta?.etaText || null);
            }).catch((error: unknown) => {
              if (!active) return;
              setSharingLocation(false);
              setTrackingError(error instanceof Error ? error.message : 'Could not share your live location.');
            });
          }
        );
      } catch (error) {
        if (active) {
          setSharingLocation(false);
          setTrackingError(error instanceof Error ? error.message : 'Could not start location sharing.');
        }
      }
    };

    void startLocationUpdates();
    return () => {
      active = false;
      subscription?.remove();
    };
  }, [activeOrder?.id, activeOrder?.status]);

  const openDirections = async () => {
    if (!activeOrder) return;
    const destination =
      typeof activeOrder.deliveryLat === 'number' && typeof activeOrder.deliveryLng === 'number'
        ? `${activeOrder.deliveryLat},${activeOrder.deliveryLng}`
        : encodeURIComponent(activeOrder.deliveryAddr || `${activeOrder.campus || 'UoG'} campus`);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
    try {
      await Linking.openURL(url);
    } catch {
      setNotice('Could not open directions on this device.');
    }
  };

  const handleCompleteDelivery = async () => {
    if (!activeOrder || isCompleting) return;
    setIsCompleting(true);
    setNotice(null);
    try {
      await updateCampusOrderStatus(activeOrder.id, 'delivered');
      setNotice(`Order #${activeOrder.id.slice(-6).toUpperCase()} delivered! Earned ${formatPrice(fee)}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not confirm delivery. Please try again.');
    } finally {
      setIsCompleting(false);
    }
  };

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
    Number(activeOrder.totalAmount ?? activeOrder.total ?? 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Active Campus Route</Text>
        <View style={styles.etaBadge}>
          <Ionicons name="location-outline" size={14} color={UOG_THEME.green} />
          <Text style={styles.etaText}>
            {activeOrder.campus ? `${activeOrder.campus} Campus` : 'Active'}
          </Text>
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
              <Text style={styles.routeDist}>
                {sharingLocation
                  ? `Live location shared${liveEta ? ` · ETA ${liveEta}` : ''} · ${currentLocation?.coords.latitude.toFixed(5)}, ${currentLocation?.coords.longitude.toFixed(5)}`
                  : trackingError || 'Waiting for GPS location'}
              </Text>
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

        <TouchableOpacity style={styles.directionsBtn} onPress={() => void openDirections()}>
          <Ionicons name="navigate-outline" size={18} color="#FFFFFF" />
          <Text style={styles.directionsText}>Open directions</Text>
        </TouchableOpacity>

        {/* Customer Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Customer & Dropoff</Text>
          <Text style={styles.customerName}>
            {activeOrder.user?.name || 'Student'} • {activeOrder.user?.phone || ''}
          </Text>
          <Text style={styles.addrText}>
            {activeOrder.deliveryAddr ||
              `${activeOrder.campus || 'Tewodros'} Campus, ${activeOrder.dormBlock || 'Block'} Room ${activeOrder.dormRoom || ''}`}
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
          onComplete={handleCompleteDelivery}
          disabled={isCompleting}
          label={isCompleting ? 'Confirming delivery…' : 'Slide to Complete Delivery'}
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
  directionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.green,
    paddingVertical: 12,
    borderRadius: 12,
  },
  directionsText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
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
