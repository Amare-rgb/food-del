import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import { UOG_THEME } from '../../data/campusData';

const DELIVERY_TIMES = ['10-15 mins', '15-20 mins', '20-30 mins'];

const SellerAccountScreen: React.FC = () => {
  const {
    user,
    logout,
    setIsCustomerView,
    activeSeller,
    toggleSellerOpen,
    updateSellerProfile,
    renewSellerSubscription,
  } = useApp();

  const [editModal, setEditModal] = useState(false);
  const [renewModal, setRenewModal] = useState(false);
  const [signOutModal, setSignOutModal] = useState(false);

  const [phoneInput, setPhoneInput] = useState(activeSeller?.phone || '');
  const [payoutInput, setPayoutInput] = useState(
    activeSeller?.payoutPhone || activeSeller?.phone || ''
  );
  const [hoursInput, setHoursInput] = useState(
    activeSeller?.operatingHours || '07:30 AM - 09:30 PM'
  );
  const [timeInput, setTimeInput] = useState(
    activeSeller?.deliveryTime || '15-20 mins'
  );
  const [feeInput, setFeeInput] = useState(
    String(activeSeller?.deliveryFee ?? 15)
  );
  const [descInput, setDescInput] = useState(activeSeller?.description || '');
  const [selectedPlan, setSelectedPlan] = useState<'Monthly' | 'Quarterly'>('Monthly');

  const isOpen = Boolean(activeSeller?.isOpen);
  const storeName = activeSeller?.businessName || user?.name || 'My Campus Store';

  const sub = useMemo(() => {
    if (!activeSeller?.subscriptionExpiry) {
      return { active: false, label: 'Pending Activation', daysLeft: 0, expiryStr: '-' };
    }
    const expiryDate = new Date(activeSeller.subscriptionExpiry);
    const diffMs = expiryDate.getTime() - Date.now();
    const daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    return {
      active: diffMs > 0,
      label: diffMs > 0 ? `Active • ${daysLeft} Days Left` : 'Expired',
      daysLeft,
      expiryStr: Number.isFinite(expiryDate.getTime())
        ? expiryDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : '-',
    };
  }, [activeSeller?.subscriptionExpiry]);

  const openEditModal = () => {
    if (!activeSeller) return;
    setPhoneInput(activeSeller.phone || '');
    setPayoutInput(activeSeller.payoutPhone || activeSeller.phone || '');
    setHoursInput(activeSeller.operatingHours || '07:30 AM - 09:30 PM');
    setTimeInput(activeSeller.deliveryTime || '15-20 mins');
    setFeeInput(String(activeSeller.deliveryFee ?? 15));
    setDescInput(activeSeller.description || '');
    setEditModal(true);
  };

  const handleSaveStoreInfo = async () => {
    if (!activeSeller) return;
    const parsedFee = Number(feeInput);
    await updateSellerProfile(activeSeller.id, {
      phone: phoneInput.trim() || activeSeller.phone,
      payoutPhone: payoutInput.trim() || phoneInput.trim() || activeSeller.phone,
      operatingHours: hoursInput.trim() || '07:30 AM - 09:30 PM',
      deliveryTime: timeInput,
      deliveryFee: Number.isFinite(parsedFee) && parsedFee >= 0 ? parsedFee : 15,
      description: descInput.trim() || undefined,
    });
    setEditModal(false);
  };

  if (!activeSeller) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topHeader}>
          <Text style={styles.topTitle}>Store Account</Text>
        </View>
        <View style={[styles.card, { margin: 16 }]}>
          <Text style={styles.cardTitle}>No Storefront Linked</Text>
          <Text style={styles.cardSub}>
            Contact Admin to assign your campus lounge or shop storefront.
          </Text>
          <TouchableOpacity
            style={[styles.logoutBtn, { marginTop: 14 }]}
            onPress={() => logout()}
          >
            <Ionicons name="log-out-outline" size={18} color="#DC2626" />
            <Text style={styles.logoutBtnText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topHeader}>
        <Text style={styles.topTitle}>Store Account</Text>
        <TouchableOpacity style={styles.editTopBtn} onPress={openEditModal}>
          <Ionicons name="create-outline" size={16} color={UOG_THEME.green} />
          <Text style={styles.editTopText}>Edit Store</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Store Profile Hero Card ─── */}
        <View style={styles.headerCard}>
          {activeSeller.imageUrl ? (
            <Image source={{ uri: activeSeller.imageUrl }} style={styles.avatarImg} />
          ) : (
            <View style={styles.avatar}>
              <Ionicons name="storefront" size={26} color="#FFFFFF" />
            </View>
          )}
          <View style={{ flex: 1, marginLeft: 14 }}>
            <View style={styles.nameRow}>
              <Text style={styles.storeName} numberOfLines={1}>
                {storeName}
              </Text>
              {activeSeller.isApproved && (
                <Ionicons name="checkmark-circle" size={16} color={UOG_THEME.green} />
              )}
            </View>
            <Text style={styles.storeMeta}>
              {activeSeller.category} • {activeSeller.campus} Campus
            </Text>
            <View style={styles.pillsRow}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: isOpen ? UOG_THEME.openBg : UOG_THEME.closedBg },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: isOpen ? UOG_THEME.openText : UOG_THEME.closedText },
                  ]}
                >
                  {isOpen ? '• Open' : '• Closed'}
                </Text>
              </View>
              <View style={styles.ratingPill}>
                <Ionicons name="star" size={12} color={UOG_THEME.amber} />
                <Text style={styles.ratingText}>
                  {(activeSeller.rating ?? 4.8).toFixed(1)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ─── Store Live Toggle ─── */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.cardTitle}>Store Open / Closed</Text>
              <Text style={styles.cardSub}>
                Pause incoming campus orders anytime during breaks or closing hours.
              </Text>
            </View>
            <Switch
              value={isOpen}
              onValueChange={(next) => toggleSellerOpen(activeSeller.id, next)}
              trackColor={{ false: '#FECACA', true: '#86EFAC' }}
              thumbColor={isOpen ? UOG_THEME.green : '#DC2626'}
            />
          </View>
        </View>

        {/* ─── Store Operations & Delivery Summary ─── */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Store Operations</Text>
            <TouchableOpacity onPress={openEditModal}>
              <Text style={styles.linkText}>Update</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.opsList}>
            <View style={styles.opsRow}>
              <Text style={styles.opsKey}>Operating Hours</Text>
              <Text style={styles.opsVal}>
                {activeSeller.operatingHours || '07:30 AM - 09:30 PM'}
              </Text>
            </View>
            <View style={styles.opsRow}>
              <Text style={styles.opsKey}>Est. Delivery</Text>
              <Text style={styles.opsVal}>
                {activeSeller.deliveryTime || '15-20 mins'}
              </Text>
            </View>
            <View style={styles.opsRow}>
              <Text style={styles.opsKey}>Delivery Fee</Text>
              <PriceText
                amount={activeSeller.deliveryFee ?? 15}
                style={styles.opsVal}
              />
            </View>
            <View style={styles.opsRow}>
              <Text style={styles.opsKey}>Payout Phone</Text>
              <Text style={styles.opsVal}>
                {activeSeller.payoutPhone || activeSeller.phone || 'Not set'}
              </Text>
            </View>
          </View>
        </View>

        {/* ─── Subscription Card ─── */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Monthly Subscription</Text>
            <Text style={styles.approvalText}>
              {activeSeller.isApproved ? 'Admin Approved' : 'Awaiting Approval'}
            </Text>
          </View>

          <View style={[styles.subRow, { marginTop: 10 }]}>
            <View
              style={[
                styles.subBadge,
                { backgroundColor: sub.active ? UOG_THEME.goldLight : '#FEE2E2' },
              ]}
            >
              <Ionicons
                name={sub.active ? 'checkmark-circle' : 'alert-circle'}
                size={16}
                color={sub.active ? '#B45309' : '#B91C1C'}
              />
              <Text
                style={[
                  styles.subBadgeText,
                  { color: sub.active ? '#B45309' : '#B91C1C' },
                ]}
              >
                {sub.label}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.renewSmallBtn}
              onPress={() => setRenewModal(true)}
            >
              <Text style={styles.renewSmallText}>Renew</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.expiryHint}>Expires on {sub.expiryStr}</Text>
        </View>

        {/* ─── Switch Role / Sign Out ─── */}
        <TouchableOpacity
          style={styles.switchBtn}
          activeOpacity={0.85}
          onPress={() => setIsCustomerView(true)}
        >
          <Ionicons name="swap-horizontal" size={20} color="#1F2937" />
          <Text style={styles.switchBtnText}>Switch to Customer View</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutBtn}
          activeOpacity={0.85}
          onPress={() => setSignOutModal(true)}
        >
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text style={styles.logoutBtnText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ─── Edit Store Modal ─── */}
      <Modal
        visible={editModal}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update Store Details</Text>

            <Text style={styles.inputLabel}>Contact Phone</Text>
            <TextInput
              style={styles.input}
              value={phoneInput}
              onChangeText={setPhoneInput}
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>Telebirr / Chapa Payout Phone</Text>
            <TextInput
              style={styles.input}
              value={payoutInput}
              onChangeText={setPayoutInput}
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>Operating Hours</Text>
            <TextInput
              style={styles.input}
              value={hoursInput}
              onChangeText={setHoursInput}
            />

            <Text style={styles.inputLabel}>Delivery Time</Text>
            <View style={styles.chipsRow}>
              {DELIVERY_TIMES.map((t) => {
                const active = timeInput === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setTimeInput(t)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>Delivery Fee (ETB)</Text>
            <TextInput
              style={styles.input}
              value={feeInput}
              onChangeText={setFeeInput}
              keyboardType="numeric"
            />

            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={[styles.input, { minHeight: 62 }]}
              value={descInput}
              onChangeText={setDescInput}
              multiline
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setEditModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={handleSaveStoreInfo}
              >
                <Text style={styles.modalConfirmText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ─── Renew Modal ─── */}
      <Modal
        visible={renewModal}
        transparent
        animationType="fade"
        onRequestClose={() => setRenewModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Renew Subscription</Text>
            <Text style={styles.modalSub}>
              Extend {storeName} visibility via Chapa / Telebirr:
            </Text>
            <View style={styles.planRow}>
              <TouchableOpacity
                style={[
                  styles.planBox,
                  selectedPlan === 'Monthly' && styles.planBoxActive,
                ]}
                onPress={() => setSelectedPlan('Monthly')}
              >
                <Text style={styles.planTitle}>30 Days</Text>
                <PriceText amount={500} style={styles.planAmt} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.planBox,
                  selectedPlan === 'Quarterly' && styles.planBoxActive,
                ]}
                onPress={() => setSelectedPlan('Quarterly')}
              >
                <Text style={styles.planTitle}>90 Days</Text>
                <PriceText amount={1275} style={styles.planAmt} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setRenewModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={() => {
                  renewSellerSubscription(
                    activeSeller.id,
                    selectedPlan === 'Quarterly' ? 90 : 30,
                    selectedPlan
                  );
                  setRenewModal(false);
                }}
              >
                <Text style={styles.modalConfirmText}>Confirm Payment</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ─── Sign Out Modal ─── */}
      <Modal
        visible={signOutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setSignOutModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Sign Out?</Text>
            <Text style={styles.modalSub}>
              Sign out from {storeName} vendor account?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setSignOutModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDanger}
                onPress={() => {
                  setSignOutModal(false);
                  logout();
                }}
              >
                <Text style={styles.modalConfirmText}>Sign Out</Text>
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  topTitle: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  editTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  editTopText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },
  container: { padding: 16, gap: 14, paddingBottom: 30 },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarImg: { width: 58, height: 58, borderRadius: 16 },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  storeName: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark, flexShrink: 1 },
  storeMeta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  pillsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontSize: 11, fontWeight: '700' },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ratingText: { fontSize: 11, fontWeight: '700', color: UOG_THEME.textDark },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: UOG_THEME.textDark },
  cardSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 4, lineHeight: 17 },
  linkText: { fontSize: 13, fontWeight: '700', color: UOG_THEME.green },
  opsList: { marginTop: 12, gap: 9 },
  opsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  opsKey: { fontSize: 13, color: UOG_THEME.textMuted, fontWeight: '600' },
  opsVal: { fontSize: 13, color: UOG_THEME.textDark, fontWeight: '700' },

  subRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  subBadgeText: { fontSize: 13, fontWeight: '700' },
  renewSmallBtn: {
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  renewSmallText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  approvalText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },
  expiryHint: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 8 },

  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.gold,
    paddingVertical: 14,
    borderRadius: 16,
  },
  switchBtnText: { fontSize: 15, fontWeight: '800', color: '#1F2937' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 14,
    borderRadius: 16,
  },
  logoutBtnText: { fontSize: 15, fontWeight: '700', color: '#DC2626' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  modalSub: { fontSize: 13, color: UOG_THEME.textMuted, marginTop: 6 },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: UOG_THEME.textDark,
    marginTop: 10,
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: UOG_THEME.textDark,
    backgroundColor: UOG_THEME.background,
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  chipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  chipText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textDark },
  chipTextActive: { color: '#FFFFFF' },
  planRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  planBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: UOG_THEME.border,
    padding: 12,
    backgroundColor: UOG_THEME.background,
  },
  planBoxActive: { borderColor: UOG_THEME.green, backgroundColor: UOG_THEME.greenLight },
  planTitle: { fontSize: 12, fontWeight: '700', color: UOG_THEME.textDark },
  planAmt: { fontSize: 17, fontWeight: '800', color: UOG_THEME.green, marginTop: 4 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  modalCancel: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 14, fontWeight: '600', color: UOG_THEME.textMuted },
  modalConfirm: {
    flex: 1.3,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.green,
    alignItems: 'center',
  },
  modalDanger: {
    flex: 1.3,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  modalConfirmText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default SellerAccountScreen;
