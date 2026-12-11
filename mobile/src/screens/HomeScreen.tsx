import React, { useCallback, useMemo, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useApp } from '../context/AppContext';
import { formatPrice } from '../utils/format';
import {
  UOG_CAMPUSES,
  UOG_THEME,
  isLoungeCategory,
  isSellerVisible,
  isShopCategory,
  type CampusCardMeta,
} from '../data/campusData';
import CampusLocationModal from '../components/CampusLocationModal';
import SellerCard from '../components/SellerCard';
import ProductGridCard from '../components/ProductGridCard';
import type { Product, SellerProfile } from '../types/types';

const HomeScreen = ({ navigation }: any) => {
  const {
    user,
    token,
    refreshUser,
    cart,
    cartCount,
    cartTotal,
    addToCart,
    campus,
    setCampus,
    dormBlock,
    dormRoom,
    setDormLocation,
    sellers,
    products,
  } = useApp();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [campusModalVisible, setCampusModalVisible] = useState(false);
  const [notifModalVisible, setNotifModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (token) refreshUser?.();
    }, [token])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    if (token) refreshUser?.();
    setTimeout(() => setIsRefreshing(false), 300);
  };

  const visibleSellers = useMemo<SellerProfile[]>(
    () => sellers.filter((s) => isSellerVisible(s)),
    [sellers]
  );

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

  const visibleSellerIds = useMemo(
    () => new Set(visibleSellers.map((s) => s.id)),
    [visibleSellers]
  );

  const popularMarketProducts = useMemo<Product[]>(() => {
    return products.filter((p) => {
      if (!p.inStock || !visibleSellerIds.has(p.sellerId)) return false;
      if (query) {
        return (
          p.name.toLowerCase().includes(query) ||
          (p.sellerName || '').toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query)
        );
      }
      return Boolean(p.isPopular || p.isNew);
    });
  }, [products, visibleSellerIds, query]);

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
            <View style={styles.enterPill}>
              <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
            </View>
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
        contentContainerStyle={{ paddingBottom: cartCount > 0 ? 96 : 28 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[UOG_THEME.green]}
            tintColor={UOG_THEME.green}
          />
        }
      >
        {/* ─── Top Header: Only Name + Notification ─── */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.nameBlock}
            activeOpacity={0.8}
            onPress={() => setCampusModalVisible(true)}
          >
            <View style={styles.campusPin}>
              <Ionicons name="school" size={18} color={UOG_THEME.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerName} numberOfLines={1}>
                {displayName}
              </Text>
              <View style={styles.subRow}>
                <Text style={styles.headerSub} numberOfLines={1}>
                  {campus} Campus{dormBlock ? ` • ${dormBlock}` : ''}
                </Text>
                <Ionicons name="chevron-down" size={14} color={UOG_THEME.textMuted} />
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => setNotifModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="notifications-outline" size={21} color={UOG_THEME.textDark} />
            <View style={styles.bellDot} />
          </TouchableOpacity>
        </View>

        {/* ─── Search Bar ─── */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={19} color={UOG_THEME.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search campuses, lounges, shops, or items..."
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

        {/* ─── 3 Campuses Horizontal Scroll Grid ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>UoG Campuses</Text>
          <Text style={styles.sectionCount}>Swipe & tap a campus</Text>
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
          <View style={styles.popularTitleRow}>
            <Ionicons name="flame" size={19} color={UOG_THEME.amber} />
            <Text style={styles.sectionTitle}>
              {isSearching ? 'Matching Market Items' : 'Popular Market'}
            </Text>
          </View>
          <Text style={styles.sectionCount}>
            {popularMarketProducts.length} items
          </Text>
        </View>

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
              <Text style={styles.emptyText}>No popular market items match your search.</Text>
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

      {/* ─── Campus & Dorm Selector Modal ─── */}
      <CampusLocationModal
        visible={campusModalVisible}
        onClose={() => setCampusModalVisible(false)}
        currentCampus={campus}
        currentBlock={dormBlock}
        currentRoom={dormRoom}
        onSave={async (nextCampus, block, room) => {
          await setCampus(nextCampus);
          await setDormLocation(block, room);
        }}
      />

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
              <Ionicons name="checkmark-circle" size={20} color={UOG_THEME.green} />
              <Text style={styles.notifText}>
                {visibleSellers.length} verified lounges & shops are active across Tewodros, Maraki, and Atse Fasil campuses.
              </Text>
            </View>
            <View style={styles.notifItem}>
              <Ionicons name="flash" size={20} color={UOG_THEME.amber} />
              <Text style={styles.notifText}>
                Scroll horizontally to pick your campus, or add trending items directly from Popular Market.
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
    paddingBottom: 8,
    gap: 10,
  },
  nameBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  campusPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerName: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, flexShrink: 1 },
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

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: UOG_THEME.textDark },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  popularTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  sectionCount: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textMuted },

  horizontalList: { paddingHorizontal: 16, gap: 12 },
  campusCard: {
    width: 215,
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
  campusImage: { width: '100%', height: 114 },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 6,
  },
  countsText: { flex: 1, fontSize: 11, fontWeight: '700', color: UOG_THEME.green },
  enterPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
  },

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
