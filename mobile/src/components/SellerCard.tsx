import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPrice } from '../utils/format';
import { UOG_THEME } from '../data/campusData';
import type { SellerProfile } from '../types/types';

interface Props {
  item: SellerProfile;
  onPress: () => void;
}

const SellerCard: React.FC<Props> = ({ item, onPress }) => (
  <TouchableOpacity
    style={styles.card}
    activeOpacity={0.9}
    onPress={onPress}
  >
    <View style={styles.imgWrap}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Ionicons name="storefront-outline" size={30} color={UOG_THEME.textMuted} />
        </View>
      )}
      <View
        style={[
          styles.statusPill,
          { backgroundColor: item.isOpen ? UOG_THEME.openBg : UOG_THEME.closedBg },
        ]}
      >
        <Text
          style={[
            styles.statusPillText,
            { color: item.isOpen ? UOG_THEME.openText : UOG_THEME.closedText },
          ]}
        >
          {item.isOpen ? '• Open' : '• Closed'}
        </Text>
      </View>
    </View>

    <View style={styles.body}>
      <Text style={styles.name} numberOfLines={1}>
        {item.businessName}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {item.campus} • {item.category}
      </Text>
      <View style={styles.footer}>
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={13} color={UOG_THEME.amber} />
          <Text style={styles.ratingVal}>{(item.rating ?? 4.7).toFixed(1)}</Text>
        </View>
        <Text style={styles.feeText}>
          Fee: {formatPrice(item.deliveryFee ?? 15)}
        </Text>
      </View>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    width: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    marginBottom: 4,
  },
  imgWrap: { position: 'relative' },
  image: { width: '100%', height: 112 },
  placeholder: {
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: { fontSize: 11, fontWeight: '700' },
  body: { padding: 12 },
  name: { fontSize: 15, fontWeight: '700', color: UOG_THEME.textDark },
  meta: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingVal: { fontSize: 12, fontWeight: '700', color: UOG_THEME.textDark },
  feeText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.green },
});

export default SellerCard;
