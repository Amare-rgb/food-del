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

import { useApp } from '../../context/AppContext';
import PriceText from '../../components/PriceText';
import { UOG_THEME } from '../../data/campusData';
import type { Product } from '../../types/types';

const SellerProductsScreen = ({ navigation }: any) => {
  const { activeSeller, products, toggleProductStock, deleteProduct } = useApp();
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  const ownProducts = useMemo(
    () => (activeSeller ? products.filter((p) => p.sellerId === activeSeller.id) : []),
    [products, activeSeller?.id]
  );

  const stockStats = useMemo(() => {
    const inStock = ownProducts.filter((p) => p.inStock).length;
    const out = ownProducts.length - inStock;
    return { total: ownProducts.length, inStock, out };
  }, [ownProducts]);

  const sellerProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ownProducts;
    return ownProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [ownProducts, search]);

  const renderItem = ({ item }: { item: Product }) => (
    <View style={styles.card}>
      <View style={styles.thumbWrap}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbFallback]}>
            <Text style={styles.thumbLetter}>
              {item.name?.[0]?.toUpperCase() || 'P'}
            </Text>
          </View>
        )}
        {!item.inStock && (
          <View style={styles.outOverlay}>
            <Text style={styles.outOverlayText}>OUT</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          {item.isNew ? (
            <View style={styles.newBadge}>
              <Text style={styles.newText}>+ New</Text>
            </View>
          ) : item.isMostSold ? (
            <View style={styles.soldBadge}>
              <Text style={styles.newText}>Most Sold</Text>
            </View>
          ) : null}
        </View>
        {item.description ? (
          <Text style={styles.desc} numberOfLines={1}>
            {item.description}
          </Text>
        ) : null}
        <View style={styles.metaRow}>
          <Text style={styles.catLabel}>{item.category}</Text>
          <Text style={styles.metaDot}>•</Text>
          <PriceText amount={item.price} style={styles.metaPrice} />
        </View>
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
          style={styles.actionPill}
          onPress={() => navigation.navigate('SellerAddEditProduct', { product: item })}
          accessibilityLabel={`Edit ${item.name}`}
        >
          <Text style={styles.actionEditText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionPill, styles.deletePill]}
          onPress={() => setConfirmDelete(item)}
          accessibilityLabel={`Delete ${item.name}`}
        >
          <Text style={styles.actionDeleteText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.headerTitle}>Products</Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {activeSeller?.businessName || 'Campus Store'} • {stockStats.inStock} in stock • {stockStats.out} out
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('SellerAddEditProduct')}
            activeOpacity={0.85}
          >
            <Text style={styles.addBtnText}>+ Add Item</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search your products..."
            placeholderTextColor={UOG_THEME.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <FlatList
        data={sellerProducts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No Products Yet</Text>
            <Text style={styles.emptyText}>
              Tap "+ Add Item" above to add menu items to your store.
            </Text>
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
              Remove "{confirmDelete?.name}" from {activeSeller?.businessName || 'Campus Store'}?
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  headerSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  addBtn: {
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
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: UOG_THEME.textDark },
  clearText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },

  list: { padding: 16, paddingBottom: 24, gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  thumbWrap: { position: 'relative' },
  thumb: { width: 72, height: 72, borderRadius: 14 },
  thumbFallback: {
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbLetter: { fontSize: 22, fontWeight: '800', color: UOG_THEME.green },
  outOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.56)',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outOverlayText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.8 },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 15, fontWeight: '700', color: UOG_THEME.textDark, flexShrink: 1 },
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
  newText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  desc: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  catLabel: { fontSize: 12, color: UOG_THEME.textMuted, fontWeight: '600' },
  metaDot: { fontSize: 12, color: UOG_THEME.textMuted },
  metaPrice: { fontSize: 14, color: UOG_THEME.green, fontWeight: '800' },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  stockLabel: { fontSize: 12, fontWeight: '700' },
  actions: { gap: 8 },
  actionPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: UOG_THEME.greenLight,
    alignItems: 'center',
  },
  deletePill: { backgroundColor: '#FEE2E2' },
  actionEditText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },
  actionDeleteText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  emptyBox: { paddingVertical: 48, alignItems: 'center', gap: 6 },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: UOG_THEME.textDark },
  emptyText: { fontSize: 13, color: UOG_THEME.textMuted, textAlign: 'center' },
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
