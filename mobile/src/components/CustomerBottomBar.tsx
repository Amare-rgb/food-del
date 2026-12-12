import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { useApp } from '../context/AppContext';
import { COLORS } from '../utils/theme';

export type CustomerTabName = 'Home' | 'Cart' | 'Search' | 'Orders' | 'Profile';

interface Props {
  activeTab?: CustomerTabName;
}

const UOG_GREEN = '#1B5E20';
const MUTED_GRAY = '#6B7280';

const TABS: {
  name: CustomerTabName;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { name: 'Home', label: 'Home', icon: 'home' },
  { name: 'Cart', label: 'Cart', icon: 'cart' },
  { name: 'Search', label: 'Search', icon: 'search' },
  { name: 'Orders', label: 'Orders', icon: 'receipt' },
  { name: 'Profile', label: 'Profile', icon: 'person' },
];

/**
 * Reusable bottom navigation bar imported on detail and sub-screens so
 * Home, Cart, Search, Orders, and Profile remain accessible from every page.
 */
const CustomerBottomBar: React.FC<Props> = ({ activeTab }) => {
  const navigation = useNavigation<any>();
  const { cartCount } = useApp();

  const handlePress = (tab: CustomerTabName) => {
    navigation.navigate('CustomerTabs', { screen: tab });
  };

  return (
    <View style={styles.bar}>
      {TABS.map((tab) => {
        const active = activeTab === tab.name;
        const color = active ? UOG_GREEN : MUTED_GRAY;
        const showBadge = tab.name === 'Cart' && cartCount > 0;

        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.item}
            onPress={() => handlePress(tab.name)}
            activeOpacity={0.75}
            accessibilityLabel={tab.label}
          >
            <View style={styles.iconWrap}>
              <Ionicons name={tab.icon} size={23} color={color} />
              {showBadge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {cartCount > 99 ? '99+' : cartCount}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, { color }]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    height: 65,
    paddingBottom: 8,
    paddingTop: 6,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: UOG_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});

export default CustomerBottomBar;
