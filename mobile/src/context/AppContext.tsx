import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, AppState } from 'react-native';
import { authService } from '../services/auth.service';
import {
  orderService,
  PaymentMethod, // ✅ import the type that fixes the TS error
} from '../services/order.service';
import { sellerService } from '../services/seller.service';
import { riderService } from '../services/rider.service';
import { tokenStorage } from '../utils/tokenStorage';
import { adminService } from '../services/admin.service';
import { favoriteService } from '../services/favorite.service';
import type { OrderStatus } from '../services/order.service';
import type {
  Order as CampusOrder,
  Product,
  Role as AppRole,
  SellerProfile,
  UoGCampus,
  User as CampusUser,
} from '../types/types';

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
  sellerId?: string;
  sellerDeliveryFee?: number;
  quantity: number;
}

export interface DeliveryAddress {
  street?: string;
  city?: string;
  phone?: string;
  address?: string;
  lat?: number;
  lng?: number;
  campus?: string;
  dormBlock?: string;
  dormRoom?: string;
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
  cartDeliveryFee: number;
  cartHasMultipleSellers: boolean;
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
  addToCart: (item: Omit<CartItem, 'quantity'>) => Promise<boolean>;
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
  refreshOrders: (currentUser?: User) => Promise<void>;

  // Campus Multi-Vendor & Delivery State
  sellers: SellerProfile[];
  products: Product[];
  campusOrders: CampusOrder[];
  activeSeller: SellerProfile;
  riders: CampusUser[];
  registerSeller: (data: {
    ownerName?: string;
    email?: string;
    password?: string;
    businessName: string;
    category: string;
    campus: UoGCampus | string;
    landmark?: string;
    operatingHours?: string;
    phone: string;
    payoutPhone?: string;
    description?: string;
    imageUrl?: string;
    bannerUrl?: string;
    deliveryTime?: string;
    deliveryFee?: number;
    subscriptionPlan?: 'Monthly' | 'Quarterly';
    licenseUrl?: string;
  }) => Promise<SellerProfile>;
  updateSellerProfile: (sellerId: string, patch: Partial<SellerProfile>) => Promise<void>;
  toggleSellerOpen: (sellerId: string, nextOpen?: boolean) => Promise<void>;
  approveSeller: (sellerId: string, subscriptionDays?: number) => Promise<void>;
  renewSellerSubscription: (
    sellerId: string,
    days?: number,
    plan?: 'Monthly' | 'Quarterly'
  ) => Promise<void>;
  upsertProduct: (
    data: Omit<Product, 'id' | 'sellerId'> & { id?: string; sellerId?: string }
  ) => Promise<Product>;
  toggleProductStock: (productId: string) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  updateCampusOrderStatus: (orderId: string, status: CampusOrder['status']) => Promise<boolean>;
  registerRider: (data: {
    name: string;
    phone: string;
    staffOrStudentId: string;
    campus: UoGCampus | string;
    password: string;
  }) => Promise<CampusUser>;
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
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [campusOrders, setCampusOrders] = useState<CampusOrder[]>([]);
  const [riders, setRiders] = useState<CampusUser[]>([]);

