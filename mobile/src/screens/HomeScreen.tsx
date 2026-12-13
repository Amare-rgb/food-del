import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  TextInput,
  RefreshControl,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useApp } from '../context/AppContext';
import { apiClient, ENDPOINTS, API_URL } from '../utils/api';
import {
  UOG_CAMPUSES,
  UOG_THEME,
  isLoungeCategory,
  isSellerVisible,
  isShopCategory,
  type CampusCardMeta,
} from '../data/campusData';
import SellerCard from '../components/SellerCard';
import ProductGridCard from '../components/ProductGridCard';
import type { Product, SellerProfile } from '../types/types';

const POPULAR_MARKET_CATEGORIES = new Set([
  'lunch',
  'snacks',
  'drinks',
  'food',
  'breakfast',
  'dinner',
  'beverages',
  'juice',
]);

const SERVER_URL = API_URL.replace(/\/api\/?$/, '');

const getImageUri = (path?: string | null): string | null => {
  if (!path || !path.trim()) return null;
  if (/^(https?:|file:|content:|data:)/i.test(path)) return path;
  return `${SERVER_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

const toList = (res: any, key?: string): any[] => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (key && Array.isArray(res?.[key])) return res[key];
  if (key && Array.isArray(res?.data?.[key])) return res.data[key];
  if (Array.isArray(res?.results)) return res.results;
  return [];
};

/**
 * Interleave products across different campus lounges and shops so Popular Market
 * surfaces variety from Tewodros, Maraki, and Atse Fasil vendors first.
 */
const interleaveByVendor = (items: Product[]): Product[] => {
  const buckets = new Map<string, Product[]>();
  for (const item of items) {
    const key = item.sellerId || item.sellerName || 'other';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(item);
  }
  const queues = Array.from(buckets.values());
  const mixed: Product[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const q of queues) {
      const next = q.shift();
      if (next) {
        mixed.push(next);
        added = true;
      }
    }
  }
  return mixed;
};

const HomeScreen = ({ navigation }: any) => {
  const {
    user,
    token,
    refreshUser,
    cart,
    addToCart,
    setCampus,
    sellers,
    products,
  } = useApp();

  const [backendProducts, setBackendProducts] = useState<Product[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifModalVisible, setNotifModalVisible] = useState(false);

  const visibleSellers = useMemo<SellerProfile[]>(
    () => sellers.filter((s) => isSellerVisible(s)),
    [sellers]
  );

  const fetchPopularMarket = useCallback(async () => {
    try {
      const res = await apiClient.get<any>(ENDPOINTS.MARKETPLACE_PRODUCTS);
      const list = toList(res, 'foods');

      const activeList = sellers.filter((s) => isSellerVisible(s));
      const mapped: Product[] = list.map((f: any, idx: number) => {
        const assignedSeller =
          activeList.find((s) => s.id === f.sellerId) ||
          activeList[idx % Math.max(1, activeList.length)];
        return {
          id: String(f.id || f._id),
          _id: String(f._id || f.id),
          sellerId: f.sellerId || assignedSeller?.id || '',
          sellerName: f.sellerName || assignedSeller?.businessName || 'Campus Seller',
          sellerCampus: f.sellerCampus || f.campus || assignedSeller?.campus || '',
          sellerDeliveryFee: Number(f.sellerDeliveryFee ?? 0),
          name: f.name,
          description: f.description,
          price: Number(f.price || 0),
          category: f.category?.name || f.category || 'Lunch',
          imageUrl: getImageUri(f.imageUrl || f.image) || undefined,
          inStock: f.isAvailable !== false && f.inStock !== false,
          isNew: Boolean(f.isNew),
          isPopular: Boolean(f.isPopular),
          isMostSold: Boolean(f.isMostSold),
          rating: Number(f.rating ?? 0),
        };
      });
      setBackendProducts(mapped);
      setFeedError(null);
    } catch (error) {
      console.error('Marketplace load error:', error);
      setFeedError('Could not load marketplace products. Pull to retry.');
    } finally {
      setIsRefreshing(false);
      setFeedLoading(false);
    }
  }, [sellers]);

  useEffect(() => {
    fetchPopularMarket();
  }, [fetchPopularMarket]);

  useFocusEffect(
    useCallback(() => {
      fetchPopularMarket();
      if (token) refreshUser?.();
    }, [token, fetchPopularMarket])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchPopularMarket();
    if (token) refreshUser?.();
  };

  const campusStats = useMemo(() => {
    const map: Record<string, { lounges: number; shops: number }> = {};
    for (const c of UOG_CAMPUSES) {
      map[c.id] = { lounges: 0, shops: 0 };
    }
    for (const s of visibleSellers) {
      if (!map[s.campus]) continue;
      if (isLoungeCategory(s.category)) map[s.campus].lounges += 1;
      else if (isShopCategory(s.category)) map[s.campus].shops += 1;
    }
    return map;
  }, [visibleSellers]);

  const sellerById = useMemo(() => {
    const map = new Map<string, SellerProfile>();
    for (const s of visibleSellers) map.set(s.id, s);
    return map;
  }, [visibleSellers]);

  const query = searchQuery.trim().toLowerCase();
  const isSearching = query.length > 0;

  const filteredCampuses = useMemo<CampusCardMeta[]>(() => {
    if (!query) return UOG_CAMPUSES;
    return UOG_CAMPUSES.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.label.toLowerCase().includes(query) ||
        c.subtitle.toLowerCase().includes(query)
    );
  }, [query]);

  const matchingSellers = useMemo<SellerProfile[]>(() => {
    if (!query) return [];
    return visibleSellers.filter(
      (s) =>
        s.businessName.toLowerCase().includes(query) ||
        s.category.toLowerCase().includes(query) ||
        String(s.campus).toLowerCase().includes(query)
    );
  }, [visibleSellers, query]);

  const allMarketProducts = useMemo<Product[]>(() => {
    const campusItems = products.filter(
      (p) => p.inStock && sellerById.has(p.sellerId)
    );
    const seen = new Set(campusItems.map((p) => p.id));
    const extraBackend = backendProducts.filter(
      (p) => p.inStock && sellerById.has(p.sellerId) && !seen.has(p.id)
    );
    return interleaveByVendor([...campusItems, ...extraBackend]);
  }, [products, backendProducts, sellerById]);

  const popularMarketProducts = useMemo<Product[]>(() => {
    if (query) {
      return allMarketProducts.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          (item.sellerName || '').toLowerCase().includes(query) ||
          String(item.sellerCampus || '').toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query)
      );
    }

    // Curated Popular Market: only New & Most Sold Food/Drinks, 1 signature item per lounge/shop
    const seenVendors = new Set<string>();
    return allMarketProducts.filter((item) => {
      if (!sellerById.has(item.sellerId)) return false;
      const isFoodOrDrink = POPULAR_MARKET_CATEGORIES.has(
        item.category.trim().toLowerCase()
      );
      if (!isFoodOrDrink) return false;
      if (!item.isNew && !item.isMostSold && !item.isPopular) return false;
      if (seenVendors.has(item.sellerId)) return false;
      seenVendors.add(item.sellerId);
      return true;
    });
  }, [allMarketProducts, sellerById, query]);

  const getCartQty = (productId: string) =>
    cart.find((c) => c.foodId === productId)?.quantity || 0;

  const handleOpenCampus = async (item: CampusCardMeta) => {
    await setCampus(item.id);
    navigation.navigate('CampusDetail', { campus: item.id });
  };

  const renderCampusCard = ({ item }: { item: CampusCardMeta }) => {
    const counts = campusStats[item.id] || { lounges: 0, shops: 0 };

    return (
      <TouchableOpacity
        style={styles.campusCard}
        activeOpacity={0.9}
        onPress={() => handleOpenCampus(item)}
      >
        <View style={styles.campusImgWrap}>
          <Image source={{ uri: item.imageUrl }} style={styles.campusImage} />
          <View style={styles.campusBadge}>
            <Text style={styles.campusBadgeText}>• Active</Text>
          </View>
        </View>

        <View style={styles.campusBody}>
          <Text style={styles.campusName} numberOfLines={1}>
            {item.label}
          </Text>
          <Text style={styles.campusSub} numberOfLines={1}>
            {item.subtitle}
          </Text>

          <View style={styles.campusFooter}>
            <Text style={styles.countsText} numberOfLines={1}>
              {counts.lounges} Lounges • {counts.shops} Shops
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const displayName = user?.name || 'UoG Campus Delivery';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[UOG_THEME.green]}
            tintColor={UOG_THEME.green}
          />
        }
      >
        {/* ─── Top Header: Only Logo, Name, and Notification ─── */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Image
              source={require('../public/logo.jpeg')}
              style={styles.logoImage}
              resizeMode="cover"
            />
            <Text style={styles.headerName} numberOfLines={1}>
              {displayName}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => setNotifModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="notifications-outline" size={21} color={UOG_THEME.textDark} />
            <View style={styles.bellDot} />
          </TouchableOpacity>
        </View>

        {/* ─── 3 Campuses Horizontal Scroll Grid ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>UoG Campuses</Text>
          <Text style={styles.sectionCount}>Tap a campus to explore</Text>
        </View>

        {filteredCampuses.length > 0 ? (
          <FlatList
            data={filteredCampuses}
            keyExtractor={(item) => item.id}
            renderItem={renderCampusCard}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          />
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No matching campuses found.</Text>
          </View>
        )}

        {/* ─── Middle Search Bar ─── */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={19} color={UOG_THEME.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search lounges, shops, or items..."
            placeholderTextColor={UOG_THEME.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={UOG_THEME.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* ─── Matching Lounges & Shops (shown when searching) ─── */}
        {isSearching && matchingSellers.length > 0 && (
          <React.Fragment>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Matching Lounges & Shops</Text>
              <Text style={styles.sectionCount}>{matchingSellers.length} found</Text>
            </View>
            <FlatList
              data={matchingSellers}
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
          </React.Fragment>
        )}

        {/* ─── Popular Market within Home ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {isSearching ? 'Matching Market Items' : 'Popular Market'}
          </Text>
          <Text style={styles.sectionCount}>
            {popularMarketProducts.length} items
          </Text>
        </View>

        {feedError ? (
          <TouchableOpacity
            style={[styles.emptyCard, { width: '100%' }]}
            onPress={onRefresh}
            accessibilityRole="button"
          >
            <Text style={styles.emptyText}>{feedError}</Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.grid}>
          {popularMarketProducts.length > 0 ? (
            popularMarketProducts.map((item) => (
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
                  onAddToCart={() =>
                    addToCart({
                      foodId: item.id,
                      name: item.name,
                      price: item.price,
                      imageUrl: item.imageUrl || item.image,
                      sellerId: item.sellerId,
                      sellerDeliveryFee: item.sellerDeliveryFee,
                    })
                  }
                />
              </View>
            ))
          ) : (
            <View style={[styles.emptyCard, { width: '100%' }]}>
              {feedLoading ? (
                <ActivityIndicator color={UOG_THEME.green} />
              ) : (
                <Text style={styles.emptyText}>
                  {query
                    ? 'No marketplace items match your filter.'
                    : 'No marketplace products are available yet.'}
                </Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* ─── Notifications Modal ─── */}
      <Modal
        visible={notifModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.notifCard}>
            <View style={styles.notifHeader}>
              <Text style={styles.notifTitle}>Campus Updates</Text>
              <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                <Ionicons name="close" size={22} color={UOG_THEME.textDark} />
              </TouchableOpacity>
            </View>
            <View style={styles.notifItem}>
              <Text style={styles.notifText}>
                {visibleSellers.length} verified lounges & shops are active across Tewodros, Maraki, and Atse Fasil campuses.
              </Text>
            </View>
            <View style={styles.notifItem}>
              <Text style={styles.notifText}>
                Tap the cart icon on any item to add it straight to your cart, or tap a campus to browse its lounges and shops.
              </Text>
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
    paddingTop: 12,
    paddingBottom: 6,
    gap: 10,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoImage: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  headerName: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: UOG_THEME.textDark,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: UOG_THEME.amber,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 8,
  },
  popularTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  sectionCount: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textMuted },

  horizontalList: { paddingHorizontal: 16, gap: 12 },
  campusCard: {
    width: 210,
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
  campusImgWrap: { position: 'relative' },
  campusImage: { width: '100%', height: 110 },
  campusBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: UOG_THEME.openBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  campusBadgeText: { fontSize: 10, fontWeight: '700', color: UOG_THEME.openText },
  campusBody: { padding: 12 },
  campusName: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark },
  campusSub: { fontSize: 11, color: UOG_THEME.textMuted, marginTop: 2 },
  campusFooter: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  countsText: { fontSize: 11, fontWeight: '700', color: UOG_THEME.green },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    width: '92%',
    maxWidth: 520,
    backgroundColor: '#FFFFFF',
    marginTop: 14,
    marginBottom: 2,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  searchInput: { flex: 1, fontSize: 14, color: UOG_THEME.textDark },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
  },
  gridCell: { width: '50%', padding: 6 },
  emptyCard: {
    marginHorizontal: 16,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  notifCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  notifTitle: { fontSize: 17, fontWeight: '700', color: UOG_THEME.textDark },
  notifItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  notifText: { flex: 1, fontSize: 13, color: UOG_THEME.textDark, lineHeight: 19 },
});

export default HomeScreen;
