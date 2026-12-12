import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  type GestureResponderEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PriceText from './PriceText';
import { UOG_THEME } from '../data/campusData';
import type { Product } from '../types/types';

interface Props {
  item: Product;
  cartQty: number;
  onPress: () => void;
  onAddToCart: () => void;
}

const ProductGridCard: React.FC<Props> = ({
  item,
  cartQty,
  onPress,
  onAddToCart,
}) => {
  const imgUri = item.imageUrl || item.image;

  const handleCartPress = (e: GestureResponderEvent) => {
    e?.stopPropagation?.();
    onAddToCart();
  };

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
        ) : item.isMostSold ? (
          <View style={styles.popularTag}>
            <Text style={styles.newTagText}>Most Sold</Text>
          </View>
        ) : item.isPopular ? (
          <View style={styles.popularTag}>
            <Text style={styles.newTagText}>Popular</Text>
          </View>
        ) : null}

        {item.sellerCampus ? (
          <View style={styles.campusTag}>
            <Text style={styles.campusTagText}>{item.sellerCampus}</Text>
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
          <PriceText amount={item.price} style={styles.price} />
          <TouchableOpacity
            style={[styles.cartBtn, cartQty > 0 && styles.cartBtnActive]}
            onPress={handleCartPress}
            activeOpacity={0.8}
            accessibilityLabel={`Add ${item.name} to cart`}
          >
            <Ionicons
              name={cartQty > 0 ? 'cart' : 'cart-outline'}
              size={18}
              color="#FFFFFF"
            />
            {cartQty > 0 && (
              <View style={styles.qtyBadge}>
                <Text style={styles.qtyBadgeText}>{cartQty}</Text>
              </View>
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
  campusTag: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  campusTagText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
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
  cartBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  cartBtnActive: { backgroundColor: UOG_THEME.gold },
  qtyBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  qtyBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
});

export default ProductGridCard;
