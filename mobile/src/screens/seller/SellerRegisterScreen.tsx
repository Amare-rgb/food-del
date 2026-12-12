import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import CustomerBottomBar from '../../components/CustomerBottomBar';
import {
  SELLER_CATEGORIES,
  UOG_CAMPUSES,
  UOG_THEME,
} from '../../data/campusData';
import type { SellerProfile, UoGCampus } from '../../types/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DELIVERY_TIME_OPTIONS = ['10-15 mins', '15-20 mins', '20-30 mins'];
const DELIVERY_FEE_OPTIONS = [10, 15, 20, 25];

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  'Lounge/Cafe': 'cafe-outline',
  Stationery: 'book-outline',
  'Mini-Shop': 'basket-outline',
  'Juice Bar': 'nutrition-outline',
};

const SellerRegisterScreen = ({ navigation }: any) => {
  const { user, campus: userCampus, registerSeller } = useApp();
  const existingProfile = user?.sellerProfile;

  const [editingExisting, setEditingExisting] = useState(true);
  const [ownerName, setOwnerName] = useState(
    existingProfile?.ownerName || user?.name || ''
  );
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [businessName, setBusinessName] = useState(
    existingProfile?.businessName || ''
  );
  const [category, setCategory] = useState<string>(
    existingProfile?.category || SELLER_CATEGORIES[0]
  );
  const [description, setDescription] = useState(
    existingProfile?.description || ''
  );
  const [campus, setCampus] = useState<UoGCampus | string>(
    existingProfile?.campus || userCampus || 'Tewodros'
  );
  const [landmark, setLandmark] = useState(existingProfile?.landmark || '');
  const [operatingHours, setOperatingHours] = useState(
    existingProfile?.operatingHours || '07:30 AM - 09:30 PM'
  );
  const [deliveryTime, setDeliveryTime] = useState(
    existingProfile?.deliveryTime || '15-20 mins'
  );
  const [deliveryFee, setDeliveryFee] = useState<number>(
    existingProfile?.deliveryFee ?? 15
  );
  const [phone, setPhone] = useState(
    existingProfile?.phone || user?.phone || ''
  );
  const [payoutPhone, setPayoutPhone] = useState(
    existingProfile?.payoutPhone || existingProfile?.phone || user?.phone || ''
  );
  const [imageUrl, setImageUrl] = useState(existingProfile?.imageUrl || '');
  const [plan, setPlan] = useState<'Monthly' | 'Quarterly'>(
    existingProfile?.subscriptionPlan || 'Monthly'
  );
  const [licenseFile, setLicenseFile] = useState<{
    name: string;
    uri: string;
  } | null>(
    existingProfile?.licenseUrl &&
      existingProfile.licenseUrl !== 'pending-license-verification'
      ? { name: 'Uploaded Campus Permit', uri: existingProfile.licenseUrl }
      : null
  );
  const [agreedTerms, setAgreedTerms] = useState(Boolean(existingProfile));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedProfile, setSubmittedProfile] =
    useState<SellerProfile | null>(null);

  const completionPercent = useMemo(() => {
    let score = 0;
    if (ownerName.trim()) score += 1;
    if (EMAIL_RE.test(email.trim()) && password.length >= 6) score += 1;
    if (businessName.trim()) score += 1;
    if (description.trim()) score += 1;
    if (phone.trim().length >= 9 && agreedTerms) score += 1;
    return Math.round((score / 5) * 100);
  }, [ownerName, email, password, businessName, description, phone, agreedTerms]);

  const pickLogo = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        return setErrorMsg('Media permission denied. You can paste a store image URL below.');
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 10],
        quality: 0.75,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setImageUrl(res.assets[0].uri);
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg('Could not open image gallery.');
    }
  };

  const pickLicense = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (!result.canceled && result.assets?.[0]) {
        setLicenseFile({
          name: result.assets[0].name || 'business-license.pdf',
          uri: result.assets[0].uri,
        });
      }
    } catch {
      setErrorMsg('Could not open file picker. You can still submit without a file.');
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!ownerName.trim()) {
      return setErrorMsg('Please enter the owner or manager full name.');
    }
    if (!EMAIL_RE.test(email.trim())) {
      return setErrorMsg('Please enter a valid seller login email address.');
    }
    if (password.length < 6) {
      return setErrorMsg('Account password must be at least 6 characters.');
    }
    if (!businessName.trim()) {
      return setErrorMsg('Please enter your Lounge or Shop business name.');
    }
    if (!description.trim() || description.trim().length < 10) {
      return setErrorMsg('Please describe your menu or items (at least 10 characters).');
    }
    if (!phone.trim() || phone.trim().length < 9) {
      return setErrorMsg('Please enter a valid business phone number.');
    }
    if (!agreedTerms) {
      return setErrorMsg('Please agree to the UoG Campus Seller terms before submitting.');
    }

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      await registerSeller({
        ownerName,
        email: normalizedEmail,
        password,
        businessName,
        category,
        campus,
        landmark,
        operatingHours,
        phone,
        payoutPhone: payoutPhone.trim() || phone.trim(),
        description,
        imageUrl,
        deliveryTime,
        deliveryFee,
        subscriptionPlan: plan,
        licenseUrl: licenseFile?.uri || 'pending-license-verification',
      });

      const loginParams = {
        prefillEmail: normalizedEmail,
        registeredSeller: true,
        notice: `${businessName.trim()} seller account created! Sign in to open your Seller Dashboard.`,
      };
      if (typeof navigation.replace === 'function') {
        navigation.replace('Login', loginParams);
      } else {
        navigation.navigate('Login', loginParams);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit seller application.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeReviewProfile = submittedProfile || (!editingExisting ? existingProfile : null);

  if (activeReviewProfile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Seller Application</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView contentContainerStyle={styles.reviewScroll}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <Ionicons
                name={
                  activeReviewProfile.isApproved
                    ? 'checkmark-circle'
                    : 'hourglass-outline'
                }
                size={36}
                color={activeReviewProfile.isApproved ? UOG_THEME.green : '#B45309'}
              />
            </View>

            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: activeReviewProfile.isApproved
                    ? UOG_THEME.openBg
                    : UOG_THEME.goldLight,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  {
                    color: activeReviewProfile.isApproved
                      ? UOG_THEME.openText
                      : '#B45309',
                  },
                ]}
              >
                {activeReviewProfile.isApproved
                  ? 'Approved & Live'
                  : 'Pending Admin Approval'}
              </Text>
            </View>

            <Text style={styles.successTitle}>
              {submittedProfile ? 'Application Submitted!' : activeReviewProfile.businessName}
            </Text>
            <Text style={styles.successSub}>
              {activeReviewProfile.businessName} ({activeReviewProfile.category}) at{' '}
              {activeReviewProfile.campus} Campus
              {activeReviewProfile.landmark ? ` • ${activeReviewProfile.landmark}` : ''}.
            </Text>

            {/* ─── Approval Timeline ─── */}
            <View style={styles.timelineBox}>
              <View style={styles.timelineStep}>
                <Ionicons name="checkmark-circle" size={18} color={UOG_THEME.green} />
                <Text style={styles.timelineTextDone}>1. Store profile submitted</Text>
              </View>
              <View style={styles.timelineStep}>
                <Ionicons
                  name={activeReviewProfile.isApproved ? 'checkmark-circle' : 'ellipse-outline'}
                  size={18}
                  color={activeReviewProfile.isApproved ? UOG_THEME.green : '#B45309'}
                />
                <Text style={styles.timelineText}>
                  2. Admin verifies permit & campus details
                </Text>
              </View>
              <View style={styles.timelineStep}>
                <Ionicons
                  name={activeReviewProfile.isApproved ? 'checkmark-circle' : 'ellipse-outline'}
                  size={18}
                  color={activeReviewProfile.isApproved ? UOG_THEME.green : UOG_THEME.textMuted}
                />
                <Text style={styles.timelineText}>
                  3. Plan activated & storefront published on Home
                </Text>
              </View>
            </View>

            <View style={styles.summaryRows}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryKey}>Delivery</Text>
                <Text style={styles.summaryVal}>
                  {activeReviewProfile.deliveryTime || '15-20 mins'} •{' '}
                  <PriceText
                    amount={activeReviewProfile.deliveryFee ?? 15}
                    style={styles.summaryVal}
                  />
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryKey}>Hours</Text>
                <Text style={styles.summaryVal}>
                  {activeReviewProfile.operatingHours || '07:30 AM - 09:30 PM'}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryKey}>Selected Plan</Text>
                <Text style={styles.summaryVal}>
                  {activeReviewProfile.subscriptionPlan || 'Monthly'}
                </Text>
              </View>
            </View>

            {!activeReviewProfile.isApproved && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  setSubmittedProfile(null);
                  setEditingExisting(true);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="create-outline" size={18} color={UOG_THEME.green} />
                <Text style={styles.secondaryBtnText}>Edit Application Details</Text>
              </TouchableOpacity>
            )}

            {!user && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => navigation.navigate('Login')}
                activeOpacity={0.85}
              >
                <Ionicons name="log-in-outline" size={18} color={UOG_THEME.green} />
                <Text style={styles.secondaryBtnText}>Sign In / Create Account</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.doneBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.85}
            >
              <Text style={styles.doneBtnText}>Back to Profile</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        <CustomerBottomBar activeTab="Profile" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Become a Campus Seller</Text>
          <Text style={styles.headerProgress}>{completionPercent}% completed</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${completionPercent}%` }]} />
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
          {/* ─── Partner Hero Card ─── */}
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Ionicons name="storefront" size={24} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Launch on UoG Campus Delivery</Text>
              <Text style={styles.heroSub}>
                Receive instant dorm orders from Tewodros, Maraki & Atse Fasil students with Chapa or cash settlement.
              </Text>
            </View>
          </View>

          {existingProfile && !submittedProfile ? (
            <TouchableOpacity
              style={styles.pendingBanner}
              onPress={() => setEditingExisting(false)}
              activeOpacity={0.85}
            >
              <Ionicons name="hourglass-outline" size={18} color="#B45309" />
              <Text style={styles.pendingBannerText}>
                Existing application for {existingProfile.businessName} (
                {existingProfile.isApproved ? 'Approved' : 'Pending Review'}) • Tap to view status
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#B45309" />
            </TouchableOpacity>
          ) : null}

          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* ─── Section 1: Storefront Identity ─── */}
          <View style={styles.card}>
            <Text style={styles.sectionTag}>1. STOREFRONT IDENTITY</Text>

            <Text style={styles.label}>Store Cover / Logo</Text>
            <TouchableOpacity style={styles.photoPicker} onPress={pickLogo} activeOpacity={0.85}>
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.photoPreview} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="camera-outline" size={26} color={UOG_THEME.green} />
                  <Text style={styles.photoHint}>Upload Lounge / Shop Cover Photo</Text>
                </View>
              )}
            </TouchableOpacity>
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              placeholder="Or paste photo URL (https://...)"
              placeholderTextColor={UOG_THEME.textMuted}
              value={imageUrl}
              onChangeText={setImageUrl}
              autoCapitalize="none"
            />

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
              placeholder="e.g. lounge@uog.edu.et"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Account Password *</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Min 6 characters"
                placeholderTextColor={UOG_THEME.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={UOG_THEME.textMuted}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Business / Lounge Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Tewodros Student Lounge"
              placeholderTextColor={UOG_THEME.textMuted}
              value={businessName}
              onChangeText={setBusinessName}
            />

            <Text style={styles.label}>Store Category *</Text>
            <View style={styles.catGrid}>
              {SELLER_CATEGORIES.map((cat) => {
                const active = category === cat;
                const icon = CATEGORY_ICONS[cat] || 'storefront-outline';
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catCard, active && styles.catCardActive]}
                    onPress={() => setCategory(cat)}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name={icon}
                      size={18}
                      color={active ? '#FFFFFF' : UOG_THEME.green}
                    />
                    <Text style={[styles.catText, active && styles.catTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Store Specialty / Description *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="What do you serve or sell? e.g. Hot fasting combos, macchiato, snacks & fresh juice"
              placeholderTextColor={UOG_THEME.textMuted}
              multiline
              numberOfLines={3}
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {/* ─── Section 2: Campus Location & Delivery ─── */}
          <View style={styles.card}>
            <Text style={styles.sectionTag}>2. CAMPUS LOCATION & DELIVERY</Text>

            <Text style={styles.label}>UoG Campus *</Text>
            <View style={styles.chipsWrap}>
              {UOG_CAMPUSES.map((c) => {
                const active = campus === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCampus(c.id)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Campus Building / Landmark</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Beside Main Library / Dorm Block 14"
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

            <Text style={styles.label}>Estimated Prep & Delivery Time</Text>
            <View style={styles.chipsWrap}>
              {DELIVERY_TIME_OPTIONS.map((t) => {
                const active = deliveryTime === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDeliveryTime(t)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Campus Delivery Fee</Text>
            <View style={styles.chipsWrap}>
              {DELIVERY_FEE_OPTIONS.map((fee) => {
                const active = deliveryFee === fee;
                return (
                  <TouchableOpacity
                    key={fee}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDeliveryFee(fee)}
                    activeOpacity={0.85}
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
          </View>

          {/* ─── Section 3: Contact, Payout & Verification ─── */}
          <View style={styles.card}>
            <Text style={styles.sectionTag}>3. CONTACT, PAYOUT & VERIFICATION</Text>

            <Text style={styles.label}>Business Contact Phone *</Text>
            <TextInput
              style={styles.input}
              placeholder="+251 9XX XXX XXX"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <View style={styles.labelRow}>
              <Text style={[styles.label, { marginTop: 12 }]}>
                Telebirr / Chapa Payout Phone
              </Text>
              {phone.trim().length > 0 && payoutPhone !== phone && (
                <TouchableOpacity onPress={() => setPayoutPhone(phone)}>
                  <Text style={styles.copyLink}>Use business phone</Text>
                </TouchableOpacity>
              )}
            </View>
            <TextInput
              style={styles.input}
              placeholder="+251 9XX XXX XXX"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="phone-pad"
              value={payoutPhone}
              onChangeText={setPayoutPhone}
            />

            <Text style={styles.label}>Vendor Subscription Plan</Text>
            <View style={styles.planRow}>
              <TouchableOpacity
                style={[styles.planCard, plan === 'Monthly' && styles.planCardActive]}
                onPress={() => setPlan('Monthly')}
                activeOpacity={0.85}
              >
                <Text style={styles.planName}>Monthly</Text>
                <PriceText amount={500} style={styles.planPrice} />
                <Text style={styles.planSub}>30 days visibility</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.planCard, plan === 'Quarterly' && styles.planCardActive]}
                onPress={() => setPlan('Quarterly')}
                activeOpacity={0.85}
              >
                <View style={styles.saveTag}>
                  <Text style={styles.saveTagText}>SAVE 15%</Text>
                </View>
                <Text style={styles.planName}>Quarterly</Text>
                <PriceText amount={1275} style={styles.planPrice} />
                <Text style={styles.planSub}>90 days visibility</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Business License / UoG Agreement</Text>
            <TouchableOpacity
              style={styles.uploadBox}
              onPress={pickLicense}
              activeOpacity={0.8}
            >
              <Ionicons
                name={licenseFile ? 'document-attach' : 'cloud-upload-outline'}
                size={24}
                color={UOG_THEME.green}
              />
              <Text style={styles.uploadTitle}>
                {licenseFile
                  ? licenseFile.name
                  : 'Upload Campus Permit / License (PDF or Image)'}
              </Text>
              <Text style={styles.uploadHint}>
                {licenseFile
                  ? 'Tap to replace uploaded file'
                  : 'Speeds up Admin approval'}
              </Text>
            </TouchableOpacity>
            {licenseFile && (
              <TouchableOpacity
                style={styles.removeFileBtn}
                onPress={() => setLicenseFile(null)}
              >
                <Text style={styles.removeFileText}>Remove attached file</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.termsRow}
              onPress={() => setAgreedTerms((prev) => !prev)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={agreedTerms ? 'checkbox' : 'square-outline'}
                size={22}
                color={agreedTerms ? UOG_THEME.green : UOG_THEME.textMuted}
              />
              <Text style={styles.termsText}>
                I confirm the store information is accurate and agree to UoG Campus Delivery vendor food safety & order fulfillment standards.
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.9}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <React.Fragment>
                <Text style={styles.submitText}>
                  {existingProfile ? 'Update Seller Application' : 'Submit Seller Application'}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </React.Fragment>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
      <CustomerBottomBar activeTab="Profile" />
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
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark },
  headerProgress: { fontSize: 11, fontWeight: '700', color: UOG_THEME.green, marginTop: 1 },
  progressTrack: {
    height: 3,
    backgroundColor: '#E5E7EB',
    width: '100%',
  },
  progressFill: {
    height: '100%',
    backgroundColor: UOG_THEME.green,
  },
  content: { padding: 16, gap: 14, paddingBottom: 34 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: UOG_THEME.green,
    borderRadius: 18,
    padding: 16,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitle: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  heroSub: { fontSize: 12, color: '#E5E7EB', marginTop: 3, lineHeight: 17 },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.goldLight,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  pendingBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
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
    marginTop: 12,
    marginBottom: 7,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  copyLink: {
    fontSize: 12,
    fontWeight: '700',
    color: UOG_THEME.green,
    marginTop: 6,
  },
  photoPicker: {
    height: 130,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    backgroundColor: UOG_THEME.background,
  },
  photoPreview: { width: '100%', height: '100%' },
  photoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  photoHint: { fontSize: 13, fontWeight: '600', color: UOG_THEME.green },
  input: {
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: UOG_THEME.textDark,
    backgroundColor: UOG_THEME.background,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: UOG_THEME.background,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
    color: UOG_THEME.textDark,
  },
  textArea: { minHeight: 78, textAlignVertical: 'top' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    backgroundColor: '#FFFFFF',
  },
  catCardActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  catText: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textDark },
  catTextActive: { color: '#FFFFFF' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    backgroundColor: '#FFFFFF',
  },
  chipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  chipText: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textDark },
  chipTextActive: { color: '#FFFFFF' },
  planRow: { flexDirection: 'row', gap: 10 },
  planCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: UOG_THEME.border,
    backgroundColor: UOG_THEME.background,
    padding: 12,
    position: 'relative',
  },
  planCardActive: {
    borderColor: UOG_THEME.green,
    backgroundColor: UOG_THEME.greenLight,
  },
  saveTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: UOG_THEME.amber,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  saveTagText: { fontSize: 9, fontWeight: '800', color: '#FFFFFF' },
  planName: { fontSize: 13, fontWeight: '700', color: UOG_THEME.textDark },
  planPrice: { fontSize: 18, fontWeight: '800', color: UOG_THEME.green, marginTop: 4 },
  planSub: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 2 },
  uploadBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: UOG_THEME.green,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    backgroundColor: UOG_THEME.greenLight,
  },
  uploadTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: UOG_THEME.green,
    marginTop: 6,
    textAlign: 'center',
  },
  uploadHint: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 3 },
  removeFileBtn: { alignSelf: 'flex-end', marginTop: 6 },
  removeFileText: { fontSize: 12, fontWeight: '600', color: '#DC2626' },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  termsText: { flex: 1, fontSize: 12, color: UOG_THEME.textMuted, lineHeight: 18 },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.green,
    borderRadius: 16,
    paddingVertical: 15,
  },
  submitText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },

  reviewScroll: { padding: 16, paddingBottom: 34 },
  successCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  successIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: UOG_THEME.goldLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  statusPillText: { fontSize: 12, fontWeight: '800' },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: UOG_THEME.textDark,
    marginTop: 12,
    textAlign: 'center',
  },
  successSub: {
    fontSize: 13,
    color: UOG_THEME.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  timelineBox: {
    width: '100%',
    backgroundColor: UOG_THEME.background,
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginTop: 16,
  },
  timelineStep: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timelineTextDone: { fontSize: 13, fontWeight: '700', color: UOG_THEME.green },
  timelineText: { fontSize: 13, color: UOG_THEME.textDark, flex: 1 },
  summaryRows: {
    width: '100%',
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
    gap: 8,
  },
  summaryItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryKey: { fontSize: 12, color: UOG_THEME.textMuted, fontWeight: '600' },
  summaryVal: { fontSize: 13, color: UOG_THEME.textDark, fontWeight: '700' },
  secondaryBtn: {
    marginTop: 18,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: UOG_THEME.green,
    backgroundColor: UOG_THEME.greenLight,
    paddingVertical: 12,
    borderRadius: 14,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700', color: UOG_THEME.green },
  doneBtn: {
    marginTop: 10,
    width: '100%',
    backgroundColor: UOG_THEME.green,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  doneBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});

export default SellerRegisterScreen;
