import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../services/auth.service';
import {
  orderService,
  PaymentMethod, // ✅ import the type that fixes the TS error
} from '../services/order.service';
import type {
  Order as CampusOrder,
  Product,
  Role as AppRole,
  SellerProfile,
  UoGCampus,
  User as CampusUser,
} from '../types/types';
import {
  INITIAL_CAMPUS_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SELLERS,
} from '../data/campusData';

// ═══════════════════════════════════════════
// Types
// ═══════════════════════════════════════════

// ✅ Supports UoG roles (CUSTOMER, SELLER, RIDER, ADMIN) + legacy lowercase values
export type Role = AppRole;

export interface User {
  id: string;
  _id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  avatarUrl?: string; // ✅ renamed from `avatar`
  campus?: UoGCampus | string;
  dormBlock?: string;
  dormRoom?: string;
  staffOrStudentId?: string;
  sellerProfile?: SellerProfile;
}

export interface CartItem {
  foodId: string;
  name: string;
  price: number;
  imageUrl?: string; // ✅ renamed from `image`
  quantity: number;
}

export interface DeliveryAddress {
  street?: string;
  city?: string;
  phone?: string;
  address?: string;
  lat?: number;
  lng?: number;
}

export interface Order {
  id: string;
  _id: string;
  total: number;
  totalAmount: number;
  status: string;
  items: any[];
  createdAt: string;
  deliveryAddr?: string;
  deliveryLat?: number;
  deliveryLng?: number;
}

// ═══════════════════════════════════════════
// Context type
// ═══════════════════════════════════════════

interface AppContextType {
  user: User | null;
  token: string | null;
  cart: CartItem[];
  favorites: CartItem[];
  orders: Order[];
  cartTotal: number;
  cartCount: number;
  loading: boolean;
  isAdmin: boolean;
  isCustomerView: boolean;
  setIsCustomerView: (value: boolean) => void;
  campus: UoGCampus | string;
  setCampus: (campus: UoGCampus | string) => Promise<void>;
  dormBlock: string;
  dormRoom: string;
  setDormLocation: (block: string, room: string) => Promise<void>;

