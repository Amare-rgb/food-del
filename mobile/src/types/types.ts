// ═══════════════════════════════════════════════════════════
// App-wide Type Definitions — UoG Campus Delivery
// Location: src/types/types.ts
// ═══════════════════════════════════════════════════════════

// ─── UoG Campuses & Categories ───
export type UoGCampus = 'Tewodros' | 'Maraki' | 'Atse Fasil' | 'GC';

export type SellerCategory =
  | 'Lounge/Cafe'
  | 'Stationery'
  | 'Mini-Shop'
  | 'Juice Bar';

export type ProductCategory = 'Lunch' | 'Snacks' | 'Stationery' | 'Drinks';

// ─── Roles (supports new uppercase & legacy lowercase values) ───
export type Role =
  | 'CUSTOMER'
  | 'SELLER'
  | 'RIDER'
  | 'ADMIN'
  | 'customer'
  | 'seller'
  | 'rider'
  | 'courier'
  | 'admin';

// ─── Campus (admin-managed campus cards on the home screen) ───
export interface Campus {
  id: string;
  name: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Seller Profile ───
export interface SellerProfile {
  id: string;
  _id?: string;
  userId?: string;
  ownerName?: string;
  businessName: string;
  category: SellerCategory | string;
  campus: UoGCampus | string;
  landmark?: string;
  operatingHours?: string;
  phone: string;
  payoutPhone?: string;
  description?: string;
  imageUrl?: string;
  bannerUrl?: string;
  licenseUrl?: string;
  rating?: number;
  deliveryTime?: string;
  deliveryFee?: number;
  isOpen: boolean;
  isApproved: boolean;
  subscriptionPlan?: 'Monthly' | 'Quarterly';
  subscriptionExpiry: string; // ISO date string; must be > now & isApproved === true to show publicly
  createdAt?: string;
  updatedAt?: string;
}

export interface DeliveryRegion {
  id: string;
  sellerId: string;
  name: string;
  description?: string | null;
  deliveryFee: number;
  isActive: boolean;
}

// ─── User ───
export interface User {
  id: string;
  _id?: string; // legacy compatibility
  name: string;
  email: string;
  role: Role;
  phone?: string;
  avatarUrl?: string;
  campus?: UoGCampus | string;
  dormBlock?: string;
  dormRoom?: string;
  staffOrStudentId?: string;
  sellerProfile?: SellerProfile;
  fcmToken?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Product (Seller Catalog / Campus Feed Item) ───
export interface Product {
  id: string;
  _id?: string;
  sellerId: string;
  sellerName?: string;
  sellerCampus?: UoGCampus | string;
  name: string;
  description?: string;
  price: number; // ETB
  category: ProductCategory | string;
  imageUrl?: string;
  image?: string; // legacy compatibility
  inStock: boolean;
  isNew?: boolean;
  isPopular?: boolean;
  isMostSold?: boolean;
  rating?: number;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Category (Legacy / Existing Home Compatibility) ───
export interface Category {
  id: string;
  name: string;
  icon: string;
  imageUrl?: string;
}

// ─── Restaurant (Legacy / Existing Compatibility) ───
export interface Restaurant {
  id: string;
  _id?: string;
  name: string;
  image: string;
  lat?: number;
  lng?: number;
  rating?: number;
  deliveryTime?: string;
  deliveryFee?: number;
  distance?: string;
  category?: string;
  isOpen?: boolean;
}

// ─── Food / MenuItem (Legacy / Existing Compatibility) ───
export interface Food {
  id: string;
  _id?: string;
  restaurantId: string;
  sellerId?: string;
  sellerName?: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  imageUrl?: string;
  rating?: number;
  category?: string;
  isPopular?: boolean;
  inStock?: boolean;
  isNew?: boolean;
}

// ─── Cart Item ───
export interface CartItem {
  id?: string;
  _id?: string;
  foodId: string;
  sellerId?: string;
  sellerName?: string;
  restaurantId?: string;
  restaurantName?: string;
  name: string;
  price: number;
  image?: string;
  imageUrl?: string;
  quantity: number;
}

// ─── Order ───
export type OrderStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'preparing'
  | 'ready_for_pickup'
  | 'picked_up'
  | 'on_the_way'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'PICKED_UP'
  | 'ON_THE_WAY'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderItemSnapshot {
  id?: string;
  foodId?: string;
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

export interface Order {
  id: string;
  _id?: string;
  customerId?: string;
  sellerId?: string;
  sellerName?: string;
  seller?: Partial<SellerProfile>;
  courierId?: string;
  riderId?: string;
  restaurantId?: string;
  restaurantName?: string;
  restaurant?: {
    id: string;
    name: string;
    image?: string;
  };
  courier?: {
    id: string;
    name: string;
    phone?: string;
  };
  rider?: {
    id: string;
    name: string;
    phone?: string;
  };
  user?: {
    id?: string;
    name: string;
    phone?: string;
  };
  items: OrderItemSnapshot[] | any[] | number;
  total?: number;
  totalAmount?: number;
  deliveryFee?: number;
  cashToCollect?: number;
  status: OrderStatus;
  paymentMethod?: 'cash' | 'chapa' | 'telebirr' | string;
  paymentStatus?: 'pending' | 'paid' | 'failed' | string;
  txRef?: string;
  paidAt?: string | null;
  campus?: UoGCampus | string;
  dormBlock?: string;
  dormRoom?: string;
  deliveryAddr?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  date?: string;
}

// ─── Seller Analytics (PostgreSQL-backed Overview Graphs) ───
export interface SellerAnalytics {
  summary: {
    totalOrders: number;
    validOrders: number;
    pendingOrders: number;
    preparingOrders: number;
    readyOrders: number;
    deliveredOrders: number;
    rejectedOrders: number;
    totalRevenue: number;
    todayRevenue: number;
    todayOrders: number;
    uniqueCustomers: number;
    totalProducts: number;
    inStockProducts: number;
    outOfStockProducts: number;
  };
  dailyTrend: {
    dateKey: string;
    label: string;
    revenue: number;
    orders: number;
  }[];
  statusBreakdown: {
    key: string;
    label: string;
    count: number;
    color: string;
  }[];
  topProducts: {
    name: string;
    quantity: number;
    revenue: number;
  }[];
  categoryStock: {
    category: string;
    inStock: number;
    outOfStock: number;
    total: number;
  }[];
  paymentBreakdown: {
    method: string;
    count: number;
    amount: number;
  }[];
}
