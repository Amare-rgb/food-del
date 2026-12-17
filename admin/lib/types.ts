export type OrderStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "preparing"
  | "ready_for_pickup"
  | "picked_up"
  | "on_the_way"
  | "delivered"
  | "cancelled";

export type UserRole = "customer" | "courier" | "rider" | "seller" | "admin";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string | null;
  phone?: string | null;
  campus?: string | null;
  createdAt?: string;
}

export interface Order {
  id: string;
  status: OrderStatus;
  totalAmount?: number;
  total?: number;
  createdAt: string;
  campus?: string;
  deliveryAddr?: string;
  deliveryFee?: number;
  customer?: { name?: string; email?: string; phone?: string };
  user?: { name?: string; email?: string; phone?: string };
  items?: Array<{ name?: string; quantity?: number }>;
}

export interface Food {
  id: string;
  sellerId?: string;
  sellerName?: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  categoryId?: string;
  category?: string;
  rating?: number;
  isPopular?: boolean;
  isNew?: boolean;
  isMostSold?: boolean;
  isAvailable?: boolean;
  inStock?: boolean;
}

export interface FoodCategory {
  id: string;
  name: string;
  icon?: string;
  itemCount?: number;
}

export interface Seller {
  id: string;
  userId?: string;
  ownerName?: string;
  ownerEmail?: string;
  businessName: string;
  category: string;
  campus: string;
  phone: string;
  landmark?: string;
  operatingHours?: string;
  imageUrl?: string;
  bannerUrl?: string;
  isApproved: boolean;
  isOpen: boolean;
  description?: string;
  deliveryTime?: string;
  subscriptionExpiry: string;
  subscriptionPlan?: string;
  deliveryFee?: number;
}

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

export interface DeliveryRegion {
  id: string;
  sellerId: string;
  name: string;
  description?: string | null;
  deliveryFee: number;
  isActive: boolean;
  seller?: Pick<Seller, "id" | "businessName" | "campus">;
}

export interface OrderStats {
  totalOrders: number;
  pending: number;
  approved: number;
  rejected: number;
  preparing: number;
  pickedUp: number;
  onTheWay: number;
  delivered: number;
  cancelled: number;
  revenue: number;
  todayOrders: number;
  todayRevenue: number;
}
