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
import PriceText from '../../components/PriceText';
import { PRODUCT_CATEGORIES, UOG_THEME } from '../../data/campusData';
import type { Product } from '../../types/types';
import { sellerService } from '../../services/seller.service';

const QUICK_PRICES = [45, 75, 110, 160];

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
  const [pickedImage, setPickedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [inStock, setInStock] = useState<boolean>(existing?.inStock ?? true);
  const [isNew, setIsNew] = useState<boolean>(existing?.isNew ?? true);
  const [isMostSold, setIsMostSold] = useState<boolean>(
    existing?.isMostSold ?? false
  );
  const [saving, setSaving] = useState(false);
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
        quality: 0.75,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setPickedImage(res.assets[0]);
        setImageUrl(res.assets[0].uri);
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg('Could not open image picker.');
    }
  };

  const handleSave = async () => {
    setErrorMsg(null);
    if (!activeSeller) {
      return setErrorMsg('No store profile is linked to this seller account.');
    }
    if (!name.trim()) {
      return setErrorMsg('Product name is required.');
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return setErrorMsg('Please enter a valid price.');
    }

    setSaving(true);
    try {
      const hostedImageUrl = pickedImage
        ? await sellerService.uploadProductImage({
            uri: pickedImage.uri,
            name: pickedImage.fileName || `food-${Date.now()}.jpg`,
            type: pickedImage.mimeType || 'image/jpeg',
          })
        : imageUrl.trim() || undefined;
      if (hostedImageUrl && !/^https:\/\//i.test(hostedImageUrl)) {
        throw new Error('Please reselect and upload this image before saving; local device paths cannot be published.');
      }
      await upsertProduct({
        id: existing?.id,
        sellerId: existing?.sellerId || activeSeller.id,
        sellerName: activeSeller.businessName,
        sellerCampus: activeSeller.campus,
        name: name.trim(),
        description: description.trim() || undefined,
        price: parsedPrice,
        category,
        imageUrl: hostedImageUrl,
        inStock,
        isNew,
        isMostSold,
        isPopular: existing?.isPopular || isMostSold,
        rating: existing?.rating ?? 4.8,
      });
      navigation.goBack();
    } catch (e: any) {
      setErrorMsg(e?.response?.data?.error || e?.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const previewPrice = Number(price) || 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={UOG_THEME.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {existing ? 'Edit Product' : 'Add New Product'}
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
            <View style={styles.labelRow}>
              <Text style={[styles.label, { marginTop: 0 }]}>Product Image</Text>
              {imageUrl ? (
                <TouchableOpacity
                  onPress={() => {
                    setImageUrl('');
                    setPickedImage(null);
                  }}
                >
                  <Text style={styles.clearLink}>Clear photo</Text>
                </TouchableOpacity>
              ) : null}
            </View>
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
              onChangeText={(value) => {
                setImageUrl(value);
                setPickedImage(null);
              }}
              autoCapitalize="none"
            />

            <Text style={styles.label}>Product Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Special Beyaynetu"
              placeholderTextColor={UOG_THEME.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Price *</Text>
            <View style={styles.priceInputWrap}>
              <TextInput
                style={styles.priceInputField}
                placeholder="e.g. 120"
                placeholderTextColor={UOG_THEME.textMuted}
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
              />
              <Text style={styles.currencySuffix}>ETB</Text>
            </View>

            <View style={styles.presetRow}>
              {QUICK_PRICES.map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={styles.presetChip}
                  onPress={() => setPrice(String(amt))}
                >
                  <PriceText amount={amt} style={styles.presetChipText} />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Category *</Text>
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

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Highlight as "Most Sold"</Text>
              <Switch
                value={isMostSold}
                onValueChange={setIsMostSold}
                trackColor={{ false: '#D1D5DB', true: '#86EFAC' }}
                thumbColor={isMostSold ? UOG_THEME.green : '#9CA3AF'}
              />
            </View>
          </View>

          {/* ─── Live Student Preview Card ─── */}
          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>STUDENT MENU PREVIEW</Text>
            <View style={styles.previewRow}>
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.previewThumb} />
              ) : (
                <View style={[styles.previewThumb, styles.previewThumbEmpty]}>
                  <Ionicons name="fast-food-outline" size={20} color={UOG_THEME.textMuted} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.previewName} numberOfLines={1}>
                  {name.trim() || 'Product Name'}
                </Text>
                <Text style={styles.previewSeller} numberOfLines={1}>
                  From: {activeSeller?.businessName || 'Campus Store'} • {category}
                </Text>
                <PriceText amount={previewPrice} style={styles.previewPrice} />
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.9}
          >
            <Text style={styles.saveBtnText}>
              {existing ? 'Update Product' : 'Publish Product'}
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
  headerTitle: { fontSize: 17, fontWeight: '800', color: UOG_THEME.textDark },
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
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  clearLink: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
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
  priceInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
    paddingHorizontal: 14,
  },
  priceInputField: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: '700',
    color: UOG_THEME.textDark,
  },
  currencySuffix: {
    fontSize: 11,
    fontWeight: '800',
    color: UOG_THEME.textMuted,
    marginLeft: 8,
  },
  presetRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: UOG_THEME.greenLight,
  },
  presetChipText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },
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

  previewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
  },
  previewLabel: { fontSize: 10, fontWeight: '800', color: UOG_THEME.textMuted, letterSpacing: 0.5 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewThumb: { width: 58, height: 58, borderRadius: 12 },
  previewThumbEmpty: {
    backgroundColor: UOG_THEME.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewName: { fontSize: 15, fontWeight: '700', color: UOG_THEME.textDark },
  previewSeller: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  previewPrice: { fontSize: 15, fontWeight: '800', color: UOG_THEME.green, marginTop: 4 },

  saveBtn: {
    backgroundColor: UOG_THEME.green,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
});

export default SellerAddEditProduct;
