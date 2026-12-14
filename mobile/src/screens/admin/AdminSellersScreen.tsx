import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import { isSellerVisible, UOG_THEME } from '../../data/campusData';
import type { SellerProfile } from '../../types/types';

type SellerFilter = 'All' | 'Pending' | 'Active' | 'Expired';
const FILTERS: SellerFilter[] = ['All', 'Pending', 'Active', 'Expired'];

const AdminSellersScreen = ({ navigation }: any) => {
  const { sellers, approveSeller, renewSellerSubscription } = useApp();
  const [filter, setFilter] = useState<SellerFilter>('All');
  const [editingSeller, setEditingSeller] = useState<SellerProfile | null>(null);
  const [customDays, setCustomDays] = useState('30');

  const filteredSellers = useMemo(() => {
    const now = Date.now();
    return sellers.filter((s) => {
      const exp = new Date(s.subscriptionExpiry).getTime();
      if (filter === 'Pending') return !s.isApproved;
      if (filter === 'Active') return s.isApproved && exp > now;
      if (filter === 'Expired') return s.isApproved && exp <= now;
      return true;
    });
  }, [sellers, filter]);

  const handleApplyExtension = async (days: number) => {
    if (!editingSeller) return;
    if (!editingSeller.isApproved) {
      await approveSeller(editingSeller.id, days);
    } else {
      await renewSellerSubscription(editingSeller.id, days);
    }
    setEditingSeller(null);
  };

  const renderSeller = ({ item }: { item: SellerProfile }) => {
    const visible = isSellerVisible(item);
    const expMs = new Date(item.subscriptionExpiry).getTime();
    const daysLeft = Math.max(0, Math.ceil((expMs - Date.now()) / (1000 * 60 * 60 * 24)));
    const expiryDateStr = item.subscriptionExpiry
      ? new Date(item.subscriptionExpiry).toLocaleDateString()
      : 'Not set';

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bizName}>{item.businessName}</Text>
            <Text style={styles.meta}>
              {item.category} • {item.campus} Campus • {item.phone}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: !item.isApproved
                  ? UOG_THEME.goldLight
                  : visible
                  ? UOG_THEME.openBg
                  : UOG_THEME.closedBg,
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                {
                  color: !item.isApproved
                    ? '#B45309'
                    : visible
                    ? UOG_THEME.openText
                    : UOG_THEME.closedText,
                },
              ]}
            >
              {!item.isApproved
                ? 'Pending Approval'
                : visible
                ? `Active • ${daysLeft}d left`
                : 'Expired'}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Subscription Expiry:</Text>
          <Text style={styles.infoVal}>{expiryDateStr}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Student Home Visibility:</Text>
          <Text
            style={[
              styles.infoVal,
              { color: visible ? UOG_THEME.openText : UOG_THEME.closedText },
            ]}
          >
            {visible ? 'Published' : 'Hidden'}
          </Text>
        </View>

        <View style={styles.actionsRow}>
          {!item.isApproved && (
            <TouchableOpacity
              style={styles.approveBtn}
              onPress={() => approveSeller(item.id, 30)}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
              <Text style={styles.approveText}>Approve & Publish</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.subBtn}
            onPress={() => {
              setCustomDays('30');
              setEditingSeller(item);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="calendar-outline" size={16} color={UOG_THEME.green} />
            <Text style={styles.subBtnText}>Update Subscription</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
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
        <Text style={styles.headerTitle}>Campus Sellers</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AdminAddSeller')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabsRow}>
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <TouchableOpacity
              key={f}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {f}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filteredSellers}
        keyExtractor={(item) => item.id}
        renderItem={renderSeller}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No sellers in "{filter}".</Text>
          </View>
        }
      />

      <Modal
        visible={Boolean(editingSeller)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingSeller(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update Subscription Expiry</Text>
            <Text style={styles.modalSub}>{editingSeller?.businessName}</Text>

            <View style={styles.quickDaysRow}>
              {[30, 60, 90].map((d) => (
                <TouchableOpacity
                  key={d}
                  style={styles.dayPill}
                  onPress={() => handleApplyExtension(d)}
                >
                  <Text style={styles.dayPillText}>+{d} Days</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Or enter custom days to extend:</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={customDays}
              onChangeText={setCustomDays}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setEditingSeller(null)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={() =>
                  handleApplyExtension(Math.max(1, Number(customDays) || 30))
                }
              >
                <Text style={styles.saveText}>Verify & Save</Text>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  chipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  chipText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textDark },
  chipTextActive: { color: '#FFFFFF' },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bizName: { fontSize: 16, fontWeight: '800', color: UOG_THEME.textDark },
  meta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  infoLabel: { fontSize: 12, color: UOG_THEME.textMuted },
  infoVal: { fontSize: 12, fontWeight: '700', color: UOG_THEME.textDark },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  approveText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  subBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  subBtnText: { fontSize: 13, fontWeight: '700', color: UOG_THEME.green },
  emptyBox: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { fontSize: 14, color: UOG_THEME.textMuted },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark },
  modalSub: { fontSize: 13, color: UOG_THEME.textMuted, marginTop: 3 },
  quickDaysRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  dayPill: {
    flex: 1,
    backgroundColor: UOG_THEME.goldLight,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  dayPillText: { fontSize: 13, fontWeight: '800', color: '#B45309' },
  inputLabel: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textMuted, marginTop: 14 },
  input: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: UOG_THEME.textDark,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '600', color: UOG_THEME.textMuted },
  saveBtn: {
    flex: 1.3,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.green,
    alignItems: 'center',
  },
  saveText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default AdminSellersScreen;
