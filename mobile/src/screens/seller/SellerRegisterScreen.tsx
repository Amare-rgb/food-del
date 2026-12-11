import React, { useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';

import { useApp } from '../../context/AppContext';
import {
  SELLER_CATEGORIES,
  UOG_CAMPUSES,
  UOG_THEME,
} from '../../data/campusData';
import type { SellerProfile, UoGCampus } from '../../types/types';

const SellerRegisterScreen = ({ navigation }: any) => {
  const { user, campus: userCampus, registerSeller } = useApp();

  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<string>(SELLER_CATEGORIES[0]);
  const [campus, setCampus] = useState<UoGCampus | string>(
    userCampus || 'Tewodros'
  );
  const [phone, setPhone] = useState(user?.phone || '');
  const [licenseFile, setLicenseFile] = useState<{
    name: string;
    uri: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedProfile, setSubmittedProfile] =
    useState<SellerProfile | null>(null);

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
    if (!businessName.trim()) {
      return setErrorMsg('Please enter your Lounge or Shop business name.');
    }
    if (!phone.trim() || phone.trim().length < 9) {
      return setErrorMsg('Please enter a valid contact phone number.');
    }

    setSubmitting(true);
    try {
      const created = await registerSeller({
        businessName,
        category,
        campus,
        phone,
        licenseUrl: licenseFile?.uri || 'pending-license-verification',
      });
      setSubmittedProfile(created);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit seller application.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedProfile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.successContainer}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <Ionicons name="time-outline" size={38} color="#B45309" />
            </View>
            <Text style={styles.successTitle}>Application Submitted!</Text>
            <Text style={styles.successSub}>
              {submittedProfile.businessName} ({submittedProfile.category}) on{' '}
              {submittedProfile.campus} Campus has been submitted with{' '}
              <Text style={{ fontWeight: '700' }}>isApproved: false</Text>.
            </Text>
            <Text style={styles.successNote}>
              An Admin will verify your license and activate your monthly subscription before your lounge appears on the UoG Home feed.
            </Text>
            <TouchableOpacity
              style={styles.doneBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.85}
            >
              <Text style={styles.doneBtnText}>Back to Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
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
        <Text style={styles.headerTitle}>Become a Campus Seller</Text>
        <View style={{ width: 38 }} />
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
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Ionicons name="storefront" size={24} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Partner with UoG Delivery</Text>
              <Text style={styles.heroSub}>
                Reach students across Tewodros, Maraki, Atse Fasil & GC campuses.
              </Text>
            </View>
          </View>

          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.label}>Business / Lounge Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Tewodros Student Lounge"
              placeholderTextColor={UOG_THEME.textMuted}
              value={businessName}
              onChangeText={setBusinessName}
            />

            <Text style={styles.label}>Business Category</Text>
            <View style={styles.chipsWrap}>
              {SELLER_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCategory(cat)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>UoG Campus Location</Text>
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
                      {c.id}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="+251 9XX XXX XXX"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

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
                {licenseFile ? 'Tap to replace file' : 'Optional placeholder during review'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.9}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <React.Fragment>
                <Text style={styles.submitText}>Submit Seller Application</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </React.Fragment>
            )}
          </TouchableOpacity>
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
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: UOG_THEME.textDark },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: UOG_THEME.green,
    borderRadius: 16,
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
  heroSub: { fontSize: 12, color: '#E5E7EB', marginTop: 3 },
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
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: UOG_THEME.textDark,
    marginTop: 12,
    marginBottom: 8,
  },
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
  uploadBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: UOG_THEME.green,
    borderRadius: 14,
    padding: 18,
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

  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: UOG_THEME.goldLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  successTitle: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  successSub: {
    fontSize: 14,
    color: UOG_THEME.textDark,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  successNote: {
    fontSize: 13,
    color: UOG_THEME.textMuted,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 19,
  },
  doneBtn: {
    marginTop: 20,
    width: '100%',
    backgroundColor: UOG_THEME.green,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  doneBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});

export default SellerRegisterScreen;
