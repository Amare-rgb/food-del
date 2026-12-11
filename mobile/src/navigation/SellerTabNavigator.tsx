import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import type { Product } from '../types/types';

import SellerOrdersScreen from '../screens/seller/SellerOrdersScreen';
import SellerProductsScreen from '../screens/seller/SellerProductsScreen';
import SellerDashboardScreen from '../screens/seller/SellerDashboardScreen';
import SellerAddEditProduct from '../screens/seller/SellerAddEditProduct';

const UOG_GREEN = '#1B5E20';
const UOG_GOLD = '#E5A93C';
const BG_OFF_WHITE = '#F8F9FA';
const TEXT_DARK = '#1F2937';
const TEXT_MUTED = '#6B7280';

export type SellerTabParamList = {
  SellerOrders: undefined;
  SellerProducts: undefined;
  SellerDashboard: undefined;
  SellerAccount: undefined;
};

export type SellerStackParamList = {
  SellerTabs: undefined;
  SellerAddEditProduct: { product?: Product } | undefined;
};

const Tab = createBottomTabNavigator<SellerTabParamList>();
const Stack = createNativeStackNavigator<SellerStackParamList>();

const getSubscriptionSummary = (expiry?: string) => {
  if (!expiry) {
    return { active: false, label: 'Pending Activation', daysLeft: 0 };
  }
  const diffMs = new Date(expiry).getTime() - Date.now();
  const daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  return {
    active: diffMs > 0,
    label: diffMs > 0 ? `Active • ${daysLeft} Days Left` : 'Expired',
    daysLeft,
  };
};

const SellerAccountScreen: React.FC = () => {
  const { user, logout, setIsCustomerView, activeSeller, toggleSellerOpen } = useApp();
  const profile = activeSeller;
  const isOpen = profile.isOpen;

  const sub = getSubscriptionSummary(profile?.subscriptionExpiry);
  const storeName = profile?.businessName || user?.name || 'My Campus Store';

  const handleToggleOpen = (next: boolean) => {
    toggleSellerOpen(profile.id, next);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerCard}>
          <View style={styles.avatar}>
            <Ionicons name="storefront" size={28} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.storeName}>{storeName}</Text>
            <Text style={styles.storeMeta}>
              {profile?.category || 'Campus Vendor'} • {profile?.campus || user?.campus || 'UoG'}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: isOpen ? '#DCFCE7' : '#FEE2E2' }]}>
            <Text style={[styles.statusText, { color: isOpen ? '#15803D' : '#B91C1C' }]}>
              {isOpen ? '• Open' : '• Closed'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.cardTitle}>Store Open / Closed</Text>
              <Text style={styles.cardSub}>
                Pause incoming orders anytime during breaks or closing hours.
              </Text>
            </View>
            <Switch
              value={isOpen}
              onValueChange={handleToggleOpen}
              trackColor={{ false: '#D1D5DB', true: '#86EFAC' }}
              thumbColor={isOpen ? UOG_GREEN : '#9CA3AF'}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Monthly Subscription</Text>
          <View style={[styles.subRow, { marginTop: 10 }]}>
            <View
              style={[
                styles.subBadge,
                { backgroundColor: sub.active ? '#FEF3C7' : '#FEE2E2' },
              ]}
            >
              <Ionicons
                name={sub.active ? 'checkmark-circle' : 'alert-circle'}
                size={16}
                color={sub.active ? '#B45309' : '#B91C1C'}
              />
              <Text
                style={[
                  styles.subBadgeText,
                  { color: sub.active ? '#B45309' : '#B91C1C' },
                ]}
              >
                {sub.label}
              </Text>
            </View>
            <Text style={styles.approvalText}>
              {profile?.isApproved ? 'Approved' : 'Awaiting Approval'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.switchBtn}
          activeOpacity={0.85}
          onPress={() => setIsCustomerView(true)}
        >
          <Ionicons name="swap-horizontal" size={20} color="#FFFFFF" />
          <Text style={styles.switchBtnText}>Switch to Customer View</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutBtn}
          activeOpacity={0.85}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text style={styles.logoutBtnText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const SellerTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: UOG_GREEN,
        tabBarInactiveTintColor: TEXT_MUTED,
        tabBarStyle: {
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'receipt-outline';
          if (route.name === 'SellerOrders') {
            iconName = focused ? 'receipt' : 'receipt-outline';
          } else if (route.name === 'SellerProducts') {
            iconName = focused ? 'fast-food' : 'fast-food-outline';
          } else if (route.name === 'SellerDashboard') {
            iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          } else if (route.name === 'SellerAccount') {
            iconName = focused ? 'storefront' : 'storefront-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="SellerOrders"
        component={SellerOrdersScreen}
        options={{ title: 'Orders' }}
      />
      <Tab.Screen
        name="SellerProducts"
        component={SellerProductsScreen}
        options={{ title: 'Menu/Products' }}
      />
      <Tab.Screen
        name="SellerDashboard"
        component={SellerDashboardScreen}
        options={{ title: 'Dashboard/Sales' }}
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
  safe: { flex: 1, backgroundColor: BG_OFF_WHITE },
  container: { padding: 16, gap: 14 },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: UOG_GREEN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storeName: { fontSize: 17, fontWeight: '700', color: TEXT_DARK },
  storeMeta: { fontSize: 13, color: TEXT_MUTED, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusText: { fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: TEXT_DARK },
  cardSub: { fontSize: 13, color: TEXT_MUTED, marginTop: 4 },
  subRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  subBadgeText: { fontSize: 13, fontWeight: '700' },
  approvalText: { fontSize: 12, fontWeight: '600', color: TEXT_MUTED },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: UOG_GOLD,
    paddingVertical: 14,
    borderRadius: 16,
  },
  switchBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 14,
    borderRadius: 16,
  },
  logoutBtnText: { fontSize: 15, fontWeight: '600', color: '#DC2626' },
});

export default SellerTabNavigator;
