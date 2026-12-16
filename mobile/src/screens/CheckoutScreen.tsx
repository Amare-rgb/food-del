import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { authService } from '../services/auth.service';
import { UOG_THEME } from '../data/campusData';
import { formatPrice } from '../utils/format';
import { COLORS, SIZES, FONTS } from '../utils/theme';
import { sellerService } from '../services/seller.service';
import type { DeliveryRegion } from '../types/types';

type PaymentMethod = 'chapa' | 'cash';

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    id: 'chapa',
    label: 'Pay Online (Chapa)',
    hint: 'Telebirr, CBE Birr & bank cards',
    icon: 'card-outline',
  },
  {
    id: 'cash',
    label: 'Cash on Delivery',
    hint: 'Pay cash when your food arrives',
    icon: 'cash-outline',
  },
];

const DEFAULT_LAT = 12.603;
const DEFAULT_LNG = 37.4521;

const normalizeEthPhone = (raw: string): string | null => {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('2519') && digits.length === 12) return '0' + digits.slice(3);
  if (digits.startsWith('2517') && digits.length === 12) return '0' + digits.slice(3);
  if (digits.length === 9 && (digits.startsWith('9') || digits.startsWith('7'))) {
    return '0' + digits;
  }
  if (digits.length === 10 && (digits.startsWith('09') || digits.startsWith('07'))) {
    return digits;
  }
  return null;
};