  // Cart
  addToCart: (item: {
    foodId: string;
    name: string;
    price: number;
    imageUrl?: string; // ✅
  }) => Promise<void>;
  removeFromCart: (foodId: string) => Promise<void>;
  updateQuantity: (foodId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleFavorite: (item: {
    foodId: string;
    name: string;
    price: number;
    imageUrl?: string; // ✅
  }) => Promise<void>;

  // Auth
  login: (email: string, password: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string,
    phone?: string
  ) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;

  // Orders
  placeOrder: (data: {
    paymentMethod: PaymentMethod; // ✅ narrowed from `string`
    deliveryAddress: DeliveryAddress;
    deliveryLat?: number;
    deliveryLng?: number;
    deliveryAddr?: string;
    notes?: string;
  }) => Promise<Order>;
  refreshOrders: () => Promise<void>;

  // Campus Multi-Vendor & Delivery State
  sellers: SellerProfile[];
  products: Product[];
  campusOrders: CampusOrder[];
  activeSeller: SellerProfile;
  riders: CampusUser[];
  registerSeller: (data: {
    businessName: string;
    category: string;
    campus: UoGCampus | string;
    phone: string;
    licenseUrl?: string;
  }) => Promise<SellerProfile>;
  toggleSellerOpen: (sellerId: string, nextOpen?: boolean) => void;
  approveSeller: (sellerId: string, subscriptionDays?: number) => void;
  renewSellerSubscription: (sellerId: string, days?: number) => void;
  upsertProduct: (
    data: Omit<Product, 'id' | 'sellerId'> & { id?: string; sellerId?: string }
  ) => Product;
  toggleProductStock: (productId: string) => void;
  deleteProduct: (productId: string) => void;
  updateCampusOrderStatus: (orderId: string, status: CampusOrder['status']) => void;
  registerRider: (data: {
    name: string;
    phone: string;
    staffOrStudentId: string;
    campus: UoGCampus | string;
    password: string;
  }) => CampusUser;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// ═══════════════════════════════════════════
// Provider
// ═══════════════════════════════════════════

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCustomerView, setIsCustomerView] = useState(false);
  const [campus, setCampusState] = useState<UoGCampus | string>('Tewodros');
  const [dormBlock, setDormBlock] = useState('');
  const [dormRoom, setDormRoom] = useState('');
  const [sellers, setSellers] = useState<SellerProfile[]>(INITIAL_SELLERS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [campusOrders, setCampusOrders] = useState<CampusOrder[]>(INITIAL_CAMPUS_ORDERS);
  const [riders, setRiders] = useState<CampusUser[]>([
    {
      id: 'rider-1',
      name: 'Dawit Kebede',
      email: 'dawit.rider@uog.edu.et',
      role: 'RIDER',
      phone: '+251918993344',
      campus: 'Tewodros',
      staffOrStudentId: 'UOG/R/0412',
    },
  ]);

  // ─── Bootstrap ───
  useEffect(() => {
    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bootstrap = async () => {
    try {
      const [storedToken, storedUser, storedCart, storedFav, storedCampus, storedDorm] =
        await Promise.all([
          AsyncStorage.getItem('token'),
          AsyncStorage.getItem('user'),
          AsyncStorage.getItem('cart'),
          AsyncStorage.getItem('favorites'),
          AsyncStorage.getItem('uog_campus'),
          AsyncStorage.getItem('uog_dorm'),
        ]);

      if (storedCart) setCart(JSON.parse(storedCart));
      if (storedFav) setFavorites(JSON.parse(storedFav));
      if (storedCampus) setCampusState(storedCampus);
      if (storedDorm) {
        try {
          const parsedDorm = JSON.parse(storedDorm);
          if (parsedDorm?.block) setDormBlock(parsedDorm.block);
          if (parsedDorm?.room) setDormRoom(parsedDorm.room);
        } catch {}
      }

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));

        try {
          const res = await authService.me();
          const freshUser: User = res.user;
          setUser(freshUser);
          await AsyncStorage.setItem('user', JSON.stringify(freshUser));
          await refreshOrders();
        } catch (err) {
          await AsyncStorage.multiRemove(['token', 'user']);
          setToken(null);
          setUser(null);
        }
      }
    } catch (e) {
      console.log('Bootstrap error:', e);
    } finally {
      setLoading(false);
    }
  };

  // ─── Cart ───
  const saveCart = async (newCart: CartItem[]) => {
    setCart(newCart);
    await AsyncStorage.setItem('cart', JSON.stringify(newCart));
  };

  const addToCart = async (item: {
    foodId: string;
    name: string;
    price: number;
    imageUrl?: string;
  }) => {
    const existing = cart.find((c) => c.foodId === item.foodId);
    const newCart = existing
      ? cart.map((c) =>
          c.foodId === item.foodId ? { ...c, quantity: c.quantity + 1 } : c
        )
      : [...cart, { ...item, quantity: 1 }];

    await saveCart(newCart);
  };

  const removeFromCart = async (foodId: string) => {
    await saveCart(cart.filter((c) => c.foodId !== foodId));
  };

