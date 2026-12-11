import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPrice } from '../utils/format';
import { UOG_THEME } from '../data/campusData';
import type { Product } from '../types/types';

interface Props {
  item: Product;
  cartQty: number;
  onPress: () => void;
  onQuickAdd: () => void;
}

const ProductGridCard: React.FC<Props> = ({
  item,
  cartQty,
  onPress,
  onQuickAdd,
}) => {
  const imgUri = item.imageUrl || item.image;

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      onPress={onPress}
    >
      <View style={styles.imgWrap}>
        {imgUri ? (
          <Image source={{ uri: imgUri }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <Ionicons name="fast-food-outline" size={28} color={UOG_THEME.textMuted} />
          </View>
        )}
        {item.isNew ? (
          <View style={styles.newTag}>
            <Text style={styles.newTagText}>+ New</Text>
          </View>
        ) : item.isPopular ? (
          <View style={styles.popularTag}>
            <Text style={styles.newTagText}>Popular</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.vendor} numberOfLines={1}>
          From: {item.sellerName || 'Campus Lounge'}
        </Text>

        <View style={styles.bottom}>
          <Text style={styles.price}>{formatPrice(item.price)}</Text>
          <TouchableOpacity
            style={[styles.addBtn, cartQty > 0 && styles.addBtnActive]}
            onPress={onQuickAdd}
            activeOpacity={0.8}
          >
            {cartQty > 0 ? (
              <Text style={styles.addQty}>{cartQty}</Text>
            ) : (
              <Ionicons name="add" size={18} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  imgWrap: { position: 'relative' },
  image: { width: '100%', height: 116 },
  placeholder: {
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  newTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: UOG_THEME.amber,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  popularTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  newTagText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  body: { padding: 10 },
  name: { fontSize: 14, fontWeight: '700', color: UOG_THEME.textDark },
  vendor: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 2 },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  price: { fontSize: 14, fontWeight: '800', color: UOG_THEME.green },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnActive: { backgroundColor: UOG_THEME.gold },
  addQty: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});

export default ProductGridCard;
