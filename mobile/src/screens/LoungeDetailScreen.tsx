import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import PriceText from '../components/PriceText';
import CustomerBottomBar from '../components/CustomerBottomBar';
import { UOG_THEME } from '../data/campusData';
import type { Product, SellerProfile } from '../types/types';

const LoungeDetailScreen = ({ route, navigation }: any) => {
  const { cart, addToCart, updateQuantity, sellers, products } =
    useApp();
  const [searchQuery, setSearchQuery] = useState('');

  const seller: SellerProfile | undefined = useMemo(() => {
    const lookupId =
      route?.params?.seller?.id ||
      route?.params?.sellerId ||
      route?.params?.loungeId;
    return sellers.find((s) => s.id === lookupId) || route?.params?.seller;
  }, [route?.params, sellers]);

  const sellerProducts = useMemo<Product[]>(() => {
    if (!seller?.id) return [];
    return products.filter((p) => p.sellerId === seller.id);
  }, [products, seller?.id]);

  const visibleProducts = useMemo<Product[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return sellerProducts.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [sellerProducts, searchQuery]);

  const getQty = (productId: string) =>
    cart.find((c) => c.foodId === productId)?.quantity || 0;

  const handleAdd = async (item: Product) => {
    if (!seller?.isOpen || !item.inStock) return;
    await addToCart({
      foodId: item.id,
      name: item.name,
      price: item.price,
      imageUrl: item.imageUrl || item.image,
    });
  };

  if (!seller) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Store Unavailable</Text>
          </View>
        </View>
        <View style={[styles.emptyCard, { margin: 16 }]}>
          <Text style={styles.emptyText}>This lounge or shop is currently unavailable.</Text>
        </View>
        <CustomerBottomBar activeTab="Home" />
      </SafeAreaView>
    );
  }

  const bannerUri = seller.bannerUrl || seller.imageUrl;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ─── Header with Search ─── */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.85}
          >
            <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {seller.businessName}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {seller.category} • {seller.campus} Campus
            </Text>
          </View>
        </View>

        <View style={styles.headerSearchWrap}>
          <Ionicons name="search" size={18} color={UOG_THEME.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search in ${seller.businessName}...`}
            placeholderTextColor={UOG_THEME.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={UOG_THEME.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 28 }}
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
              <PriceText
                amount={seller.deliveryFee ?? 15}
                prefix="Delivery "
                style={styles.metaText}
              />
            </View>
          </View>
        </View>

        {/* ─── Menu Items ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Products</Text>
          <Text style={styles.sectionCount}>{visibleProducts.length} items</Text>
        </View>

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
                        food: {
                          ...item,
                          _id: item.id,
                          sellerName: item.sellerName || seller.businessName,
                          sellerCampus: item.sellerCampus || seller.campus,
                          imageUrl: imgUri,
                        },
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
                        {item.isNew ? (
                          <View style={styles.newBadge}>
                            <Text style={styles.newBadgeText}>+ New</Text>
                          </View>
                        ) : item.isMostSold ? (
                          <View style={styles.soldBadge}>
                            <Text style={styles.newBadgeText}>Most Sold</Text>
                          </View>
                        ) : null}
                      </View>
                      {item.description ? (
                        <Text style={styles.itemDesc} numberOfLines={2}>
                          {item.description}
                        </Text>
                      ) : null}
                      <View style={styles.priceRow}>
                        <PriceText amount={item.price} style={styles.itemPrice} />
                        <Text style={styles.detailsHint}>Details ›</Text>
                      </View>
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
                      accessibilityLabel={`Add ${item.name} to cart`}
                    >
                      <Ionicons name="cart-outline" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No matching products in {seller.businessName}.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
      <CustomerBottomBar activeTab="Home" />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 1 },
  headerSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: UOG_THEME.textDark },

  bannerWrap: { position: 'relative', height: 170 },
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

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: UOG_THEME.textDark },
  sectionCount: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textMuted },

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
  soldBadge: {
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  newBadgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  itemDesc: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 3 },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingRight: 4,
  },
  itemPrice: { fontSize: 14, fontWeight: '800', color: UOG_THEME.green },
  detailsHint: { fontSize: 11, fontWeight: '700', color: UOG_THEME.textMuted },

  addBtn: {
    backgroundColor: UOG_THEME.green,
    width: 38,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
});

export default LoungeDetailScreen;
