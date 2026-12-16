import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import type { Product } from '../types/types';

import SellerDashboardScreen from '../screens/seller/SellerDashboardScreen';
import SellerOrdersScreen from '../screens/seller/SellerOrdersScreen';
import SellerEarningsScreen from '../screens/seller/SellerEarningsScreen';
import SellerProductsScreen from '../screens/seller/SellerProductsScreen';
import SellerUsersScreen from '../screens/seller/SellerUsersScreen';
import SellerAccountScreen from '../screens/seller/SellerAccountScreen';
import SellerAddEditProduct from '../screens/seller/SellerAddEditProduct';

const UOG_GREEN = '#1B5E20';
const UOG_GREEN_TINT = '#E8F5E9';
const TEXT_MUTED = '#6B7280';

export type SellerTabParamList = {
  SellerDashboard: undefined;
  SellerOrders: undefined;
  SellerEarnings: undefined;
  SellerProducts: undefined;
  SellerUsers: undefined;
  SellerAccount: undefined;
};

export type SellerStackParamList = {
  SellerTabs: undefined;
  SellerAddEditProduct: { product?: Product } | undefined;
};

const Tab = createBottomTabNavigator<SellerTabParamList>();
const Stack = createNativeStackNavigator<SellerStackParamList>();

const TAB_ICONS: Record<
  keyof SellerTabParamList,
  { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }
> = {
  SellerDashboard: { active: 'grid', inactive: 'grid-outline' },
  SellerOrders: { active: 'bag-handle', inactive: 'bag-handle-outline' },
  SellerEarnings: { active: 'wallet', inactive: 'wallet-outline' },
  SellerProducts: { active: 'pricetags', inactive: 'pricetags-outline' },
  SellerUsers: { active: 'people', inactive: 'people-outline' },
  SellerAccount: { active: 'person-circle', inactive: 'person-circle-outline' },
};

const SellerTabs: React.FC = () => {
  const { activeSeller, campusOrders } = useApp();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 10);

  const pendingOrdersCount = activeSeller
    ? campusOrders.filter((o) => {
        if (o.sellerId !== activeSeller.id) return false;
        const s = String(o.status).toLowerCase();
        return s === 'pending' || s === 'approved' || s === 'preparing';
      }).length
    : 0;

  return (
    <Tab.Navigator
      initialRouteName="SellerDashboard"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: UOG_GREEN,
        tabBarInactiveTintColor: TEXT_MUTED,
        tabBarAllowFontScaling: false,
        tabBarStyle: [
          styles.tabBar,
          {
            height: 60 + bottomInset,
            paddingBottom: bottomInset,
          },
        ],
        tabBarItemStyle: styles.tabItem,
        tabBarIconStyle: styles.tabIconBox,
        tabBarLabelStyle: styles.tabLabel,
        tabBarBadge:
          route.name === 'SellerOrders' && pendingOrdersCount > 0
            ? pendingOrdersCount
            : undefined,
        tabBarBadgeStyle: styles.tabBadge,
        tabBarIcon: ({ color, focused }) => {
          const iconPair = TAB_ICONS[route.name as keyof SellerTabParamList];
          const iconName = focused ? iconPair.active : iconPair.inactive;
          return (
            <View style={[styles.iconPill, focused && styles.iconPillActive]}>
              <Ionicons name={iconName} size={20} color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen
        name="SellerDashboard"
        component={SellerDashboardScreen}
        options={{ title: 'Overview' }}
      />
      <Tab.Screen
        name="SellerOrders"
        component={SellerOrdersScreen}
        options={{ title: 'Orders' }}
      />
      <Tab.Screen
        name="SellerEarnings"
        component={SellerEarningsScreen}
        options={{ title: 'Earnings' }}
      />
      <Tab.Screen
        name="SellerProducts"
        component={SellerProductsScreen}
        options={{ title: 'Product' }}
      />
      <Tab.Screen
        name="SellerUsers"
        component={SellerUsersScreen}
        options={{ title: 'Users' }}
      />
      <Tab.Screen
        name="SellerAccount"
        component={SellerAccountScreen}
        options={{ title: 'Account' }}
      />
    </Tab.Navigator>
  );
};

const SellerTabNavigator: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SellerTabs" component={SellerTabs} />
      <Stack.Screen name="SellerAddEditProduct" component={SellerAddEditProduct} />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    paddingTop: 6,
    paddingHorizontal: 4,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
  },
  tabItem: {
    paddingVertical: 2,
    justifyContent: 'center',
  },
  tabIconBox: {
    width: 42,
    height: 28,
    marginBottom: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    includeFontPadding: false,
  },
  tabBadge: {
    backgroundColor: '#D97706',
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  iconPill: {
    width: 38,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: UOG_GREEN_TINT,
  },
});

export default SellerTabNavigator;
