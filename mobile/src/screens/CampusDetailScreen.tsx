import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { formatPrice } from '../utils/format';
import {
  CAMPUS_CATEGORY_CHIPS,
  UOG_CAMPUSES,
  UOG_THEME,
  isLoungeCategory,
  isSellerVisible,
  isShopCategory,
} from '../data/campusData';
import SellerCard from '../components/SellerCard';
import ProductGridCard from '../components/ProductGridCard';
import type { Product, SellerProfile } from '../types/types';

const CampusDetailScreen = ({ route, navigation }: any) => {
  const { sellers, products, cart, cartCount, cartTotal, addToCart } = useApp();
  const targetCampus: string = route?.params?.campus || 'Tewodros';

  const campusMeta = useMemo(
    () => UOG_CAMPUSES.find((c) => c.id === targetCampus) || UOG_CAMPUSES[0],
    [targetCampus]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChip, setSelectedChip] = useState<string>('All Items');

  const campusSellers = useMemo<SellerProfile[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return sellers.filter((s) => {
      if (s.campus !== campusMeta.id || !isSellerVisible(s)) return false;
      if (!q) return true;
      return (
        s.businessName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [sellers, campusMeta.id, searchQuery]);

  const activeLounges = useMemo(
    () => campusSellers.filter((s) => isLoungeCategory(s.category)),
    [campusSellers]
  );

  const activeShops = useMemo(
    () => campusSellers.filter((s) => isShopCategory(s.category)),
    [campusSellers]
  );

  const visibleCampusSellerIds = useMemo(
    () =>
      new Set(
        sellers
          .filter((s) => s.campus === campusMeta.id && isSellerVisible(s))
          .map((s) => s.id)
      ),
    [sellers, campusMeta.id]
  );

  const listedProducts = useMemo<Product[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.inStock || !visibleCampusSellerIds.has(p.sellerId)) return false;
      if (selectedChip === '+ Newly Added' && !p.isNew) return false;
      if (
        selectedChip !== 'All Items' &&
        selectedChip !== '+ Newly Added' &&
        p.category.toLowerCase() !== selectedChip.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sellerName || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, visibleCampusSellerIds, selectedChip, searchQuery]);

  const getCartQty = (productId: string) =>
    cart.find((c) => c.foodId === productId)?.quantity || 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ─── Header ─── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{campusMeta.label}</Text>
          <Text style={styles.subtitle}>{campusMeta.subtitle}</Text>
        </View>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('CustomerTabs', { screen: 'Cart' })}
        >
          <Ionicons name="cart-outline" size={21} color={UOG_THEME.textDark} />
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: cartCount > 0 ? 96 : 28 }}
      >
        {/* ─── Campus Search ─── */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={UOG_THEME.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search lounges, shops, or items in ${campusMeta.name}...`}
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

        {/* ─── Active Lounges ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active Lounges</Text>
          <Text style={styles.sectionCount}>{activeLounges.length} open/active</Text>
        </View>

        {activeLounges.length > 0 ? (
          <FlatList
            data={activeLounges}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            renderItem={({ item }) => (
              <SellerCard
                item={item}
                onPress={() =>
                  navigation.navigate('LoungeDetail', {
                    seller: item,
                    sellerId: item.id,
                  })
                }
              />
            )}
          />
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No active lounges found in {campusMeta.name}.</Text>
          </View>
        )}

        {/* ─── Active Shops ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active Shops</Text>
          <Text style={styles.sectionCount}>{activeShops.length} open/active</Text>
        </View>

        {activeShops.length > 0 ? (
          <FlatList
            data={activeShops}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            renderItem={({ item }) => (
              <SellerCard
                item={item}
                onPress={() =>
                  navigation.navigate('LoungeDetail', {
                    seller: item,
                    sellerId: item.id,
                  })
                }
              />
            )}
          />
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No active shops found in {campusMeta.name}.</Text>
          </View>
        )}

        {/* ─── Category Chips ─── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {CAMPUS_CATEGORY_CHIPS.map((chip) => {
            const active = selectedChip === chip;
            const isNewChip = chip === '+ Newly Added';
            return (
              <TouchableOpacity
                key={chip}
                style={[
                  styles.chip,
                  active && (isNewChip ? styles.chipActiveGold : styles.chipActiveGreen),
                ]}
                onPress={() => setSelectedChip(chip)}
                activeOpacity={0.85}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {chip}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ─── Listed Products ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Listed Products</Text>
          <Text style={styles.sectionCount}>{listedProducts.length} items</Text>
        </View>

        <View style={styles.grid}>
          {listedProducts.length > 0 ? (
            listedProducts.map((item) => (
              <View key={item.id} style={styles.gridCell}>
                <ProductGridCard
                  item={item}
                  cartQty={getCartQty(item.id)}
                  onPress={() =>
                    navigation.navigate('FoodDetail', {
                      food: {
                        ...item,
                        _id: item.id,
                        imageUrl: item.imageUrl || item.image,
                      },
                    })
                  }
                  onQuickAdd={() =>
                    addToCart({
                      foodId: item.id,
                      name: item.name,
                      price: item.price,
                      imageUrl: item.imageUrl || item.image,
                    })
                  }
                />
              </View>
            ))
          ) : (
            <View style={[styles.emptyCard, { width: '100%' }]}>
              <Text style={styles.emptyText}>
                No products match your selection in {campusMeta.name}.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  subtitle: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 1 },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: UOG_THEME.green,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: UOG_THEME.textDark },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark },
  sectionCount: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textMuted },
  horizontalList: { paddingHorizontal: 16, gap: 12 },

  chipsRow: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  chipActiveGreen: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  chipActiveGold: { backgroundColor: UOG_THEME.amber, borderColor: UOG_THEME.amber },
  chipText: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textDark },
  chipTextActive: { color: '#FFFFFF' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10 },
  gridCell: { width: '50%', padding: 6 },
  emptyCard: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted },

  floatingWrap: { position: 'absolute', bottom: 16, left: 16, right: 16 },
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

export default CampusDetailScreen;
