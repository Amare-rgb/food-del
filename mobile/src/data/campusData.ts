import type { SellerProfile, UoGCampus } from '../types/types';

export const UOG_THEME = {
  green: '#1B5E20',
  greenLight: '#E8F5E9',
  gold: '#E5A93C',
  amber: '#F59E0B',
  goldLight: '#FEF3C7',
  background: '#F8F9FA',
  card: '#FFFFFF',
  textDark: '#1F2937',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  openBg: '#DCFCE7',
  openText: '#15803D',
  closedBg: '#FEE2E2',
  closedText: '#B91C1C',
} as const;

export interface CampusCardMeta {
  id: UoGCampus;
  name: string;
  label: string;
  subtitle: string;
  imageUrl: string;
}

export const UOG_CAMPUSES: CampusCardMeta[] = [
  {
    id: 'Tewodros',
    name: 'Tewodros',
    label: 'Tewodros Campus',
    subtitle: 'Main Science & Humanities',
    imageUrl: 'https://images.unsplash.com/photo-1562774053-701939374585?w=800',
  },
  {
    id: 'Maraki',
    name: 'Maraki',
    label: 'Maraki Campus',
    subtitle: 'Social Sciences & Law',
    imageUrl: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800',
  },
  {
    id: 'Atse Fasil',
    name: 'Fasil',
    label: 'Atse Fasil Campus',
    subtitle: 'Institute of Technology',
    imageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800',
  },
];

export const CAMPUS_CATEGORY_CHIPS = [
  '+ Newly Added',
  'All Items',
  'Lunch',
  'Snacks',
  'Stationery',
  'Drinks',
] as const;

export const SELLER_CATEGORIES = [
  'Lounge/Cafe',
  'Stationery',
  'Mini-Shop',
  'Juice Bar',
] as const;

export const PRODUCT_CATEGORIES = [
  'Lunch',
  'Snacks',
  'Stationery',
  'Drinks',
] as const;

export const isLoungeCategory = (category?: string): boolean => {
  const c = (category || '').toLowerCase();
  return c.includes('lounge') || c.includes('cafe') || c.includes('juice');
};

export const isShopCategory = (category?: string): boolean => !isLoungeCategory(category);

/**
 * Visibility Rule:
 * A seller's lounge/shop and products ONLY appear on Student/Guest feeds
 * if `isApproved === true` AND `subscriptionExpiry > currentDate`.
 */
export const isSellerVisible = (
  seller?: Partial<SellerProfile> | null,
  now: Date = new Date()
): boolean => {
  if (!seller || seller.isApproved !== true || !seller.subscriptionExpiry) {
    return false;
  }
  const expiryTime = new Date(seller.subscriptionExpiry).getTime();
  return Number.isFinite(expiryTime) && expiryTime > now.getTime();
};