  const updateQuantity = async (foodId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(foodId);
      return;
    }
    await saveCart(
      cart.map((c) => (c.foodId === foodId ? { ...c, quantity } : c))
    );
  };

  const clearCart = async () => {
    setCart([]);
    await AsyncStorage.removeItem('cart');
  };

  const toggleFavorite = async (item: {
    foodId: string;
    name: string;
    price: number;
    imageUrl?: string;
  }) => {
    const exists = favorites.find((f) => f.foodId === item.foodId);
    const newFav = exists
      ? favorites.filter((f) => f.foodId !== item.foodId)
      : [...favorites, { ...item, quantity: 1 }];

    setFavorites(newFav);
    await AsyncStorage.setItem('favorites', JSON.stringify(newFav));
  };

  // ─── AUTH ───
  const login = async (email: string, password: string): Promise<User> => {
    const res = await authService.login({ email, password });
    const loggedInUser: User = res.user;

    setUser(loggedInUser);
    setToken(res.token);
    await AsyncStorage.setItem('token', res.token);
    await AsyncStorage.setItem('user', JSON.stringify(loggedInUser));

    try {
      await refreshOrders();
    } catch (e) {
      console.log('Orders load failed after login:', e);
    }

    return loggedInUser;
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    phone?: string
  ): Promise<User> => {
    const res = await authService.register({ name, email, password, phone });
    const newUser: User = res.user;

    setUser(newUser);
    setToken(res.token);
    await AsyncStorage.setItem('token', res.token);
    await AsyncStorage.setItem('user', JSON.stringify(newUser));

    return newUser;
  };

  const setCampus = async (nextCampus: UoGCampus | string) => {
    setCampusState(nextCampus);
    await AsyncStorage.setItem('uog_campus', String(nextCampus));
  };

  const setDormLocation = async (block: string, room: string) => {
    setDormBlock(block);
    setDormRoom(room);
    await AsyncStorage.setItem('uog_dorm', JSON.stringify({ block, room }));
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    setIsCustomerView(false);
    setCart([]);
    setFavorites([]);
    setOrders([]);
    await AsyncStorage.multiRemove(['token', 'user', 'cart', 'favorites']);
  };

  // ─── REFRESH USER ───
  const refreshUser = async () => {
    try {
      const res = await authService.me();
      if (res?.user) {
        setUser(res.user);
        await AsyncStorage.setItem('user', JSON.stringify(res.user));
      }
    } catch (e) {
      console.log('refreshUser error:', e);
    }
  };

  // ─── Orders ───
  const placeOrder = async (data: {
    paymentMethod: PaymentMethod; // ✅ narrowed
    deliveryAddress: DeliveryAddress;
    deliveryLat?: number;
    deliveryLng?: number;
    deliveryAddr?: string;
    notes?: string;
  }): Promise<Order> => {
    if (cart.length === 0) throw new Error('Cart is empty');

    // Build a flat deliveryAddr string for the legacy backend field
    const flatAddr =
      data.deliveryAddr ||
      data.deliveryAddress?.address ||
      [data.deliveryAddress?.street, data.deliveryAddress?.city]
        .filter(Boolean)
        .join(', ');

    // ✅ Accept lat/lng from EITHER top-level OR deliveryAddress
    const lat = data.deliveryLat ?? data.deliveryAddress?.lat ?? 0;
    const lng = data.deliveryLng ?? data.deliveryAddress?.lng ?? 0;

    const payload = {
      items: cart.map((c) => ({ foodId: c.foodId, quantity: c.quantity })),
      paymentMethod: data.paymentMethod, // ✅ PaymentMethod — matches CreateOrderPayload
      deliveryAddress: data.deliveryAddress,
      deliveryAddr: flatAddr,
      deliveryLat: lat,
      deliveryLng: lng,
      notes: data.notes,
    };

    // Backend responds: { success: true, data: {...order} }
    const res = await orderService.create(payload);
    await clearCart();
    await refreshOrders();
    return res.data;
  };

  const refreshOrders = async () => {
    try {
      const res = await orderService.getMyOrders();
      setOrders(res.data || []);
    } catch (e) {
      console.log('Orders fetch error:', e);
    }
  };

  // ─── Campus Multi-Vendor Helpers ───
  const activeSeller =
    sellers.find((s) => s.id === user?.sellerProfile?.id || s.userId === user?.id) ||
    sellers[0];

  const registerSeller = async (data: {
    businessName: string;
    category: string;
    campus: UoGCampus | string;
    phone: string;
    licenseUrl?: string;
  }): Promise<SellerProfile> => {
    const newSeller: SellerProfile = {
      id: `seller-${Date.now()}`,
      userId: user?.id,
      businessName: data.businessName.trim(),
      category: data.category,
      campus: data.campus,
      phone: data.phone.trim(),
      licenseUrl: data.licenseUrl,
      rating: 5.0,
      deliveryTime: '15-20 mins',
      deliveryFee: 15,
      isOpen: true,
      isApproved: false, // Pending admin approval
      subscriptionExpiry: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    setSellers((prev) => [newSeller, ...prev]);
    if (user) {
      const updatedUser: User = { ...user, sellerProfile: newSeller };
      setUser(updatedUser);
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
    }
    return newSeller;
  };

  const toggleSellerOpen = (sellerId: string, nextOpen?: boolean) => {
    setSellers((prev) =>
      prev.map((s) =>
        s.id === sellerId ? { ...s, isOpen: nextOpen ?? !s.isOpen } : s
      )
    );
  };

  const approveSeller = (sellerId: string, subscriptionDays = 30) => {
    const expiry = new Date(
      Date.now() + subscriptionDays * 24 * 60 * 60 * 1000
    ).toISOString();
    setSellers((prev) =>
      prev.map((s) =>
        s.id === sellerId
          ? { ...s, isApproved: true, subscriptionExpiry: expiry }
          : s
      )
    );
  };

  const renewSellerSubscription = (sellerId: string, days = 30) => {
    setSellers((prev) =>
      prev.map((s) => {
        if (s.id !== sellerId) return s;
        const baseMs = Math.max(Date.now(), new Date(s.subscriptionExpiry).getTime());
        return {
          ...s,
          subscriptionExpiry: new Date(
            baseMs + days * 24 * 60 * 60 * 1000
          ).toISOString(),
        };
      })
    );
  };

  const upsertProduct = (
    data: Omit<Product, 'id' | 'sellerId'> & { id?: string; sellerId?: string }
  ): Product => {
    const targetSellerId = data.sellerId || activeSeller.id;
    const sellerObj = sellers.find((s) => s.id === targetSellerId) || activeSeller;
    if (data.id) {
      let updatedItem: Product | undefined;
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== data.id) return p;
          updatedItem = {
            ...p,
            ...data,
            id: p.id,
            sellerId: targetSellerId,
            sellerName: data.sellerName || sellerObj.businessName,
            sellerCampus: data.sellerCampus || sellerObj.campus,
            updatedAt: new Date().toISOString(),
          };
          return updatedItem;
        })
      );
      if (updatedItem) return updatedItem;
    }
    const created: Product = {
      ...data,
      id: data.id || `prod-${Date.now()}`,
      sellerId: targetSellerId,
      sellerName: data.sellerName || sellerObj.businessName,
      sellerCampus: data.sellerCampus || sellerObj.campus,
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => [created, ...prev]);
    return created;
  };

  const toggleProductStock = (productId: string) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, inStock: !p.inStock } : p))
    );
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const updateCampusOrderStatus = (
    orderId: string,
    status: CampusOrder['status']
  ) => {
    setCampusOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              paymentStatus:
                String(status).toLowerCase() === 'delivered'
                  ? 'paid'
                  : o.paymentStatus,
              updatedAt: new Date().toISOString(),
            }
          : o
      )
    );
  };

  const registerRider = (data: {
    name: string;
    phone: string;
    staffOrStudentId: string;
    campus: UoGCampus | string;
    password: string;
  }): CampusUser => {
    const newRider: CampusUser = {
      id: `rider-${Date.now()}`,
      name: data.name.trim(),
      email: `${data.staffOrStudentId.toLowerCase().replace(/[^a-z0-9]/g, '')}@uog.edu.et`,
      role: 'RIDER',
      phone: data.phone.trim(),
      campus: data.campus,
      staffOrStudentId: data.staffOrStudentId.trim(),
      createdAt: new Date().toISOString(),
    };
    setRiders((prev) => [newRider, ...prev]);
    return newRider;
  };

  // ─── Derived ───
  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        cart,
        favorites,
        orders,
        cartTotal,
        cartCount,
        loading,
        isAdmin,
        isCustomerView,
        setIsCustomerView,
        campus,
        setCampus,
        dormBlock,
        dormRoom,
        setDormLocation,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleFavorite,
        login,
        register,
        logout,
        refreshUser,
        placeOrder,
        refreshOrders,
        sellers,
        products,
        campusOrders,
        activeSeller,
        riders,
        registerSeller,
        toggleSellerOpen,
        approveSeller,
        renewSellerSubscription,
        upsertProduct,
        toggleProductStock,
        deleteProduct,
        updateCampusOrderStatus,
        registerRider,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};