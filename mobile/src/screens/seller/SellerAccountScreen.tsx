import React, { useEffect, useMemo, useState } from 'react';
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
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import { UOG_THEME } from '../../data/campusData';
import { sellerService } from '../../services/seller.service';
import type { DeliveryRegion } from '../../types/types';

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
  const [deliveryRegions, setDeliveryRegions] = useState<DeliveryRegion[]>([]);
  const [regionsLoading, setRegionsLoading] = useState(false);
  const [regionModal, setRegionModal] = useState(false);
  const [editingRegion, setEditingRegion] = useState<DeliveryRegion | null>(null);
  const [regionName, setRegionName] = useState('');
  const [regionDescription, setRegionDescription] = useState('');
  const [regionFee, setRegionFee] = useState('15');
  const [savingRegion, setSavingRegion] = useState(false);

  const loadDeliveryRegions = async () => {
    setRegionsLoading(true);
    try {
      const response = await sellerService.getMyDeliveryRegions();
      setDeliveryRegions(response.data);
    } catch (error: any) {
      Alert.alert(
        'Could not load delivery places',
        error?.response?.data?.message || error?.message || 'Please try again.'
      );
    } finally {
      setRegionsLoading(false);
    }
  };

  useEffect(() => {
    if (activeSeller) void loadDeliveryRegions();
  }, [activeSeller?.id]);

  const openRegionEditor = (region?: DeliveryRegion) => {
    setEditingRegion(region || null);
    setRegionName(region?.name || '');
    setRegionDescription(region?.description || '');
    setRegionFee(String(region?.deliveryFee ?? 15));
    setRegionModal(true);
  };

  const saveDeliveryRegion = async () => {
    const parsedFee = Number(regionFee);
    if (regionName.trim().length < 2 || !Number.isFinite(parsedFee) || parsedFee < 0) {
      Alert.alert('Check delivery place', 'Enter a place name and a valid non-negative delivery fee.');
      return;
    }
    setSavingRegion(true);
    try {
      const data = {
        name: regionName.trim(),
        description: regionDescription.trim() || undefined,
        deliveryFee: parsedFee,
      };
      if (editingRegion) {
        await sellerService.updateDeliveryRegion(editingRegion.id, data);
      } else {
        await sellerService.createDeliveryRegion(data);
      }
      await loadDeliveryRegions();
      setRegionModal(false);
    } catch (error: any) {
      Alert.alert(
        'Could not save delivery place',
        error?.response?.data?.message || error?.message || 'Please try again.'
      );
    } finally {
      setSavingRegion(false);
    }
  };

  const toggleDeliveryRegion = async (region: DeliveryRegion, isActive: boolean) => {
    try {
      await sellerService.updateDeliveryRegion(region.id, { isActive });
      setDeliveryRegions((current) =>
        current.map((item) => item.id === region.id ? { ...item, isActive } : item)
      );
    } catch (error: any) {
      Alert.alert(
        'Could not update delivery place',
        error?.response?.data?.message || error?.message || 'Please try again.'
      );
    }
  };

  const confirmDeleteRegion = (region: DeliveryRegion) => {
    Alert.alert('Delete delivery place?', `Remove ${region.name} from checkout? Existing orders are not changed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await sellerService.deleteDeliveryRegion(region.id);
            setDeliveryRegions((current) => current.filter((item) => item.id !== region.id));
          } catch (error: any) {
            Alert.alert(
              'Could not delete delivery place',
              error?.response?.data?.message || error?.message || 'Please try again.'
            );
          }
        },
      },
    ]);
  };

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
              <Text style={styles.avatarLetter}>
                {storeName?.[0]?.toUpperCase() || 'S'}
              </Text>
            </View>
          )}
          <View style={{ flex: 1, marginLeft: 14 }}>
            <View style={styles.nameRow}>
              <Text style={styles.storeName} numberOfLines={1}>
                {storeName}
              </Text>
              {activeSeller.isApproved && (
                <View style={styles.verifiedTag}>
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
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
                <Text style={styles.ratingText}>
                  Rating {(activeSeller.rating ?? 4.8).toFixed(1)}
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
              <Text style={styles.opsKey}>Default fallback fee</Text>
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

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.cardTitle}>Delivery Places</Text>
              <Text style={styles.cardSub}>Choose the specific places you serve and set each delivery fee.</Text>
            </View>
            <TouchableOpacity style={styles.renewSmallBtn} onPress={() => openRegionEditor()}>
              <Text style={styles.renewSmallText}>Add Place</Text>
            </TouchableOpacity>
          </View>
          {regionsLoading ? (
            <ActivityIndicator style={{ marginTop: 16 }} color={UOG_THEME.green} />
          ) : deliveryRegions.length ? (
            <View style={styles.opsList}>
              {deliveryRegions.map((region) => (
                <View key={region.id} style={styles.regionRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.opsVal}>{region.name}</Text>
                    {region.description ? <Text style={styles.cardSub}>{region.description}</Text> : null}
                    <Text style={styles.opsKey}>{region.deliveryFee} ETB delivery</Text>
                  </View>
                  <Switch
                    value={region.isActive}
                    onValueChange={(next) => void toggleDeliveryRegion(region, next)}
                    trackColor={{ false: '#FECACA', true: '#86EFAC' }}
                    thumbColor={region.isActive ? UOG_THEME.green : '#DC2626'}
                  />
                  <TouchableOpacity onPress={() => openRegionEditor(region)} style={styles.regionAction}>
                    <Text style={styles.linkText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => confirmDeleteRegion(region)} style={styles.regionAction}>
                    <Text style={[styles.linkText, { color: '#DC2626' }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.cardSub, { marginTop: 12 }]}>No places configured. Add at least one to appear in customer checkout.</Text>
          )}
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
          <Text style={styles.switchBtnText}>Switch to Customer View</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutBtn}
          activeOpacity={0.85}
          onPress={() => setSignOutModal(true)}
        >
          <Text style={styles.logoutBtnText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ─── Edit Store Modal ─── */}
      <Modal
        visible={regionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setRegionModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editingRegion ? 'Edit Delivery Place' : 'Add Delivery Place'}</Text>
            <Text style={styles.inputLabel}>Place name</Text>
            <TextInput
              style={styles.input}
              value={regionName}
              onChangeText={setRegionName}
              placeholder="e.g. Main Gate or Maraki Campus"
              maxLength={100}
            />
            <Text style={styles.inputLabel}>Specific directions (optional)</Text>
            <TextInput
              style={styles.input}
              value={regionDescription}
              onChangeText={setRegionDescription}
              placeholder="Near the library entrance"
              maxLength={250}
            />
            <Text style={styles.inputLabel}>Delivery fee (ETB)</Text>
            <TextInput
              style={styles.input}
              value={regionFee}
              onChangeText={setRegionFee}
              keyboardType="decimal-pad"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setRegionModal(false)} disabled={savingRegion}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={() => void saveDeliveryRegion()} disabled={savingRegion}>
                {savingRegion ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.modalConfirmText}>Save Place</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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

            <Text style={styles.inputLabel}>Default fallback fee (ETB)</Text>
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
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 12,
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
  avatarLetter: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  storeName: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark, flexShrink: 1 },
  verifiedTag: {
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  verifiedText: { fontSize: 10, fontWeight: '800', color: UOG_THEME.green },
  storeMeta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  pillsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontSize: 11, fontWeight: '700' },
  ratingPill: {
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 9,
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
  regionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: UOG_THEME.border,
    paddingTop: 10,
    gap: 7,
  },
  regionAction: { paddingHorizontal: 3, paddingVertical: 6 },

  subRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subBadge: {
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
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UOG_THEME.gold,
    paddingVertical: 14,
    borderRadius: 16,
  },
  switchBtnText: { fontSize: 15, fontWeight: '800', color: '#1F2937' },
  logoutBtn: {
    alignItems: 'center',
    justifyContent: 'center',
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
