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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import { UOG_CAMPUSES, UOG_THEME } from '../../data/campusData';
import type { UoGCampus } from '../../types/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AdminAddRiderScreen = ({ navigation }: any) => {
  const { riders, registerRider } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [staffOrStudentId, setStaffOrStudentId] = useState('');
  const [campus, setCampus] = useState<UoGCampus | string>('Tewodros');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleCreateRider = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!name.trim()) return setErrorMsg('Full Name is required.');
    if (!EMAIL_RE.test(email.trim())) {
      return setErrorMsg('Please enter a valid rider login email.');
    }
    if (!phone.trim() || phone.trim().length < 9) {
      return setErrorMsg('Please enter a valid phone number.');
    }
    if (!staffOrStudentId.trim()) {
      return setErrorMsg('Student or Staff ID is required.');
    }
    if (password.length < 6) {
      return setErrorMsg('Password must be at least 6 characters.');
    }

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const created = await registerRider({
        name,
        email: normalizedEmail,
        phone,
        staffOrStudentId,
        campus,
        password,
      });

      setName('');
      setEmail('');
      setPhone('');
      setStaffOrStudentId('');
      setPassword('');
      setSuccessMsg(
        `Registered Rider ${created.name} (${normalizedEmail}) on ${created.campus} Campus.`
      );
    } catch (e: any) {
      setErrorMsg(e?.response?.data?.message || e?.message || 'Failed to register rider.');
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
        <Text style={styles.headerTitle}>Register Campus Rider</Text>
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
          <View style={styles.infoBanner}>
            <Ionicons name="shield-checkmark" size={20} color={UOG_THEME.green} />
            <Text style={styles.infoBannerText}>
              Admin-only creation: Riders cannot self-register from the public app.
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
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Dawit Kebede"
              placeholderTextColor={UOG_THEME.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Rider Login Email</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. rider@uogdelivery.local"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="+251 9XX XXX XXX"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={styles.label}>Student / Staff ID</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. UOG/R/0512"
              placeholderTextColor={UOG_THEME.textMuted}
              autoCapitalize="characters"
              value={staffOrStudentId}
              onChangeText={setStaffOrStudentId}
            />

            <Text style={styles.label}>Assigned Campus</Text>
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

            <Text style={styles.label}>Initial Password</Text>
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

            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleCreateRider}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="person-add" size={18} color="#FFFFFF" />
                  <Text style={styles.submitText}>Create Rider Account</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>
            Registered Riders ({riders.length})
          </Text>

          {riders.map((r) => (
            <View key={r.id} style={styles.riderCard}>
              <View style={styles.riderAvatar}>
                <Ionicons name="bicycle" size={20} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.riderName}>{r.name}</Text>
                <Text style={styles.riderMeta}>
                  {r.staffOrStudentId || 'ID N/A'} • {r.campus || 'UoG'} • {r.phone}
                </Text>
              </View>
              <View style={styles.roleTag}>
                <Text style={styles.roleTagText}>RIDER</Text>
              </View>
            </View>
          ))}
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
  successText: { flex: 1, fontSize: 13, fontWeight: '600', color: UOG_THEME.openText },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: UOG_THEME.textDark,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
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
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: UOG_THEME.textDark,
  },
  eyeBtn: { paddingHorizontal: 12 },
  submitBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.green,
    paddingVertical: 14,
    borderRadius: 14,
  },
  submitText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: UOG_THEME.textDark,
    marginTop: 6,
  },
  riderCard: {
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
  riderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  riderName: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  riderMeta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  roleTag: {
    backgroundColor: UOG_THEME.goldLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  roleTagText: { fontSize: 10, fontWeight: '800', color: '#B45309' },
});

export default AdminAddRiderScreen;
