import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';

import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SIZES } from '../utils/theme';
import type { SellerProfile, UoGCampus } from '../types/types';

// ─── Auth screens ───
import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';

// ─── Customer & Guest screens ───
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import CampusDetailScreen from '../screens/CampusDetailScreen';
import LoungeDetailScreen from '../screens/LoungeDetailScreen';
import FoodDetailScreen from '../screens/FoodDetailScreen';
import CartScreen from '../screens/CartScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import ChapaPaymentScreen from '../screens/ChapaPaymentScreen';
import OrderSuccessScreen from '../screens/OrderSuccessScreen';
import OrdersScreen from '../screens/OrdersScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import SellerRegisterScreen from '../screens/seller/SellerRegisterScreen';

// ─── Role Navigators ───
import AdminDrawerNavigator from './AdminDrawerNavigator';
import SellerTabNavigator from './SellerTabNavigator';
import RiderTabNavigator from './RiderTabNavigator';

const UOG_GREEN = '#1B5E20';

// ═══════════════════════════════════════════
// Types
// ═══════════════════════════════════════════
export type CustomerSubStackParamList = {
  CampusDetail: { campus: UoGCampus | string };
  LoungeDetail: { seller?: SellerProfile; sellerId?: string; loungeId?: string };
  FoodDetail: { food?: any; foodId?: string };
  Favorites: undefined;
  EditProfile: undefined;
  SellerRegister: undefined;
};

export type RootStackParamList = CustomerSubStackParamList & {
  CustomerTabs:
    | { screen?: keyof CustomerTabParamList; params?: Record<string, any> }
    | undefined;
  Onboarding: undefined;
  Login:
    | { prefillEmail?: string; notice?: string; registeredSeller?: boolean }
    | undefined;
  AdminDrawer: undefined;
  SellerTabs: undefined;
  RiderTabs: undefined;
  CourierDrawer: undefined;
  Checkout:
    | { total?: number; delivery?: number; vat?: number; itemCount?: number }
    | undefined;
  ChapaPayment: { orderId: string; total: number };
  // ✅ OrderSuccess now accepts the full Chapa payload
  OrderSuccess:
    | {
        orderId?: string;
        total?: number;
        method?: string;
        txRef?: string;
        paidAt?: string;
      }
    | undefined;
  CartModal: undefined;
};

export type CustomerTabParamList = {
  Home: undefined;
  Search: undefined;
  Cart: undefined;
  Orders: undefined;
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<CustomerTabParamList>();

// ═══════════════════════════════════════════
// CUSTOMER & GUEST BOTTOM TABS
// ═══════════════════════════════════════════
const CustomerTabs: React.FC = () => {
  const { cartCount } = useApp();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: UOG_GREEN,
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
          height: 65,
          paddingBottom: 10,
          paddingTop: 8,
          backgroundColor: COLORS.white,
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
        },
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Search') iconName = 'search';
          else if (route.name === 'Cart') iconName = 'cart';
          else if (route.name === 'Orders') iconName = 'receipt';
          else if (route.name === 'Profile') iconName = 'person';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarBadge:
          route.name === 'Cart' && cartCount > 0 ? cartCount : undefined,
        tabBarBadgeStyle: { backgroundColor: UOG_GREEN },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

// ═══════════════════════════════════════════
// LOADING SCREEN
// ═══════════════════════════════════════════
const LoadingScreen: React.FC = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color={UOG_GREEN} />
    <Text style={styles.loadingText}>Loading...</Text>
  </View>
);

// ═══════════════════════════════════════════
// ROOT NAVIGATOR (Guest-first + Role Routing)
// ═══════════════════════════════════════════
const AppNavigator: React.FC = () => {
  const { user, loading, isCustomerView } = useApp();

  if (loading) return <LoadingScreen />;

  const role = (user?.role || '').toUpperCase();

  return (
    <NavigationContainer>
      {role === 'ADMIN' ? (
        <AdminDrawerNavigator />
      ) : role === 'SELLER' && !isCustomerView ? (
        <SellerTabNavigator />
      ) : role === 'RIDER' || role === 'COURIER' ? (
        <RiderTabNavigator />
      ) : (
        <Stack.Navigator
          initialRouteName="CustomerTabs"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
          <Stack.Screen name="CampusDetail" component={CampusDetailScreen} />
          <Stack.Screen name="LoungeDetail" component={LoungeDetailScreen} />
          <Stack.Screen name="SellerRegister" component={SellerRegisterScreen} />
          <Stack.Screen name="FoodDetail" component={FoodDetailScreen} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} />
          <Stack.Screen name="ChapaPayment" component={ChapaPaymentScreen} />
          <Stack.Screen name="OrderSuccess" component={OrderSuccessScreen} />
          <Stack.Screen name="Favorites" component={FavoritesScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen
            name="CartModal"
            component={CartScreen}
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen name="Login" component={LoginScreen} />
          {!user && (
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          )}
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  loadingText: {
    ...FONTS.body,
    color: COLORS.gray,
    marginTop: SIZES.md,
  },
});

export default AppNavigator;
