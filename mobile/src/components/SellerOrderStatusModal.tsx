import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

import { UOG_THEME } from '../data/campusData';
import PriceText from './PriceText';
import type { Order, OrderStatus } from '../types/types';

export const SELLER_STATUS_META: Record<
  string,
  { label: string; bg: string; fg: string; stripe: string }
> = {
  pending: { label: 'Pending', bg: '#FEF3C7', fg: '#B45309', stripe: '#F59E0B' },
  approved: { label: 'Approved', bg: '#DCFCE7', fg: '#15803D', stripe: '#16A34A' },
  preparing: { label: 'Preparing', bg: '#DBEAFE', fg: '#1D4ED8', stripe: '#2563EB' },
  ready_for_pickup: {
    label: 'Ready for Pickup',
    bg: '#E0E7FF',
    fg: '#4338CA',
    stripe: '#4F46E5',
  },
  picked_up: { label: 'Picked Up', bg: '#F3E8FF', fg: '#7E22CE', stripe: '#9333EA' },
  on_the_way: { label: 'On the Way', bg: '#FFEDD5', fg: '#C2410C', stripe: '#EA580C' },
  delivered: { label: 'Delivered', bg: '#DCFCE7', fg: '#15803D', stripe: '#1B5E20' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', fg: '#B91C1C', stripe: '#DC2626' },
  cancelled: { label: 'Cancelled', bg: '#F3F4F6', fg: '#4B5563', stripe: '#6B7280' },
};

export const SELLER_STATUS_OPTIONS: {
  status: OrderStatus;
  label: string;
  hint: string;
  danger?: boolean;
}[] = [
  { status: 'approved', label: 'Approved', hint: 'Confirm incoming order' },
  { status: 'preparing', label: 'Preparing', hint: 'Accept & start preparing order' },
  {
    status: 'ready_for_pickup',
    label: 'Ready for Pickup',
    hint: 'Ready for campus rider pickup',
  },
  {
    status: 'rejected',
    label: 'Reject Order',
    hint: 'Decline this incoming order',
    danger: true,
  },
];

interface Props {
  order: Order | null;
  onClose: () => void;
  onSelectStatus: (order: Order, nextStatus: OrderStatus, label: string) => void;
}

/**
 * Modal shown when a seller taps any incoming order card to change its status directly.
 */
const SellerOrderStatusModal: React.FC<Props> = ({
  order,
  onClose,
  onSelectStatus,
}) => {
  const currentKey = String(order?.status || 'pending').toLowerCase();

  return (
    <Modal
      visible={Boolean(order)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                Order #{order?.id.slice(-6).toUpperCase()}
              </Text>
              <Text style={styles.sub}>
                {order?.user?.name || 'Student'} • Tap a status below to update
              </Text>
            </View>
            {order ? (
              <PriceText
                amount={order.totalAmount ?? order.total ?? 0}
                style={styles.amount}
              />
            ) : null}
          </View>

          <View style={styles.optionsList}>
            {SELLER_STATUS_OPTIONS.map((opt) => {
              const selected = currentKey === String(opt.status).toLowerCase();
              return (
                <TouchableOpacity
                  key={opt.status}
                  style={[
                    styles.optionBtn,
                    selected && styles.optionBtnActive,
                    opt.danger && styles.optionBtnDanger,
                    selected && opt.danger && styles.optionBtnDangerActive,
                  ]}
                  onPress={() => {
                    if (order && !selected) {
                      onSelectStatus(order, opt.status, opt.label);
                    }
                    onClose();
                  }}
                  activeOpacity={0.85}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.optionLabel,
                        selected && styles.optionLabelActive,
                        opt.danger && { color: '#B91C1C' },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text style={styles.optionHint}>{opt.hint}</Text>
                  </View>
                  {selected ? (
                    <Text style={styles.currentTag}>Current</Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  sub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  amount: { fontSize: 16, fontWeight: '800', color: UOG_THEME.green },
  optionsList: { gap: 8 },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: UOG_THEME.border,
    backgroundColor: UOG_THEME.background,
  },
  optionBtnActive: {
    borderColor: UOG_THEME.green,
    backgroundColor: UOG_THEME.greenLight,
  },
  optionBtnDanger: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  optionBtnDangerActive: {
    borderColor: '#DC2626',
    backgroundColor: '#FEE2E2',
  },
  optionLabel: { fontSize: 14, fontWeight: '800', color: UOG_THEME.textDark },
  optionLabelActive: { color: UOG_THEME.green },
  optionHint: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 1 },
  currentTag: {
    fontSize: 11,
    fontWeight: '800',
    color: UOG_THEME.green,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  cancelBtn: {
    marginTop: 4,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textMuted },
});

export default SellerOrderStatusModal;
