import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Switch,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../../context/AppContext';
import { formatPrice } from '../../utils/format';
import { PRODUCT_CATEGORIES, UOG_THEME } from '../../data/campusData';
import type { Product } from '../../types/types';

const SellerProductsScreen = ({ navigation }: any) => {
  const { activeSeller, products, toggleProductStock, deleteProduct } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  const sellerProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (p.sellerId !== activeSeller.id) return false;
      if (selectedCat !== 'All' && p.category !== selectedCat) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, activeSeller.id, selectedCat, search]);

  const renderItem = ({ item }: { item: Product }) => (
    <View style={styles.card}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbFallback]}>
          <Ionicons name="fast-food-outline" size={24} color={UOG_THEME.textMuted} />
        </View>
      )}

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          {item.isNew && (
            <View style={styles.newBadge}>
              <Text style={styles.newText}>+ New</Text>
            </View>
          )}
        </View>
        <Text style={styles.meta}>
          {item.category} • {formatPrice(item.price)}
        </Text>
        <View style={styles.stockRow}>
          <Text
            style={[
              styles.stockLabel,
              { color: item.inStock ? UOG_THEME.openText : UOG_THEME.closedText },
            ]}
          >
            {item.inStock ? 'In Stock' : 'Out of Stock'}
          </Text>
          <Switch
            value={item.inStock}
            onValueChange={() => toggleProductStock(item.id)}
            trackColor={{ false: '#FECACA', true: '#86EFAC' }}
            thumbColor={item.inStock ? UOG_THEME.green : '#DC2626'}
          />
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('SellerAddEditProduct', { product: item })}
        >
          <Ionicons name="create-outline" size={19} color={UOG_THEME.green} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: '#FEE2E2' }]}
          onPress={() => setConfirmDelete(item)}
        >
          <Ionicons name="trash-outline" size={19} color="#DC2626" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Menu & Products</Text>
          <Text style={styles.headerSub}>{activeSeller.businessName}</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('SellerAddEditProduct')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add Item</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={UOG_THEME.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search your products..."
          placeholderTextColor={UOG_THEME.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.chipsRow}>
        {(['All', ...PRODUCT_CATEGORIES] as string[]).map((cat) => {
          const active = selectedCat === cat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSelectedCat(cat)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={sellerProducts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="fast-food-outline" size={36} color={UOG_THEME.textMuted} />
            <Text style={styles.emptyText}>No products yet. Tap "Add Item" to create one.</Text>
          </View>
        }
      />

      <Modal
        visible={Boolean(confirmDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDelete(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete Product?</Text>
            <Text style={styles.modalBody}>
              Remove "{confirmDelete?.name}" from {activeSeller.businessName}?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setConfirmDelete(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDelete}
                onPress={() => {
                  if (confirmDelete) deleteProduct(confirmDelete.id);
                  setConfirmDelete(null);
                }}
              >
                <Text style={styles.modalDeleteText}>Delete</Text>
              </TouchableOpacity>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: UOG_THEME.green,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  addBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: UOG_THEME.textDark },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  chipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  chipText: { fontSize: 12, fontWeight: '600', color: UOG_THEME.textDark },
  chipTextActive: { color: '#FFFFFF' },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  thumb: { width: 68, height: 68, borderRadius: 12 },
  thumbFallback: {
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 15, fontWeight: '700', color: UOG_THEME.textDark, flexShrink: 1 },
  newBadge: {
    backgroundColor: UOG_THEME.amber,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  newText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  meta: { fontSize: 13, color: UOG_THEME.green, fontWeight: '700', marginTop: 2 },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  stockLabel: { fontSize: 12, fontWeight: '700' },
  actions: { gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyBox: { paddingVertical: 48, alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 14, color: UOG_THEME.textMuted },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: UOG_THEME.textDark },
  modalBody: { fontSize: 14, color: UOG_THEME.textMuted, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  modalCancel: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 14, fontWeight: '600', color: UOG_THEME.textMuted },
  modalDelete: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  modalDeleteText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default SellerProductsScreen;
