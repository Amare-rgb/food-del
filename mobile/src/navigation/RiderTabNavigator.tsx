import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import RiderTasksScreen from '../screens/rider/RiderTasksScreen';
import RiderDeliveryMapScreen from '../screens/rider/RiderDeliveryMapScreen';
import RiderEarningsScreen from '../screens/rider/RiderEarningsScreen';

const UOG_GREEN = '#1B5E20';
const TEXT_MUTED = '#6B7280';

export type RiderTabParamList = {
  RiderTasks: undefined;
  RiderDeliveryMap: { orderId?: string } | undefined;
  RiderEarnings: undefined;
};

const Tab = createBottomTabNavigator<RiderTabParamList>();

const RiderTabNavigator: React.FC = () => {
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
          let iconName: keyof typeof Ionicons.glyphMap = 'bicycle-outline';
          if (route.name === 'RiderTasks') {
            iconName = focused ? 'list' : 'list-outline';
          } else if (route.name === 'RiderDeliveryMap') {
            iconName = focused ? 'navigate' : 'navigate-outline';
          } else if (route.name === 'RiderEarnings') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="RiderTasks"
        component={RiderTasksScreen}
        options={{ title: 'Tasks' }}
      />
      <Tab.Screen
        name="RiderDeliveryMap"
        component={RiderDeliveryMapScreen}
        options={{ title: 'Active Route' }}
      />
      <Tab.Screen
        name="RiderEarnings"
        component={RiderEarningsScreen}
        options={{ title: 'Earnings' }}
      />
    </Tab.Navigator>
  );
};

export default RiderTabNavigator;
