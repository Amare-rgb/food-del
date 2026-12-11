import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { formatPrice } from '../utils/format';
import { CAMPUS_CATEGORY_CHIPS, UOG_THEME } from '../data/campusData';
import type { Product, SellerProfile } from '../types/types';

const LoungeDetailScreen = ({ route, navigation }: any) => {
  const { cart, cartCount, cartTotal, addToCart, updateQuantity, sellers, products } =
    useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('All Items');

  const seller: SellerProfile = useMemo(() => {
    const lookupId =
      route?.params?.seller?.id ||
      route?.params?.sellerId ||
      route?.params?.loungeId;
    return (
      sellers.find((s) => s.id === lookupId) ||
      route?.params?.seller ||
      sellers[0]
    );
  }, [route?.params, sellers]);

  const sellerProducts = useMemo<Product[]>(() => {
    return products.filter((p) => p.sellerId === seller.id);
  }, [products, seller.id]);

  const categoryTabs = useMemo<string[]>(() => {
    const sellerCats = Array.from(new Set(sellerProducts.map((p) => p.category)));
    const combined = Array.from(
      new Set<string>([...CAMPUS_CATEGORY_CHIPS, ...sellerCats])
    );
    return combined;
  }, [sellerProducts]);

  const visibleProducts = useMemo<Product[]>(() => {
    if (selectedCategory === 'All Items') return sellerProducts;
    if (selectedCategory === '+ Newly Added') {
      return sellerProducts.filter((p) => p.isNew);
    }
    return sellerProducts.filter(
      (p) => p.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [sellerProducts, selectedCategory]);

  const getQty = (productId: string) =>
    cart.find((c) => c.foodId === productId)?.quantity || 0;

  const handleAdd = async (item: Product) => {
    if (!seller.isOpen || !item.inStock) return;
    await addToCart({
      foodId: item.id,
      name: item.name,
      price: item.price,
      imageUrl: item.imageUrl || item.image,
    });
  };

  const bannerUri = seller.bannerUrl || seller.imageUrl;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: cartCount > 0 ? 96 : 24 }}
      >
        {/* ─── Banner ─── */}
        <View style={styles.bannerWrap}>
          {bannerUri ? (
            <Image source={{ uri: bannerUri }} style={styles.bannerImage} />
          ) : (
            <View style={[styles.bannerImage, styles.bannerPlaceholder]}>
              <Ionicons name="storefront-outline" size={44} color="#FFFFFF" />
            </View>
          )}
          <View style={styles.bannerOverlay} />

          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.85}
          >
            <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
          </TouchableOpacity>
        </View>

        {/* ─── Lounge Info Card ─── */}
        <View style={styles.infoCard}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{seller.businessName}</Text>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: seller.isOpen
                    ? UOG_THEME.openBg
                    : UOG_THEME.closedBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  {
                    color: seller.isOpen
                      ? UOG_THEME.openText
                      : UOG_THEME.closedText,
                  },
                ]}
              >
                {seller.isOpen ? '• Open' : '• Closed'}
              </Text>
            </View>
          </View>

          <Text style={styles.subtitle}>
            {seller.category} • {seller.campus} Campus, UoG
          </Text>
          {seller.description ? (
            <Text style={styles.desc}>{seller.description}</Text>
          ) : null}

          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <Ionicons name="star" size={14} color={UOG_THEME.amber} />
              <Text style={styles.metaText}>
                {(seller.rating ?? 4.7).toFixed(1)}
              </Text>
            </View>
            <View style={styles.metaPill}>
              <Ionicons name="time-outline" size={14} color={UOG_THEME.green} />
              <Text style={styles.metaText}>
                {seller.deliveryTime || '15-20 mins'}
              </Text>
            </View>
            <View style={styles.metaPill}>
              <Ionicons name="bicycle-outline" size={14} color={UOG_THEME.green} />
              <Text style={styles.metaText}>
                Delivery {formatPrice(seller.deliveryFee ?? 15)}
              </Text>
            </View>
          </View>
        </View>

        {/* ─── Category Filter Tabs (+ Newly Added, All Items, Categories) ─── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {categoryTabs.map((tab) => {
            const active = selectedCategory === tab;
            const isNewChip = tab === '+ Newly Added';
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabChip,
                  active &&
                    (isNewChip
                      ? { backgroundColor: UOG_THEME.amber, borderColor: UOG_THEME.amber }
                      : styles.tabChipActive),
                ]}
                onPress={() => setSelectedCategory(tab)}
                activeOpacity={0.85}
              >
                <Text
                  style={[styles.tabText, active && styles.tabTextActive]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ─── Menu Items ─── */}
        <View style={styles.itemsList}>
          {visibleProducts.length > 0 ? (
            visibleProducts.map((item) => {
              const qty = getQty(item.id);
              const imgUri = item.imageUrl || item.image;
              const disabled = !seller.isOpen || !item.inStock;

              return (
                <View key={item.id} style={styles.itemCard}>
                  <TouchableOpacity
                    style={styles.itemLeft}
                    activeOpacity={0.85}
                    onPress={() =>
                      navigation.navigate('FoodDetail', {
                        food: { ...item, _id: item.id, imageUrl: imgUri },
                      })
                    }
                  >
                    {imgUri ? (
                      <Image source={{ uri: imgUri }} style={styles.itemImage} />
                    ) : (
                      <View style={[styles.itemImage, styles.itemImgFallback]}>
                        <Ionicons
                          name="fast-food-outline"
                          size={24}
                          color={UOG_THEME.textMuted}
                        />
                      </View>
                    )}

                    <View style={styles.itemInfo}>
                      <View style={styles.itemTitleRow}>
                        <Text style={styles.itemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        {item.isNew && (
                          <View style={styles.newBadge}>
                            <Text style={styles.newBadgeText}>+ New</Text>
                          </View>
                        )}
                      </View>
                      {item.description ? (
                        <Text style={styles.itemDesc} numberOfLines={2}>
                          {item.description}
                        </Text>
                      ) : null}
                      <Text style={styles.itemPrice}>{formatPrice(item.price)}</Text>
                    </View>
                  </TouchableOpacity>

                  {disabled ? (
                    <View style={styles.disabledPill}>
                      <Text style={styles.disabledText}>
                        {!seller.isOpen ? 'Closed' : 'Out'}
                      </Text>
                    </View>
                  ) : qty > 0 ? (
                    <View style={styles.stepper}>
                      <TouchableOpacity
                        style={styles.stepBtn}
                        onPress={() => updateQuantity(item.id, qty - 1)}
                      >
                        <Ionicons name="remove" size={15} color="#FFFFFF" />
                      </TouchableOpacity>
                      <Text style={styles.stepQty}>{qty}</Text>
                      <TouchableOpacity
                        style={styles.stepBtn}
                        onPress={() => handleAdd(item)}
                      >
                        <Ionicons name="add" size={15} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.addBtn}
                      onPress={() => handleAdd(item)}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.addBtnText}>+ Add</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No products available in this category yet.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ─── Floating Bottom Cart Bar ─── */}
      {cartCount > 0 && (
        <View style={styles.floatingWrap}>
          <TouchableOpacity
            style={styles.floatingBar}
            activeOpacity={0.9}
            onPress={() =>
              navigation.navigate('CustomerTabs', { screen: 'Cart' })
            }
          >
            <Text style={styles.floatingSummary}>
              {cartCount} {cartCount === 1 ? 'Item' : 'Items'} | {formatPrice(cartTotal)}
            </Text>
            <View style={styles.viewCartPill}>
              <Text style={styles.viewCartText}>View Cart →</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  bannerWrap: { position: 'relative', height: 190 },
  bannerImage: { width: '100%', height: '100%' },
  bannerPlaceholder: {
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  backBtn: {
    position: 'absolute',
    top: 14,
    left: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  infoCard: {
    marginHorizontal: 16,
    marginTop: -24,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark, flex: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusText: { fontSize: 12, fontWeight: '700' },
  subtitle: { fontSize: 13, color: UOG_THEME.textMuted, marginTop: 4 },
  desc: { fontSize: 13, color: UOG_THEME.textDark, marginTop: 8, lineHeight: 19 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  metaText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textDark },

  tabsRow: { paddingHorizontal: 16, paddingVertical: 14, gap: 8 },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  tabChipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  tabText: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textDark },
  tabTextActive: { color: '#FFFFFF' },

  itemsList: { paddingHorizontal: 16, gap: 12 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    gap: 10,
  },
  itemLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemImage: { width: 72, height: 72, borderRadius: 12 },
  itemImgFallback: {
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: { flex: 1 },
  itemTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemName: { fontSize: 15, fontWeight: '700', color: UOG_THEME.textDark, flexShrink: 1 },
  newBadge: {
    backgroundColor: UOG_THEME.amber,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  newBadgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  itemDesc: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 3 },
  itemPrice: { fontSize: 14, fontWeight: '800', color: UOG_THEME.green, marginTop: 6 },

  addBtn: {
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  addBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UOG_THEME.green,
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: 8,
  },
  stepBtn: { padding: 2 },
  stepQty: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  disabledPill: {
    backgroundColor: UOG_THEME.closedBg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  disabledText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.closedText },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14, color: UOG_THEME.textMuted },

  floatingWrap: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
  },
  floatingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: UOG_THEME.green,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 6,
  },
  floatingSummary: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  viewCartPill: {
    backgroundColor: UOG_THEME.gold,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  viewCartText: { fontSize: 13, fontWeight: '800', color: '#1F2937' },
});

export default LoungeDetailScreen;
