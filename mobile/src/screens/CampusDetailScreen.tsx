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
import {
  UOG_THEME,
  campusMatches,
  getCampusCards,
  isLoungeCategory,
  isSellerVisible,
  isShopCategory,
} from '../data/campusData';
import SellerCard from '../components/SellerCard';
import CustomerBottomBar from '../components/CustomerBottomBar';
import type { SellerProfile } from '../types/types';

const CampusDetailScreen = ({ route, navigation }: any) => {
  const { sellers, campuses } = useApp();
  const targetCampus: string = route?.params?.campus || 'Tewodros';

  const campusCards = useMemo(
    () => getCampusCards(sellers, campuses),
    [sellers, campuses]
  );
  const campusMeta = useMemo(
    () => campusCards.find((c) => campusMatches(c.id, targetCampus)) || campusCards[0],
    [campusCards, targetCampus]
  );

  const [searchQuery, setSearchQuery] = useState('');

  const campusSellers = useMemo<SellerProfile[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return sellers.filter((s) => {
      if (!campusMatches(s.campus, campusMeta.id) || !isSellerVisible(s)) return false;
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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ─── Header with Search ─── */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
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
        </View>

        <View style={styles.headerSearchWrap}>
          <Ionicons name="search" size={18} color={UOG_THEME.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search lounges & shops in ${campusMeta.name}...`}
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
  title: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  subtitle: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 1 },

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

  emptyCard: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted },
});

export default CampusDetailScreen;
