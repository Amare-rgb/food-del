import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../utils/api';
import { authService } from '../services/auth.service';
import { adminService } from '../services/admin.service';
import { sellerService } from '../services/seller.service';
import {
  orderService,
  PaymentMethod,
} from '../services/order.service';
import type {
  Order as CampusOrder,
  Product,
  Role as AppRole,
  SellerProfile,
  UoGCampus,
  User as CampusUser,
} from '../types/types';

export type Role = AppRole;

export interface User {
  id: string;
  _id: string;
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
}

export interface CartItem {
  foodId: string;
  name: string;
  price: number;
  imageUrl?: string;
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

interface AppContextType {
  user: User | null;
  token: string | null;
  cart: CartItem[];
  favorites: CartItem[];
  orders: Order[];
  loading: boolean;
  catalogLoading: boolean;
  cartTotal: number;
  cartCount: number;
  isAdmin: boolean;
  isCustomerView: boolean;
  setIsCustomerView: (value: boolean) => void;
  campus: UoGCampus | string;
  setCampus: (campus: UoGCampus | string) => Promise<void>;
  dormBlock: string;
  dormRoom: string;
  setDormLocation: (block: string, room: string) => Promise<void>;

  addToCart: (item: {
    foodId: string;
    name: string;
    price: number;
    imageUrl?: string;
  }) => Promise<void>;
  removeFromCart: (foodId: string) => Promise<void>;
  updateQuantity: (foodId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleFavorite: (item: {
    foodId: string;
    name: string;
    price: number;
    imageUrl?: string;
  }) => Promise<void>;

  login: (email: string, password: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string,
    phone?: string
  ) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshCatalog: () => Promise<void>;

  placeOrder: (data: {
    paymentMethod: PaymentMethod;
    deliveryAddress: DeliveryAddress;
    deliveryLat?: number;
    deliveryLng?: number;
    deliveryAddr?: string;
    deliveryCampus?: string;
    deliveryFee?: number;
    notes?: string;
  }) => Promise<Order>;
  refreshOrders: () => Promise<void>;

  sellers: SellerProfile[];
  products: Product[];
  campusOrders: CampusOrder[];
  activeSeller: SellerProfile | null;
  riders: CampusUser[];
  createSellerByAdmin: (data: {
    ownerName: string;
    email: string;
    password: string;
    businessName: string;
    category: string;
    campus: UoGCampus | string;
    landmark?: string;
    operatingHours?: string;
    phone: string;
    payoutPhone?: string;
    description?: string;
    imageUrl?: string;
    deliveryTime?: string;
    deliveryFee?: number;
    subscriptionDays?: number;
    isApproved?: boolean;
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
  updateCampusOrderStatus: (orderId: string, status: CampusOrder['status']) => Promise<void>;
  registerRider: (data: {
    name: string;
    email: string;
    phone: string;
    staffOrStudentId: string;
    campus: UoGCampus | string;
    password: string;
  }) => Promise<CampusUser>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const normalizeProduct = (f: any): Product => ({
  id: String(f.id || f._id),
  _id: String(f._id || f.id),
  sellerId: f.sellerId ? String(f.sellerId) : '',
  sellerName: f.sellerName || undefined,
  sellerCampus: f.sellerCampus || undefined,
  name: String(f.name || ''),
  description: f.description || undefined,
  price: Number(f.price || 0),
  category: f.category?.name || f.category || 'Lunch',
  imageUrl: f.imageUrl || f.image || undefined,
  inStock: f.inStock !== undefined ? Boolean(f.inStock) : f.isAvailable !== false,
  isNew: Boolean(f.isNew),
  isPopular: Boolean(f.isPopular),
  isMostSold: Boolean(f.isMostSold),
  rating: Number(f.rating ?? 4.8),
  createdAt: f.createdAt,
  updatedAt: f.updatedAt,
});

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [isCustomerView, setIsCustomerView] = useState(false);
  const [campus, setCampusState] = useState<UoGCampus | string>('Tewodros');
  const [dormBlock, setDormBlock] = useState('');
  const [dormRoom, setDormRoom] = useState('');
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [campusOrders, setCampusOrders] = useState<CampusOrder[]>([]);
  const [riders, setRiders] = useState<CampusUser[]>([]);

  const loadRoleData = useCallback(async (targetUser: User | null) => {
    if (!targetUser) {
      setOrders([]);
      setCampusOrders([]);
      setRiders([]);
      return;
    }

    const role = (targetUser.role || '').toLowerCase();

    try {
      if (role === 'admin') {
        const [allSellersRes, usersRes, allOrdersRes] = await Promise.all([
          sellerService.listAll(),
          adminService.getAllUsers({ role: 'rider' }),
          orderService.listAll(),
        ]);
        if (Array.isArray(allSellersRes?.data)) {
          setSellers(allSellersRes.data);
        }
        if (Array.isArray(usersRes?.data)) {
          setRiders(
            usersRes.data.map((u: any) => ({
              ...u,
              role: String(u.role || 'rider').toUpperCase() as AppRole,
            }))
          );
        }
        if (Array.isArray(allOrdersRes?.data)) {
          setCampusOrders(allOrdersRes.data);
          setOrders(allOrdersRes.data);
        }
      } else if (role === 'seller') {
        const [mySellerRes, sellerOrdersRes] = await Promise.all([
          sellerService.getMe().catch(() => null),
          orderService.getSellerOrders().catch(() => ({ data: [] })),
        ]);
        if (mySellerRes?.data) {
          const ownProfile = mySellerRes.data;
          setSellers((prev) => {
            const exists = prev.some((s) => s.id === ownProfile.id);
            return exists
              ? prev.map((s) => (s.id === ownProfile.id ? ownProfile : s))
              : [ownProfile, ...prev];
          });
          setUser((prev) => (prev ? { ...prev, sellerProfile: ownProfile } : prev));
        }
        const list = Array.isArray(sellerOrdersRes?.data) ? sellerOrdersRes.data : [];
        setCampusOrders(list);
      } else if (role === 'rider' || role === 'courier') {
        const [pendingRes, mineRes] = await Promise.all([
          orderService.listPending().catch(() => ({ data: [] })),
          orderService.getMyOrders().catch(() => ({ data: [] })),
        ]);
        const merged = new Map<string, CampusOrder>();
        for (const o of mineRes?.data || []) merged.set(o.id, o);
        for (const o of pendingRes?.data || []) merged.set(o.id, o);
        const list = Array.from(merged.values());
        setCampusOrders(list);
        setOrders(mineRes?.data || []);
      } else {
        const res = await orderService.getMyOrders().catch(() => ({ data: [] }));
        setOrders(res?.data || []);
      }
    } catch (e) {
      console.log('Role data load error:', e);
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [sellersRes, foodsRes] = await Promise.all([
        sellerService.listPublic().catch(() => null),
        api.get('/foods').then((r) => r.data).catch(() => null),
      ]);

      if (Array.isArray(sellersRes?.data)) {
        setSellers(sellersRes.data);
      }
      if (Array.isArray(foodsRes)) {
        setProducts(foodsRes.map(normalizeProduct));
      } else if (Array.isArray(foodsRes?.data)) {
        setProducts(foodsRes.data.map(normalizeProduct));
      }
    } catch (e) {
      console.log('Catalog load error:', e);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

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

      // Drop legacy offline mock keys if left in storage from older builds
      await AsyncStorage.multiRemove(['uog_local_accounts', 'uog_local_sellers']).catch(() => {});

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

      await refreshCatalog();

      if (storedToken && storedUser) {
        if (storedToken.startsWith('local-token-')) {
          await AsyncStorage.multiRemove(['token', 'user']);
        } else {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          try {
            const res = await authService.me();
            const freshUser: User = res.user;
            setUser(freshUser);
            if (freshUser.campus) setCampusState(freshUser.campus);
            if (freshUser.dormBlock !== undefined) setDormBlock(freshUser.dormBlock || '');
            if (freshUser.dormRoom !== undefined) setDormRoom(freshUser.dormRoom || '');
            await AsyncStorage.setItem('user', JSON.stringify(freshUser));
            await loadRoleData(freshUser);
          } catch {
            await AsyncStorage.multiRemove(['token', 'user']);
            setToken(null);
            setUser(null);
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

  // ─── Auth ───
  const login = async (email: string, password: string): Promise<User> => {
    const res = await authService.login({
      email: email.trim().toLowerCase(),
      password,
    });
    const loggedInUser: User = res.user;

    setUser(loggedInUser);
    setToken(res.token);
    setIsCustomerView(false);
    if (loggedInUser.campus) setCampusState(loggedInUser.campus);
    if (loggedInUser.dormBlock !== undefined) setDormBlock(loggedInUser.dormBlock || '');
    if (loggedInUser.dormRoom !== undefined) setDormRoom(loggedInUser.dormRoom || '');
    await AsyncStorage.setItem('token', res.token);
    await AsyncStorage.setItem('user', JSON.stringify(loggedInUser));

    await Promise.all([refreshCatalog(), loadRoleData(loggedInUser)]);
    return loggedInUser;
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    phone?: string
  ): Promise<User> => {
    const res = await authService.register({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone,
    });
    const newUser: User = res.user;

    setUser(newUser);
    setToken(res.token);
    await AsyncStorage.setItem('token', res.token);
    await AsyncStorage.setItem('user', JSON.stringify(newUser));
    await Promise.all([refreshCatalog(), loadRoleData(newUser)]);

    return newUser;
  };

  const setCampus = async (nextCampus: UoGCampus | string) => {
    setCampusState(nextCampus);
    await AsyncStorage.setItem('uog_campus', String(nextCampus));
    if (token) {
      authService.updateProfile({ campus: String(nextCampus) }).catch(() => {});
    }
  };

  const setDormLocation = async (block: string, room: string) => {
    setDormBlock(block);
    setDormRoom(room);
    await AsyncStorage.setItem('uog_dorm', JSON.stringify({ block, room }));
    if (token) {
      authService.updateProfile({ dormBlock: block, dormRoom: room }).catch(() => {});
    }
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    setIsCustomerView(false);
    setCart([]);
    setFavorites([]);
    setOrders([]);
    setCampusOrders([]);
    setRiders([]);
    await AsyncStorage.multiRemove(['token', 'user', 'cart', 'favorites']);
    await refreshCatalog();
  };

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
    paymentMethod: PaymentMethod;
    deliveryAddress: DeliveryAddress;
    deliveryLat?: number;
    deliveryLng?: number;
    deliveryAddr?: string;
    deliveryCampus?: string;
    deliveryFee?: number;
    notes?: string;
  }): Promise<Order> => {
    if (cart.length === 0) throw new Error('Cart is empty');

    const flatAddr =
      data.deliveryAddr ||
      data.deliveryAddress?.address ||
      [data.deliveryAddress?.street, data.deliveryAddress?.city]
        .filter(Boolean)
        .join(', ');

    const lat = data.deliveryLat ?? data.deliveryAddress?.lat ?? 12.603;
    const lng = data.deliveryLng ?? data.deliveryAddress?.lng ?? 37.4521;

    const res = await orderService.create({
      items: cart.map((c) => ({ foodId: c.foodId, quantity: c.quantity })),
      paymentMethod: data.paymentMethod,
      deliveryAddress: data.deliveryAddress,
      deliveryAddr: flatAddr,
      deliveryCampus: data.deliveryCampus || String(campus),
      deliveryFee: data.deliveryFee,
      deliveryLat: lat,
      deliveryLng: lng,
      notes: data.notes,
    });
    await clearCart();
    await refreshOrders();
    return res.data;
  };

  const refreshOrders = async () => {
    if (!token) return;
    await loadRoleData(user);
  };

  // ─── Real Seller / Product / Order / Rider Mutations ───
  const activeSeller: SellerProfile | null =
    sellers.find((s) => s.id === user?.sellerProfile?.id || s.userId === user?.id) ||
    user?.sellerProfile ||
    null;

  const createSellerByAdmin = async (data: {
    ownerName: string;
    email: string;
    password: string;
    businessName: string;
    category: string;
    campus: UoGCampus | string;
    landmark?: string;
    operatingHours?: string;
    phone: string;
    payoutPhone?: string;
    description?: string;
    imageUrl?: string;
    deliveryTime?: string;
    deliveryFee?: number;
    subscriptionDays?: number;
    isApproved?: boolean;
  }): Promise<SellerProfile> => {
    const res = await sellerService.createByAdmin(data);
    const created = res.data;
    setSellers((prev) => [created, ...prev]);
    return created;
  };

  const mergeSellerState = (updated: SellerProfile) => {
    setSellers((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      return exists
        ? prev.map((s) => (s.id === updated.id ? updated : s))
        : [updated, ...prev];
    });
    if (user?.sellerProfile?.id === updated.id || user?.id === updated.userId) {
      setUser((prev) => (prev ? { ...prev, sellerProfile: updated } : prev));
    }
  };

  const updateSellerProfile = async (
    sellerId: string,
    patch: Partial<SellerProfile>
  ) => {
    const res =
      (user?.role || '').toLowerCase() === 'admin'
        ? await sellerService.updateByAdmin(sellerId, patch)
        : await sellerService.updateMe(patch);
    if (res?.data) mergeSellerState(res.data);
  };

  const toggleSellerOpen = async (sellerId: string, nextOpen?: boolean) => {
    const target = sellers.find((s) => s.id === sellerId) || activeSeller;
    await updateSellerProfile(sellerId, {
      isOpen: nextOpen ?? !(target?.isOpen ?? true),
    });
  };

  const approveSeller = async (sellerId: string, subscriptionDays = 30) => {
    const res = await sellerService.updateByAdmin(sellerId, {
      isApproved: true,
      extendDays: subscriptionDays,
    });
    if (res?.data) mergeSellerState(res.data);
  };

  const renewSellerSubscription = async (
    sellerId: string,
    days = 30,
    plan?: 'Monthly' | 'Quarterly'
  ) => {
    const res =
      (user?.role || '').toLowerCase() === 'admin'
        ? await sellerService.updateByAdmin(sellerId, {
            extendDays: days,
            subscriptionPlan: plan,
          })
        : await sellerService.updateMe({
            renewDays: days,
            subscriptionPlan: plan,
          });
    if (res?.data) mergeSellerState(res.data);
  };

  const upsertProduct = async (
    data: Omit<Product, 'id' | 'sellerId'> & { id?: string; sellerId?: string }
  ): Promise<Product> => {
    const savedRaw = data.id
      ? await sellerService.updateProduct(data.id, data)
      : await sellerService.createProduct({
          name: data.name,
          description: data.description,
          price: data.price,
          category: data.category,
          imageUrl: data.imageUrl,
          inStock: data.inStock,
          isNew: data.isNew,
          isMostSold: data.isMostSold,
        });
    const saved = normalizeProduct(savedRaw);
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists
        ? prev.map((p) => (p.id === saved.id ? saved : p))
        : [saved, ...prev];
    });
    return saved;
  };

  const toggleProductStock = async (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const savedRaw = await sellerService.updateProduct(productId, {
      inStock: !target.inStock,
    });
    const saved = normalizeProduct(savedRaw);
    setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
  };

  const deleteProduct = async (productId: string) => {
    await sellerService.deleteProduct(productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const updateCampusOrderStatus = async (
    orderId: string,
    status: CampusOrder['status']
  ) => {
    const existing = campusOrders.find((o) => o.id === orderId);
    const role = (user?.role || '').toLowerCase();
    const isDelivery = role === 'rider' || role === 'courier';

    const res =
      isDelivery && existing && !existing.courierId && String(status).toLowerCase() === 'picked_up'
        ? await orderService.accept(orderId)
        : await orderService.updateStatus(orderId, String(status).toLowerCase() as any);

    const updatedOrder = res?.data;
    if (updatedOrder) {
      setCampusOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updatedOrder : o))
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updatedOrder : o))
      );
    }
  };

  const registerRider = async (data: {
    name: string;
    email: string;
    phone: string;
    staffOrStudentId: string;
    campus: UoGCampus | string;
    password: string;
  }): Promise<CampusUser> => {
    const res = await adminService.createUser({
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      password: data.password,
      phone: data.phone.trim(),
      role: 'rider',
      campus: String(data.campus),
      staffOrStudentId: data.staffOrStudentId.trim(),
    });
    const created: CampusUser = {
      ...res.data,
      role: String(res.data.role || 'rider').toUpperCase() as AppRole,
    };
    setRiders((prev) => [created, ...prev]);
    return created;
  };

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
        catalogLoading,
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
        refreshCatalog,
        placeOrder,
        refreshOrders,
        sellers,
        products,
        campusOrders,
        activeSeller,
        riders,
        createSellerByAdmin,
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
