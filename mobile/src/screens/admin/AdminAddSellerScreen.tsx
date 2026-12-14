import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import {
  isSellerVisible,
  SELLER_CATEGORIES,
  UOG_CAMPUSES,
  UOG_THEME,
} from '../../data/campusData';
import type { UoGCampus } from '../../types/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DELIVERY_FEE_OPTIONS = [10, 15, 20, 25];
const SUBSCRIPTION_OPTIONS = [30, 60, 90];

const AdminAddSellerScreen = ({ navigation }: any) => {
  const { sellers, createSellerByAdmin } = useApp();

  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<string>(SELLER_CATEGORIES[0]);
  const [campus, setCampus] = useState<UoGCampus | string>(
    UOG_CAMPUSES[0]?.id || 'Tewodros'
  );
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [landmark, setLandmark] = useState('');
  const [operatingHours, setOperatingHours] = useState('07:30 AM - 09:30 PM');
  const [description, setDescription] = useState('');
  const [deliveryFee, setDeliveryFee] = useState<number>(15);
  const [subscriptionDays, setSubscriptionDays] = useState<number>(30);
  const [publishNow, setPublishNow] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleCreateSeller = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!businessName.trim()) {
      return setErrorMsg('Store or Lounge Name is required.');
    }
    if (!ownerName.trim() || ownerName.trim().length < 2) {
      return setErrorMsg('Owner / Manager Name must be at least 2 characters.');
    }
    if (!EMAIL_RE.test(email.trim())) {
      return setErrorMsg('Please enter a valid seller login email address.');
    }
    if (password.length < 6) {
      return setErrorMsg('Initial password must be at least 6 characters.');
    }
    if (!phone.trim() || phone.trim().length < 9) {
      return setErrorMsg('Please enter a valid phone number.');
    }

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const created = await createSellerByAdmin({
        businessName,
        category,
        campus,
        ownerName,
        email: normalizedEmail,
        password,
        phone,
        landmark,
        operatingHours,
        description,
        deliveryFee,
        subscriptionDays,
        isApproved: publishNow,
      });

      setBusinessName('');
      setOwnerName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setLandmark('');
      setDescription('');
      setSuccessMsg(
        `Added Seller "${created.businessName}" (${created.campus} Campus) • Login: ${normalizedEmail} (${created.isApproved ? 'Published' : 'Pending Approval'}).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not create seller account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => navigation.openDrawer?.()}
        >
          <Ionicons name="menu" size={24} color={UOG_THEME.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Campus Seller</Text>
        <TouchableOpacity
          style={styles.listLinkBtn}
          onPress={() => navigation.navigate('AdminSellers')}
        >
          <Text style={styles.listLinkText}>All</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.infoBanner}>
            <Ionicons name="shield-checkmark" size={20} color={UOG_THEME.green} />
            <Text style={styles.infoBannerText}>
              Admin-only creation: Sellers cannot self-register from the public app.
            </Text>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {successMsg ? (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={18} color={UOG_THEME.openText} />
              <Text style={styles.successText}>{successMsg}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.sectionTag}>STORE DETAILS</Text>

            <Text style={styles.label}>Lounge / Shop Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Tewodros Main Lounge"
              placeholderTextColor={UOG_THEME.textMuted}
              value={businessName}
              onChangeText={setBusinessName}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chipsWrap}>
              {SELLER_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Campus Location</Text>
            <View style={styles.chipsWrap}>
              {UOG_CAMPUSES.map((c) => {
                const active = campus === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCampus(c.id)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {c.id}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Landmark (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Beside Main Library"
              placeholderTextColor={UOG_THEME.textMuted}
              value={landmark}
              onChangeText={setLandmark}
            />

            <Text style={styles.label}>Operating Hours</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 07:30 AM - 09:30 PM"
              placeholderTextColor={UOG_THEME.textMuted}
              value={operatingHours}
              onChangeText={setOperatingHours}
            />

            <Text style={styles.label}>Description (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Brief overview of meals, drinks, or items"
              placeholderTextColor={UOG_THEME.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
            />

            <Text style={[styles.sectionTag, { marginTop: 14 }]}>
              SELLER ACCOUNT CREDENTIALS
            </Text>

            <Text style={styles.label}>Owner / Manager Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Abebe Bikila"
              placeholderTextColor={UOG_THEME.textMuted}
              value={ownerName}
              onChangeText={setOwnerName}
            />

            <Text style={styles.label}>Seller Login Email *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. seller2@uogdelivery.local"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Initial Password *</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Minimum 6 characters"
                placeholderTextColor={UOG_THEME.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword((v) => !v)}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={UOG_THEME.textMuted}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Business Phone *</Text>
            <TextInput
              style={styles.input}
              placeholder="+251 9XX XXX XXX"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={[styles.sectionTag, { marginTop: 14 }]}>
              DELIVERY & SUBSCRIPTION
            </Text>

            <Text style={styles.label}>Delivery Fee</Text>
            <View style={styles.chipsWrap}>
              {DELIVERY_FEE_OPTIONS.map((fee) => {
                const active = deliveryFee === fee;
                return (
                  <TouchableOpacity
                    key={fee}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDeliveryFee(fee)}
                  >
                    <PriceText
                      amount={fee}
                      style={[styles.chipText, active && styles.chipTextActive]}
                      currencyStyle={active ? { color: '#FFFFFF' } : undefined}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Initial Subscription Validity</Text>
            <View style={styles.chipsWrap}>
              {SUBSCRIPTION_OPTIONS.map((days) => {
                const active = subscriptionDays === days;
                return (
                  <TouchableOpacity
                    key={days}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setSubscriptionDays(days)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {days} Days
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Publish Store Immediately</Text>
                <Text style={styles.switchSub}>
                  Marks seller as Admin Approved & visible to students right away
                </Text>
              </View>
              <Switch
                value={publishNow}
                onValueChange={setPublishNow}
                trackColor={{ false: '#D1D5DB', true: '#A7F3D0' }}
                thumbColor={publishNow ? UOG_THEME.green : '#9CA3AF'}
              />
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleCreateSeller}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="storefront" size={18} color="#FFFFFF" />
                  <Text style={styles.submitText}>Create Seller Account</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.listHeaderRow}>
            <Text style={styles.sectionTitle}>Campus Sellers ({sellers.length})</Text>
            <TouchableOpacity onPress={() => navigation.navigate('AdminSellers')}>
              <Text style={styles.manageAllText}>Manage All →</Text>
            </TouchableOpacity>
          </View>

          {sellers.slice(0, 6).map((s) => {
            const live = isSellerVisible(s);
            return (
              <View key={s.id} style={styles.sellerCard}>
                <View style={styles.sellerAvatar}>
                  <Ionicons name="storefront-outline" size={20} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sellerName}>{s.businessName}</Text>
                  <Text style={styles.sellerMeta}>
                    {s.category} • {s.campus} • {s.phone}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusTag,
                    {
                      backgroundColor: live
                        ? UOG_THEME.openBg
                        : s.isApproved
                        ? UOG_THEME.closedBg
                        : UOG_THEME.goldLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusTagText,
                      {
                        color: live
                          ? UOG_THEME.openText
                          : s.isApproved
                          ? UOG_THEME.closedText
                          : '#B45309',
                      },
                    ]}
                  >
                    {live ? 'LIVE' : s.isApproved ? 'EXPIRED' : 'PENDING'}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </KeyboardAvoidingView>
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
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  listLinkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: UOG_THEME.greenLight,
  },
  listLinkText: { fontSize: 12, fontWeight: '800', color: UOG_THEME.green },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: UOG_THEME.greenLight,
    borderRadius: 14,
    padding: 12,
  },
  infoBannerText: { flex: 1, fontSize: 12, fontWeight: '600', color: UOG_THEME.green },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 12,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#B91C1C' },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.openBg,
    padding: 12,
    borderRadius: 12,
  },
  successText: { flex: 1, fontSize: 13, fontWeight: '700', color: UOG_THEME.openText },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    gap: 6,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTag: {
    fontSize: 11,
    fontWeight: '800',
    color: UOG_THEME.green,
    letterSpacing: 0.6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: UOG_THEME.textDark,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: UOG_THEME.textDark,
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: UOG_THEME.background,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  chipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  chipText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textDark },
  chipTextActive: { color: '#FFFFFF' },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: UOG_THEME.textDark,
  },
  eyeBtn: { paddingHorizontal: 12 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: UOG_THEME.border,
  },
  switchTitle: { fontSize: 13, fontWeight: '700', color: UOG_THEME.textDark },
  switchSub: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 2 },
  submitBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.green,
    paddingVertical: 14,
    borderRadius: 14,
  },
  submitText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: UOG_THEME.textDark },
  manageAllText: { fontSize: 13, fontWeight: '700', color: UOG_THEME.green },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 13,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  sellerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sellerName: { fontSize: 14, fontWeight: '800', color: UOG_THEME.textDark },
  sellerMeta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  statusTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusTagText: { fontSize: 10, fontWeight: '800' },
});

export default AdminAddSellerScreen;