  // ─── Bootstrap ───
  useEffect(() => {
    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bootstrap = async () => {
    try {
      const [storedToken, storedUser, storedCart, storedFav, storedCampus, storedDorm] =
        await Promise.all([
          tokenStorage.getAccessToken(),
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

      try {
        const [publicSellers, publicProducts] = await Promise.all([
          sellerService.listPublic(),
          sellerService.listProducts(),
        ]);
        setSellers(publicSellers.data || []);
        setProducts(publicProducts.data || []);
      } catch (error) {
        console.error('Marketplace bootstrap failed:', error);
      }

      if (storedToken) {
        let currentUser: User | null = null;
        setToken(storedToken);
        try {
          currentUser = storedUser ? JSON.parse(storedUser) as User : null;
          if (currentUser) setUser(currentUser);
        } catch (error) {
          console.error('Stored user data is invalid:', error);
          await AsyncStorage.removeItem('user');
        }

        try {
          const res = await authService.me();
          currentUser = res.user as User;
          setUser(currentUser);
          await AsyncStorage.setItem('user', JSON.stringify(currentUser));
        } catch (error: any) {
          console.error('Could not refresh the signed-in user:', error);
          const activeToken = await tokenStorage.getAccessToken();
          if (!activeToken) {
            currentUser = null;
            setUser(null);
            setToken(null);
            await AsyncStorage.removeItem('user');
          }
        }

        if (currentUser) {
          await refreshOrders(currentUser);
          try {
            const favoritesRes = await favoriteService.list();
            setFavorites(favoritesRes.data || []);
          } catch (error) {
            console.error('Favorites bootstrap failed:', error);
          }
          if (currentUser.role.toLowerCase() === 'seller') {
            try {
              const [sellerRes, productRes] = await Promise.all([
                sellerService.getMine(),
                sellerService.listMyProducts(),
              ]);
              setSellers((current) => [sellerRes.data, ...current.filter((s) => s.id !== sellerRes.data.id)]);
              setProducts(productRes.data || []);
            } catch (error) {
              console.error('Seller workspace bootstrap failed:', error);
            }
          } else if (currentUser.role.toLowerCase() === 'admin') {
            try {
              const [adminSellers, users] = await Promise.all([
                sellerService.listAdmin(),
                adminService.getAllUsers({ role: 'rider' }),
              ]);
              setSellers(adminSellers.data || []);
              setRiders(users.data || []);
            } catch (error) {
              console.error('Admin workspace bootstrap failed:', error);
            }
          }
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
    sellerId?: string;
    sellerDeliveryFee?: number;
  }): Promise<boolean> => {
    const product = products.find((candidate) => candidate.id === item.foodId);
    const sellerId = item.sellerId || product?.sellerId;
    const otherSeller = cart.find(
      (cartItem) => {
        const existingProduct = products.find(
          (candidate) => candidate.id === cartItem.foodId
        );
        const existingSellerId = cartItem.sellerId || existingProduct?.sellerId;
        return Boolean(existingSellerId && sellerId && existingSellerId !== sellerId);
      }
    );
    if (otherSeller) {
      Alert.alert(
        'One seller per order',
        'Your cart already contains products from another seller. Complete or clear that order before shopping with a different seller.'
      );
      return false;
    }

    const seller = sellers.find((candidate) => candidate.id === sellerId);
    const cartItem = {
      ...item,
      sellerId,
      sellerDeliveryFee:
        item.sellerDeliveryFee ?? product?.sellerDeliveryFee ?? seller?.deliveryFee ?? 0,
    };
    const existing = cart.find((c) => c.foodId === item.foodId);
    const newCart = existing
      ? cart.map((c) =>
          c.foodId === item.foodId ? { ...c, quantity: c.quantity + 1 } : c
        )
      : [...cart, { ...cartItem, quantity: 1 }];

    await saveCart(newCart);
    return true;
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
    if (user) {
      try {
        if (exists) await favoriteService.remove(item.foodId);
        else await favoriteService.add(item.foodId);
      } catch (error) {
        Alert.alert('Favorites update failed', error instanceof Error ? error.message : 'Please try again.');
        return;
      }
    }
    const newFav = exists
      ? favorites.filter((f) => f.foodId !== item.foodId)
      : [...favorites, { ...item, quantity: 1 }];

    setFavorites(newFav);
    await AsyncStorage.setItem('favorites', JSON.stringify(newFav));
  };

  // ─── AUTH ───
  const login = async (email: string, password: string): Promise<User> => {
    const normalized = email.trim().toLowerCase();
    const res = await authService.login({ email: normalized, password });
    const loggedInUser: User = res.user;
    if (!res.token || !res.refreshToken) {
      throw new Error('Authentication response did not contain both session tokens');
    }

    await tokenStorage.setTokens(res.token, res.refreshToken);
    await AsyncStorage.setItem('user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    setToken(res.token);
    setIsCustomerView(false);

    try {
      await refreshOrders(loggedInUser);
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
    const normalized = email.trim().toLowerCase();
    try {
      const res = await authService.register({
        name: name.trim(),
        email: normalized,
        password,
        phone,
      });
      const newUser: User = res.user;
      if (!res.token || !res.refreshToken) {
        throw new Error('Registration response did not contain both session tokens');
      }

      await tokenStorage.setTokens(res.token, res.refreshToken);
      await AsyncStorage.setItem('user', JSON.stringify(newUser));
      setUser(newUser);
      setToken(res.token);
      setIsCustomerView(false);
      await refreshOrders(newUser);

      return newUser;
    } catch (err) {
      throw err;
    }
  };

  const setCampus = async (nextCampus: UoGCampus | string) => {
    setCampusState(nextCampus);
    await AsyncStorage.setItem('uog_campus', String(nextCampus));
    if (user) {
      const updated = await authService.updateProfile({ campus: String(nextCampus) });
      if (updated?.user) setUser(updated.user);
    }
  };

  const setDormLocation = async (block: string, room: string) => {
    setDormBlock(block);
    setDormRoom(room);
    await AsyncStorage.setItem('uog_dorm', JSON.stringify({ block, room }));
    if (user) {
      const updated = await authService.updateProfile({ dormBlock: block, dormRoom: room });
      if (updated?.user) setUser(updated.user);
    }
  };

  const logout = async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    try {
      await authService.logout(refreshToken);
    } catch (error) {
      console.warn('Server logout failed; clearing local session:', error);
    }
    setUser(null);
    setToken(null);
    setIsCustomerView(false);
    setCart([]);
    setFavorites([]);
    setOrders([]);
    await tokenStorage.clear();
    await AsyncStorage.multiRemove(['user', 'cart', 'favorites']);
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
    if (!user) {
      throw new Error('Sign in or create a customer account before placing an order.');
    }
    if (user.role.toLowerCase() !== 'customer') {
      throw new Error('Only customer accounts can place orders.');
    }
    if (cart.length === 0) throw new Error('Cart is empty');

    // Build a flat deliveryAddr string for the legacy backend field
    const flatAddr =
      data.deliveryAddr ||
      data.deliveryAddress?.address ||
      [data.deliveryAddress?.street, data.deliveryAddress?.city]
        .filter(Boolean)
        .join(', ');

    // ✅ Accept lat/lng from EITHER top-level OR deliveryAddress
    const lat = data.deliveryLat ?? data.deliveryAddress?.lat;
    const lng = data.deliveryLng ?? data.deliveryAddress?.lng;
    const hasCoordinates =
      typeof lat === 'number' &&
      Number.isFinite(lat) &&
      typeof lng === 'number' &&
      Number.isFinite(lng);

    const payload = {
      items: cart.map((c) => ({ foodId: c.foodId, quantity: c.quantity })),
      paymentMethod: data.paymentMethod, // ✅ PaymentMethod — matches CreateOrderPayload
      deliveryAddress: data.deliveryAddress,
      deliveryAddr: flatAddr,
      deliveryLat: hasCoordinates ? lat : undefined,
      deliveryLng: hasCoordinates ? lng : undefined,
      campus: data.deliveryAddress?.campus || campus,
      dormBlock: data.deliveryAddress?.dormBlock || dormBlock,
      dormRoom: data.deliveryAddress?.dormRoom || dormRoom,
      notes: data.notes,
    };

    // Backend responds: { success: true, data: {...order} }
    let res;
    try {
      res = await orderService.create(payload);
    } catch (error: any) {
      if (error?.response?.status === 401) {
        setUser(null);
        setToken(null);
        await AsyncStorage.removeItem('user');
      }
      throw error;
    }
    await clearCart();
    await refreshOrders();
    return res.data;
  };

  const refreshOrders = async (currentUser: User | undefined = user || undefined) => {
    try {
      if (!currentUser) return;
      const role = currentUser.role.toLowerCase();
      const response = role === 'admin'
        ? await orderService.listAll()
        : role === 'seller'
          ? await sellerService.listOrders()
          : role === 'rider' || role === 'courier'
            ? await riderService.listMyOrders()
            : await orderService.getMyOrders();
      let list = response.data || [];
      if (role === 'rider' || role === 'courier') {
        const available = await riderService.listAvailableOrders();
        const byId = new Map([...list, ...(available.data || [])].map((order: Order) => [order.id, order]));
        list = [...byId.values()];
      }
      setOrders(list);
      if (role === 'seller' || role === 'rider' || role === 'courier' || role === 'admin') {
        setCampusOrders(list);
      }
    } catch (e) {
      console.error('Orders fetch error:', e);
    }
  };

  useEffect(() => {
    if (!user) return;

    const pollOrders = () => {
      if (AppState.currentState === 'active') {
        void refreshOrders(user);
      }
    };
    const interval = setInterval(pollOrders, 15000);
    return () => clearInterval(interval);
  }, [user?.id, user?.role]);

  // ─── Campus Multi-Vendor Helpers ───
  const activeSeller =
    sellers.find((s) => s.id === user?.sellerProfile?.id || s.userId === user?.id) ||
    user?.sellerProfile ||
    {
      id: '',
      businessName: '',
      category: 'Lounge/Cafe',
      campus: campus,
      phone: '',
      isOpen: false,
      isApproved: false,
      subscriptionExpiry: new Date(0).toISOString(),
    };

  const registerSeller = async (data: {
    ownerName?: string;
    email?: string;
    password?: string;
    businessName: string;
    category: string;
    campus: UoGCampus | string;
    landmark?: string;
    operatingHours?: string;
    phone: string;
    payoutPhone?: string;
    description?: string;
    imageUrl?: string;
    bannerUrl?: string;
    deliveryTime?: string;
    deliveryFee?: number;
    subscriptionPlan?: 'Monthly' | 'Quarterly';
    licenseUrl?: string;
  }): Promise<SellerProfile> => {
    const response = await sellerService.register({
      ...data,
      ownerName: data.ownerName?.trim() || user?.name || data.businessName,
      email: (data.email || user?.email || '').trim().toLowerCase(),
      description: data.description || '',
    });
    const newSeller = response.data;
    if (response.token && response.refreshToken && response.user) {
      await tokenStorage.setTokens(response.token, response.refreshToken);
      setToken(response.token);
      const newUser: User = {
        ...response.user,
        _id: response.user.id,
        sellerProfile: newSeller,
      };
      setUser(newUser);
      await AsyncStorage.setItem('user', JSON.stringify(newUser));
    }
    setSellers((prev) => [newSeller, ...prev.filter((seller) => seller.id !== newSeller.id)]);
    return newSeller;
  };

  const updateSellerProfile = async (
    sellerId: string,
    patch: Partial<SellerProfile>
  ): Promise<void> => {
    try {
      const { data } = await sellerService.updateProfile(patch);
      setSellers((prev) => prev.map((seller) => seller.id === sellerId ? data : seller));
    } catch (error) {
      Alert.alert('Seller profile update failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const toggleSellerOpen = async (sellerId: string, nextOpen?: boolean) => {
    const current = sellers.find((seller) => seller.id === sellerId);
    if (!current) return;
    try {
      const { data } = await sellerService.setOpen(nextOpen ?? !current.isOpen);
      setSellers((prev) => prev.map((seller) => seller.id === sellerId ? data : seller));
    } catch (error) {
      Alert.alert('Store status update failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const approveSeller = async (sellerId: string, subscriptionDays = 30) => {
    try {
      const { data } = await sellerService.setApproval(sellerId, true, subscriptionDays);
      setSellers((prev) => prev.map((seller) => seller.id === sellerId ? data : seller));
    } catch (error) {
      Alert.alert('Seller approval failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const renewSellerSubscription = async (
    sellerId: string,
    days = 30,
    plan?: 'Monthly' | 'Quarterly'
  ) => {
    try {
      const { data } = await sellerService.setApproval(sellerId, true, days, plan);
      setSellers((prev) => prev.map((seller) => seller.id === sellerId
        ? data
        : seller));
    } catch (error) {
      Alert.alert('Subscription update failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const upsertProduct = async (
    data: Omit<Product, 'id' | 'sellerId'> & { id?: string; sellerId?: string }
  ): Promise<Product> => {
    const { data: saved } = await sellerService.saveProduct({
      ...data,
      name: data.name,
      price: data.price,
      category: String(data.category),
    });
    setProducts((prev) => [saved, ...prev.filter((product) => product.id !== saved.id)]);
    return saved;
  };

  const toggleProductStock = async (productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    try {
      const { data } = await sellerService.saveProduct({ ...product, inStock: !product.inStock });
      setProducts((prev) => prev.map((item) => item.id === productId ? data : item));
    } catch (error) {
      Alert.alert('Product stock update failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      await sellerService.deleteProduct(productId);
      setProducts((prev) => prev.filter((product) => product.id !== productId));
    } catch (error) {
      Alert.alert('Product delete failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const updateCampusOrderStatus = async (
    orderId: string,
    status: CampusOrder['status']
  ): Promise<boolean> => {
    try {
      const order = campusOrders.find((item) => item.id === orderId);
      if (user && ['rider', 'courier'].includes(user.role.toLowerCase()) &&
        order && !order.courierId && String(status).toLowerCase() === 'on_the_way') {
        await riderService.acceptOrder(orderId);
      }
      const { data } = await orderService.updateStatus(orderId, status as OrderStatus);
      setCampusOrders((prev) => prev.map((item) => item.id === orderId ? data : item));
      setOrders((prev) => prev.map((item) => item.id === orderId ? data : item));
      return true;
    } catch (error) {
      Alert.alert('Order update failed', error instanceof Error ? error.message : 'Please try again.');
      return false;
    }
  };

  const registerRider = async (data: {
    name: string;
    phone: string;
    staffOrStudentId: string;
    campus: UoGCampus | string;
    password: string;
  }): Promise<CampusUser> => {
    const response = await riderService.create(data);
    const newRider = response.data;
    setRiders((prev) => [newRider, ...prev]);
    return newRider;
  };

  // ─── Derived ───
  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const cartSellerIds = Array.from(new Set(
    cart
      .map((item) => item.sellerId || products.find((product) => product.id === item.foodId)?.sellerId)
      .filter((sellerId): sellerId is string => Boolean(sellerId))
  ));
  const cartHasMultipleSellers = cartSellerIds.length > 1;
  const cartSellerId = cartSellerIds[0];
  const cartDeliveryFee = cartSellerId
    ? Number(
        sellers.find((seller) => seller.id === cartSellerId)?.deliveryFee ??
          cart.find((item) => item.sellerId === cartSellerId)?.sellerDeliveryFee ??
          0
      )
    : 0;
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
        cartDeliveryFee,
        cartHasMultipleSellers,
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
        updateSellerProfile,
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