const CheckoutScreen = ({ navigation }: any) => {
  const {
    placeOrder,
    cart,
    cartTotal,
    user,
    token,
    campus,
    dormBlock,
    dormRoom,
    products,
    sellers,
  } = useApp();

  const firstProduct = cart[0]
    ? products.find((p) => p.id === cart[0].foodId)
    : undefined;
  const cartSeller = firstProduct
    ? sellers.find((s) => s.id === firstProduct.sellerId)
    : undefined;
  const [deliveryRegions, setDeliveryRegions] = useState<DeliveryRegion[]>([]);
  const [deliveryRegionsLoading, setDeliveryRegionsLoading] = useState(false);
  const [deliveryRegionsError, setDeliveryRegionsError] = useState<string | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [regionDropdownOpen, setRegionDropdownOpen] = useState(false);
  const selectedRegion = deliveryRegions.find((region) => region.id === selectedRegionId);

  const initialBlock = [dormBlock, dormRoom ? `Room ${dormRoom}` : '']
    .filter(Boolean)
    .join(', ');

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [telegram, setTelegram] = useState('');
  const [block, setBlock] = useState(initialBlock);
  const [otherPlace, setOtherPlace] = useState('');
  const [notes, setNotes] = useState('');
  const [payment, setPayment] = useState<PaymentMethod>('chapa');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const computedDelivery = cart.length > 0 ? Number(selectedRegion?.deliveryFee ?? 0) : 0;
  const computedTotal = cartTotal + computedDelivery;

  useEffect(() => {
    let active = true;
    if (!cartSeller?.id) {
      setDeliveryRegions([]);
      setSelectedRegionId('');
      setDeliveryRegionsError(null);
      return () => { active = false; };
    }

    setDeliveryRegionsLoading(true);
    setDeliveryRegions([]);
    setSelectedRegionId('');
    setDeliveryRegionsError(null);
    sellerService
      .getDeliveryRegions(cartSeller.id)
      .then(({ data }) => {
        if (!active) return;
        setDeliveryRegions(data);
        setSelectedRegionId((current) =>
          data.some((region) => region.id === current)
            ? current
            : data[0]?.id || ''
        );
      })
      .catch((error: any) => {
        if (active) {
          setDeliveryRegions([]);
          setSelectedRegionId('');
          setDeliveryRegionsError(
            error?.response?.data?.message || error?.message || 'Could not load delivery places.'
          );
        }
      })
      .finally(() => {
        if (active) setDeliveryRegionsLoading(false);
      });

    return () => { active = false; };
  }, [cartSeller?.id]);

  const formattedDropoff = useMemo(
    () =>
      [
        selectedRegion?.name || '',
        block.trim(),
        otherPlace.trim(),
      ]
        .filter(Boolean)
        .join(' • '),
    [selectedRegion?.name, block, otherPlace]
  );

  const handlePlaceOrder = async () => {
    setErrorMsg(null);

    if (deliveryRegionsLoading) {
      return Alert.alert('Loading Delivery Places', 'Please wait while we load this seller’s delivery places.');
    }
    if (!user || !token) {
      return Alert.alert('Sign In Needed', 'Please sign in first to send your order.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => navigation.navigate('Login') },
      ]);
    }
    if (cart.length === 0) {
      const msg = 'Your cart is empty.';
      setErrorMsg(msg);
      return Alert.alert('Empty Cart', msg);
    }
    if (fullName.trim().length < 2) {
      const msg = 'Please write your full name.';
      setErrorMsg(msg);
      return Alert.alert('Name Required', msg);
    }
    const normalizedPhone = normalizeEthPhone(phone);
    if (!normalizedPhone) {
      const msg =
        'Please enter a valid Ethiopian phone number (e.g. 0912345678 or +251912345678).';
      setErrorMsg(msg);
      return Alert.alert('Phone Required', msg);
    }
    if (!selectedRegion) {
      const msg = deliveryRegions.length
        ? 'Please select a delivery place.'
        : 'This seller has no delivery places available yet.';
      setErrorMsg(msg);
      return Alert.alert('Delivery Place Required', msg);
    }

    const cleanTelegram = telegram.trim().replace(/^@+/, '');
    const formattedNotes = [
      `Student: ${fullName.trim()}`,
      `Phone: ${normalizedPhone}`,
      cleanTelegram ? `Telegram: @${cleanTelegram}` : '',
      notes.trim(),
    ]
      .filter(Boolean)
      .join(' | ');

    setLoading(true);
    try {
      authService
        .updateProfile({
          name: fullName.trim(),
          phone: normalizedPhone,
          campus: cartSeller?.campus || String(campus || user?.campus || ''),
          ...(block.trim() ? { dormBlock: block.trim() } : {}),
        })
        .catch(() => {});

      const created = await placeOrder({
        paymentMethod: payment,
        deliveryAddress: {
          street: [block.trim(), otherPlace.trim()].filter(Boolean).join(' • '),
          city: `${cartSeller?.campus || campus || user?.campus || ''} Campus, Gondar`,
          phone: normalizedPhone,
          address: formattedDropoff,
        },
        deliveryLat: DEFAULT_LAT,
        deliveryLng: DEFAULT_LNG,
        deliveryAddr: formattedDropoff,
        deliveryCampus: selectedRegion.name,
        deliveryRegionId: selectedRegion.id,
        notes: formattedNotes || undefined,
      });

      const order: any = created;
      const orderId: string =
        order?.id ||
        order?._id ||
        order?.data?.id ||
        order?.data?._id ||
        order?.order?.id ||
        '';

      const orderTotal: number =
        order?.totalAmount ??
        order?.total ??
        order?.data?.totalAmount ??
        computedTotal;

      if (!orderId) {
        throw new Error('Order created, but order ID is missing.');
      }

      if (payment === 'chapa') {
        navigation.replace('ChapaPayment', { orderId, total: orderTotal });
      } else {
        navigation.replace('OrderSuccess', {
          orderId,
          total: orderTotal,
          method: 'cash',
        });
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        Alert.alert(
          'Session Expired',
          'Please sign in again to complete your order.',
          [{ text: 'Sign In', onPress: () => navigation.navigate('Login') }]
        );
        return;
      }
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Could not send order. Please try again.';
      setErrorMsg(message);
      Alert.alert('Order Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ─── Top Bar ─── */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.headerTitle}>Student Checkout</Text>
            <Text style={styles.headerSub}>
              Fill in your details so we find you fast on campus
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* ─── 1. Student Details ─── */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your Details</Text>

            <Text style={styles.label}>Full Name *</Text>
            <View style={styles.inputRow}>
              <Ionicons name="person-outline" size={18} color={UOG_THEME.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Write your full name"
                placeholderTextColor={UOG_THEME.textMuted}
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                editable={!loading}
              />
            </View>

            <Text style={styles.label}>Phone Number * (Required)</Text>
            <View style={styles.inputRow}>
              <Ionicons name="call-outline" size={18} color={UOG_THEME.green} />
              <TextInput
                style={styles.input}
                placeholder="0912 345 678"
                placeholderTextColor={UOG_THEME.textMuted}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                editable={!loading}
              />
            </View>
            <Text style={styles.helperText}>
              We call this number when your rider reaches your spot.
            </Text>

            <Text style={styles.label}>Telegram Username (Optional)</Text>
            <View style={styles.inputRow}>
              <Ionicons name="paper-plane-outline" size={18} color="#0284C7" />
              <Text style={styles.atPrefix}>@</Text>
              <TextInput
                style={[styles.input, { marginLeft: 2 }]}
                placeholder="username (optional)"
                placeholderTextColor={UOG_THEME.textMuted}
                value={telegram.replace(/^@+/, '')}
                onChangeText={(t) => setTelegram(t.replace(/\s+/g, ''))}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </View>
          </View>

          {/* ─── 2. Delivery Place ─── */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivery Place</Text>
            <Text style={styles.helperText}>
              {cartSeller?.businessName
                ? `Places served by ${cartSeller.businessName}`
                : 'Choose a place served by this seller'}
            </Text>

            <Text style={styles.label}>Delivery region or specific place *</Text>
            <TouchableOpacity
              style={styles.dropdownBtn}
              onPress={() => setRegionDropdownOpen((prev) => !prev)}
              disabled={loading || deliveryRegionsLoading || deliveryRegions.length === 0}
              activeOpacity={0.85}
            >
              <Ionicons name="location-outline" size={18} color={UOG_THEME.green} />
              <Text style={styles.dropdownText}>
                {deliveryRegionsLoading
                  ? 'Loading delivery places…'
                  : selectedRegion
                    ? `${selectedRegion.name} · ${formatPrice(selectedRegion.deliveryFee)}`
                    : 'No delivery places available'}
              </Text>
              <Ionicons
                name={regionDropdownOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={UOG_THEME.textMuted}
              />
            </TouchableOpacity>

            {regionDropdownOpen ? (
              <View style={styles.dropdownMenu}>
                {deliveryRegions.map((region, idx) => {
                  const active = selectedRegionId === region.id;
                  return (
                    <TouchableOpacity
                      key={region.id}
                      style={[
                        styles.dropdownItem,
                        idx > 0 && styles.dropdownItemBorder,
                        active && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        setSelectedRegionId(region.id);
                        setRegionDropdownOpen(false);
                      }}
                      activeOpacity={0.85}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.dropdownItemText, active && styles.dropdownItemTextActive]}>
                          {region.name} · {formatPrice(region.deliveryFee)}
                        </Text>
                        {region.description ? <Text style={styles.helperText}>{region.description}</Text> : null}
                      </View>
                      {active ? (
                        <Ionicons
                          name="checkmark"
                          size={18}
                          color={UOG_THEME.green}
                        />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
            {deliveryRegionsError ? <Text style={[styles.helperText, { color: '#B91C1C' }]}>{deliveryRegionsError}</Text> : null}
            {!deliveryRegionsLoading && !deliveryRegions.length && !deliveryRegionsError ? (
              <Text style={styles.helperText}>Ask the seller or admin to add delivery places before ordering.</Text>
            ) : null}

            <Text style={styles.label}>Block / Dorm Room</Text>
            <View style={styles.inputRow}>
              <Ionicons name="business-outline" size={18} color={UOG_THEME.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Write block or room (e.g. Block 14)"
                placeholderTextColor={UOG_THEME.textMuted}
                value={block}
                onChangeText={setBlock}
                editable={!loading}
              />
            </View>

            <Text style={styles.label}>Other Place</Text>
            <View style={styles.inputRow}>
              <Ionicons name="location-outline" size={18} color={UOG_THEME.green} />
              <TextInput
                style={styles.input}
                placeholder="Write exact place by hand"
                placeholderTextColor={UOG_THEME.textMuted}
                value={otherPlace}
                onChangeText={setOtherPlace}
                editable={!loading}
              />
            </View>

            <View style={styles.previewBox}>
              <Ionicons name="navigate-circle" size={18} color={UOG_THEME.green} />
              <Text style={styles.previewText} numberOfLines={2}>
                Deliver to: {formattedDropoff || 'Select a delivery place'}
              </Text>
            </View>
          </View>

          {/* ─── 3. Delivery Note ─── */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Extra Note (Optional)</Text>
            <TextInput
              style={styles.notesInput}
              placeholder="Write any extra note..."
              placeholderTextColor={UOG_THEME.textMuted}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={2}
              editable={!loading}
            />
          </View>

          {/* ─── 4. Payment Method ─── */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>How to Pay</Text>
            <View style={{ gap: 10, marginTop: 6 }}>
              {PAYMENT_METHODS.map((method) => {
                const selected = payment === method.id;
                return (
                  <TouchableOpacity
                    key={method.id}
                    style={[
                      styles.paymentOption,
                      selected && styles.paymentSelected,
                    ]}
                    onPress={() => setPayment(method.id)}
                    disabled={loading}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name={method.icon}
                      size={22}
                      color={selected ? UOG_THEME.green : UOG_THEME.textMuted}
                    />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text
                        style={[
                          styles.paymentText,
                          selected && styles.paymentTextSelected,
                        ]}
                      >
                        {method.label}
                      </Text>
                      <Text style={styles.paymentHint}>{method.hint}</Text>
                    </View>
                    {selected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color={UOG_THEME.green}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ─── 5. Order Summary ─── */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your Order ({cart.length})</Text>
            <View style={{ gap: 8, marginTop: 6 }}>
              {cart.map((item) => (
                <View key={item.foodId} style={styles.summaryRow}>
                  <Text style={styles.summaryQty}>{item.quantity}x</Text>
                  <Text style={styles.summaryName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.summaryVal}>
                    {formatPrice(item.price * item.quantity)}
                  </Text>
                </View>
              ))}
              <View style={styles.divider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Items Total</Text>
                <Text style={styles.summaryVal}>{formatPrice(cartTotal)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Delivery fee</Text>
                <Text style={styles.summaryVal}>{formatPrice(computedDelivery)}</Text>
              </View>
              <View style={[styles.summaryRow, { marginTop: 4 }]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalVal}>{formatPrice(computedTotal)}</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* ─── Sticky Bottom Checkout Bar ─── */}
        <View style={styles.footer}>
          <View>
            <Text style={styles.footerLabel}>Total to Pay</Text>
            <Text style={styles.footerPrice}>{formatPrice(computedTotal)}</Text>
          </View>
          <TouchableOpacity
            style={[styles.placeBtn, loading && { opacity: 0.65 }]}
            onPress={handlePlaceOrder}
            disabled={loading}
            activeOpacity={0.88}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons
                  name={payment === 'chapa' ? 'lock-closed' : 'checkmark-circle'}
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.placeBtnText}>
                  {payment === 'chapa' ? 'Pay with Chapa' : 'Place Order'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: UOG_THEME.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 19, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 1 },

  content: { padding: 16, gap: 14, paddingBottom: 28 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 12,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#B91C1C' },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: UOG_THEME.textDark,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: UOG_THEME.textDark,
    marginTop: 12,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UOG_THEME.background,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  atPrefix: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0284C7',
    marginLeft: 8,
  },
  input: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: UOG_THEME.textDark,
  },
  helperText: {
    fontSize: 11,
    color: UOG_THEME.textMuted,
    marginTop: 4,
  },

  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UOG_THEME.background,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  dropdownText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '700',
    color: UOG_THEME.textDark,
  },
  dropdownMenu: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownItemBorder: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  dropdownItemActive: {
    backgroundColor: UOG_THEME.greenLight,
  },
  dropdownItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: UOG_THEME.textDark,
  },
  dropdownItemTextActive: {
    color: UOG_THEME.green,
    fontWeight: '800',
  },

  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    marginTop: 12,
  },
  previewText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: UOG_THEME.green,
  },

  notesInput: {
    marginTop: 6,
    backgroundColor: UOG_THEME.background,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 68,
    fontSize: 14,
    color: UOG_THEME.textDark,
    textAlignVertical: 'top',
  },

  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: UOG_THEME.border,
    backgroundColor: UOG_THEME.background,
  },
  paymentSelected: {
    borderColor: UOG_THEME.green,
    backgroundColor: UOG_THEME.greenLight,
  },
  paymentText: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  paymentTextSelected: { color: UOG_THEME.green },
  paymentHint: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 2 },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryQty: {
    fontSize: 13,
    fontWeight: '800',
    color: UOG_THEME.green,
    width: 28,
  },
  summaryName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: UOG_THEME.textDark,
    marginRight: 8,
  },
  summaryLabel: { fontSize: 13, color: UOG_THEME.textMuted, fontWeight: '600' },
  summaryVal: { fontSize: 13, fontWeight: '700', color: UOG_THEME.textDark },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 4 },
  totalLabel: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark },
  totalVal: { fontSize: 17, fontWeight: '800', color: UOG_THEME.green },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.md,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: UOG_THEME.border,
  },
  footerLabel: { ...FONTS.small, color: COLORS.gray },
  footerPrice: { fontSize: 19, fontWeight: '800', color: UOG_THEME.green },
  placeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 14,
  },
  placeBtnText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
});

export default CheckoutScreen;
