import type { Campus, SellerProfile, UoGCampus } from '../types/types';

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
  id: string;
  name: string;
  label: string;
  subtitle: string;
  imageUrl: string;
}

const DEFAULT_CAMPUS_IMAGE =
  'https://images.unsplash.com/photo-1562774053-701939374585?w=800';

/**
 * Fallback campuses used when the backend has no campus records yet
 * (or the request fails). `id` is the canonical campus name so it
 * matches `SellerProfile.campus` exactly.
 */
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
    name: 'Atse Fasil',
    label: 'Atse Fasil Campus',
    subtitle: 'Institute of Technology',
    imageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800',
  },
  {
    id: 'GC',
    name: 'GC',
    label: 'GC Campus',
    subtitle: 'Graduate & Continuing Education',
    imageUrl: DEFAULT_CAMPUS_IMAGE,
  },
];

const campusKey = (value: string) => value.trim().toLowerCase();

const toCard = (campus: {
  name: string;
  subtitle?: string | null;
  imageUrl?: string | null;
}): CampusCardMeta => ({
  id: campus.name.trim(),
  name: campus.name.trim(),
  label: `${campus.name.trim()} Campus`,
  subtitle: campus.subtitle?.trim() || 'Campus sellers & shops',
  imageUrl: campus.imageUrl?.trim() || DEFAULT_CAMPUS_IMAGE,
});

/**
 * Builds the campus cards shown on the home screen.
 * Admin-managed campuses (from GET /api/campuses) take priority;
 * when none are available the built-in UoG defaults are used.
 * Any campus referenced by a seller but missing from both lists is
 * appended automatically so new seller campuses still appear.
 */
export const getCampusCards = (
  sellers: SellerProfile[] = [],
  remoteCampuses: Campus[] = []
): CampusCardMeta[] => {
  const cards: CampusCardMeta[] = [];
  const seen = new Set<string>();

  const push = (card: CampusCardMeta) => {
    const key = campusKey(card.name);
    if (!key || seen.has(key)) return;
    seen.add(key);
    cards.push(card);
  };

  const activeRemote = remoteCampuses
    .filter((campus) => campus.isActive !== false && campus.name?.trim())
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  if (activeRemote.length > 0) {
    activeRemote.forEach((campus) => push(toCard(campus)));
  } else {
    UOG_CAMPUSES.forEach(push);
  }

  for (const seller of sellers) {
    const campusName = String(seller.campus || '').trim();
    if (!campusName || seen.has(campusKey(campusName))) continue;
    push(toCard({ name: campusName }));
  }

  return cards;
};

/** Case-insensitive match between a seller's campus string and a card id/name. */
export const campusMatches = (
  sellerCampus: string | undefined,
  cardId: string
): boolean => campusKey(String(sellerCampus || '')) === campusKey(cardId);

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
