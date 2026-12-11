import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { useApp } from '../../context/AppContext';
import { PRODUCT_CATEGORIES, UOG_THEME } from '../../data/campusData';
import type { Product } from '../../types/types';

const SellerAddEditProduct = ({ route, navigation }: any) => {
  const existing: Product | undefined = route?.params?.product;
  const { activeSeller, upsertProduct } = useApp();

  const [name, setName] = useState(existing?.name || '');
  const [price, setPrice] = useState(
    existing?.price !== undefined ? String(existing.price) : ''
  );
  const [description, setDescription] = useState(existing?.description || '');
  const [category, setCategory] = useState<string>(
    existing?.category || PRODUCT_CATEGORIES[0]
  );
  const [imageUrl, setImageUrl] = useState(
    existing?.imageUrl || existing?.image || ''
  );
  const [inStock, setInStock] = useState<boolean>(existing?.inStock ?? true);
  const [isNew, setIsNew] = useState<boolean>(existing?.isNew ?? true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        return setErrorMsg('Media permission denied. You can paste an image URL instead.');
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setImageUrl(res.assets[0].uri);
      }
    } catch {
      setErrorMsg('Could not open image picker.');
    }
  };

  const handleSave = () => {
    setErrorMsg(null);
    if (!name.trim()) {
      return setErrorMsg('Product name is required.');
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return setErrorMsg('Please enter a valid price in ETB.');
    }

    upsertProduct({
      id: existing?.id,
      sellerId: existing?.sellerId || activeSeller.id,
      sellerName: activeSeller.businessName,
      sellerCampus: activeSeller.campus,
      name: name.trim(),
      description: description.trim() || undefined,
      price: parsedPrice,
      category,
      imageUrl: imageUrl.trim() || undefined,
      inStock,
      isNew,
      rating: existing?.rating ?? 4.8,
    });
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {existing ? 'Edit Product' : 'Add Product'}
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.label}>Product Image</Text>
            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.previewImg} />
              ) : (
                <View style={styles.pickerPlaceholder}>
                  <Ionicons name="image-outline" size={30} color={UOG_THEME.green} />
                  <Text style={styles.pickerText}>Tap to pick image from gallery</Text>
                </View>
              )}
            </TouchableOpacity>
            <TextInput
              style={[styles.input, { marginTop: 10 }]}
              placeholder="Or paste Image URL (https://...)"
              placeholderTextColor={UOG_THEME.textMuted}
              value={imageUrl}
              onChangeText={setImageUrl}
              autoCapitalize="none"
            />

            <Text style={styles.label}>Product Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Special Beyaynetu"
              placeholderTextColor={UOG_THEME.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Price (ETB)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 120"
              placeholderTextColor={UOG_THEME.textMuted}
              keyboardType="numeric"
              value={price}
              onChangeText={setPrice}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chipsWrap}>
              {PRODUCT_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ingredients, portion size, or item details..."
              placeholderTextColor={UOG_THEME.textMuted}
              multiline
              numberOfLines={3}
              value={description}
              onChangeText={setDescription}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>In Stock</Text>
              <Switch
                value={inStock}
                onValueChange={setInStock}
                trackColor={{ false: '#FECACA', true: '#86EFAC' }}
                thumbColor={inStock ? UOG_THEME.green : '#DC2626'}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Show "+ New" Tag</Text>
              <Switch
                value={isNew}
                onValueChange={setIsNew}
                trackColor={{ false: '#D1D5DB', true: '#FDE68A' }}
                thumbColor={isNew ? UOG_THEME.amber : '#9CA3AF'}
              />
            </View>
          </View>

          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSave}
            activeOpacity={0.9}
          >
            <Text style={styles.saveBtnText}>
              {existing ? 'Update Product' : 'Save Product'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: UOG_THEME.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: UOG_THEME.textDark },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 12,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#B91C1C' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: UOG_THEME.textDark,
    marginTop: 12,
    marginBottom: 8,
  },
  imagePicker: {
    height: 150,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    backgroundColor: UOG_THEME.background,
  },
  previewImg: { width: '100%', height: '100%' },
  pickerPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  pickerText: { fontSize: 13, fontWeight: '600', color: UOG_THEME.green },
  input: {
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: UOG_THEME.textDark,
    backgroundColor: UOG_THEME.background,
  },
  textArea: { minHeight: 82, textAlignVertical: 'top' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    backgroundColor: '#FFFFFF',
  },
  chipActive: { backgroundColor: UOG_THEME.green, borderColor: UOG_THEME.green },
  chipText: { fontSize: 13, fontWeight: '600', color: UOG_THEME.textDark },
  chipTextActive: { color: '#FFFFFF' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  switchLabel: { fontSize: 14, fontWeight: '600', color: UOG_THEME.textDark },
  saveBtn: {
    backgroundColor: UOG_THEME.green,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
});

export default SellerAddEditProduct;
