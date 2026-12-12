import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { useApp } from '../context/AppContext';
import { UOG_THEME } from '../data/campusData';
import CampusLocationModal from '../components/CampusLocationModal';
import GuestLoginModal from '../components/GuestLoginModal';

interface MenuRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  badgeText?: string;
  danger?: boolean;
  onPress: () => void;
}

const MenuRow: React.FC<MenuRowProps> = ({
  icon,
  label,
  subtitle,
  badgeText,
  danger,
  onPress,
}) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.75}>
    <View
      style={[
        styles.menuIcon,
        danger && { backgroundColor: '#FEE2E2' },
      ]}
    >
      <Ionicons
        name={icon}
        size={20}
        color={danger ? '#DC2626' : UOG_THEME.green}
      />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.menuLabel, danger && { color: '#DC2626' }]}>{label}</Text>
      {subtitle ? <Text style={styles.menuSub}>{subtitle}</Text> : null}
    </View>
    {badgeText ? (
      <View style={styles.earnBadge}>
        <Text style={styles.earnBadgeText}>{badgeText}</Text>
      </View>
    ) : null}
    <Ionicons name="chevron-forward" size={18} color={UOG_THEME.textMuted} />
  </TouchableOpacity>
);

const ProfileScreen = ({ navigation }: any) => {
  const rootNav = useNavigation<any>();
  const nav = navigation || rootNav;
  const {
    user,
    logout,
    campus,
    setCampus,
    dormBlock,
    dormRoom,
    setDormLocation,
    setIsCustomerView,
  } = useApp();

  const [campusModalVisible, setCampusModalVisible] = useState(false);
  const [loginPrompt, setLoginPrompt] = useState<{
    visible: boolean;
    message: string;
  }>({ visible: false, message: '' });
  const [infoModal, setInfoModal] = useState<{
    visible: boolean;
    title: string;
    body: string;
  }>({ visible: false, title: '', body: '' });

  const isGuest = !user;
  const isSellerRole = (user?.role || '').toUpperCase() === 'SELLER';
  const isApprovedSeller =
    isSellerRole &&
    (user?.sellerProfile ? user.sellerProfile.isApproved === true : true);

  const dormSummary = dormBlock
    ? `${campus} Campus • ${dormBlock}${dormRoom ? `, Room ${dormRoom}` : ''}`
    : `${campus} Campus, UoG`;

  const promptLogin = (message: string) => {
    setLoginPrompt({ visible: true, message });
  };

  const handleOrdersPress = () => {
    if (isGuest) {
      return promptLogin('Sign in or create an account to view your order history.');
    }
    navigation.navigate('CustomerTabs', { screen: 'Orders' });
  };

  const handleBecomeSeller = () => {
    const parent = nav.getParent?.();
    if (parent) {
      parent.navigate('SellerRegister');
    } else {
      nav.navigate('SellerRegister');
    }
  };

  const handleSettings = () => {
    if (!isGuest) {
      navigation.navigate('EditProfile');
      return;
    }
    setInfoModal({
      visible: true,
      title: 'Settings',
      body: 'Sign in to manage your profile photo, phone number, and campus delivery preferences.',
    });
  };

  const handleAbout = () => {
    setInfoModal({
      visible: true,
      title: 'About UoG Campus Delivery',
      body: 'Fast, student-friendly food, stationery & mini-shop delivery across University of Gondar campuses (Tewodros, Maraki, Atse Fasil, and GC).\n\nSupport: +251 900 000 000',
    });
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* ─── Minimalist Header ─── */}
        <View style={styles.headerCard}>
          <View style={styles.avatar}>
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>
                {isGuest ? 'G' : user?.name?.[0]?.toUpperCase() || 'U'}
              </Text>
            )}
          </View>

          {isGuest ? (
            <React.Fragment>
              <Text style={styles.name}>Guest User</Text>
              <Text style={styles.subText}>{dormSummary}</Text>
              <TouchableOpacity
                style={styles.signInBtn}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Login')}
              >
                <Ionicons name="log-in-outline" size={18} color="#1F2937" />
                <Text style={styles.signInBtnText}>Sign In / Customer Sign Up</Text>
              </TouchableOpacity>
            </React.Fragment>
          ) : (
            <React.Fragment>
              <Text style={styles.name}>{user.name}</Text>
              <Text style={styles.subText}>{user.email}</Text>
              <View style={styles.campusBadge}>
                <Ionicons name="school" size={14} color={UOG_THEME.green} />
                <Text style={styles.campusBadgeText}>{dormSummary}</Text>
              </View>
            </React.Fragment>
          )}
        </View>

        {/* ─── Menu List ─── */}
        <View style={styles.menuCard}>
          <MenuRow
            icon="location-outline"
            label="Campus & Dorm Location"
            subtitle={dormSummary}
            onPress={() => setCampusModalVisible(true)}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="receipt-outline"
            label="Orders"
            subtitle={isGuest ? 'Sign in to view orders' : 'Track active & past deliveries'}
            onPress={handleOrdersPress}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="heart-outline"
            label="Liked"
            subtitle="Favorite foods & lounges"
            onPress={() => navigation.navigate('Favorites')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="storefront-outline"
            label="Become a Seller"
            subtitle="Open your UoG lounge or campus shop"
            badgeText="Earn"
            onPress={handleBecomeSeller}
          />
          {isApprovedSeller && (
            <React.Fragment>
              <View style={styles.divider} />
              <MenuRow
                icon="swap-horizontal-outline"
                label="Switch to Seller Dashboard"
                subtitle="Manage lounge orders, menu & subscription"
                onPress={() => setIsCustomerView(false)}
              />
            </React.Fragment>
          )}
        </View>

        <View style={styles.menuCard}>
          <MenuRow
            icon="settings-outline"
            label="Settings"
            subtitle={isGuest ? 'App preferences' : 'Edit profile & preferences'}
            onPress={handleSettings}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="information-circle-outline"
            label="About App"
            subtitle="UoG Campus Delivery v1.0"
            onPress={handleAbout}
          />
          {!isGuest && (
            <React.Fragment>
              <View style={styles.divider} />
              <MenuRow
                icon="log-out-outline"
                label="Sign Out"
                danger
                onPress={handleLogout}
              />
            </React.Fragment>
          )}
        </View>

        <View style={{ height: 28 }} />
      </ScrollView>

      <CampusLocationModal
        visible={campusModalVisible}
        onClose={() => setCampusModalVisible(false)}
        currentCampus={campus}
        currentBlock={dormBlock}
        currentRoom={dormRoom}
        onSave={async (nextCampus, block, room) => {
          await setCampus(nextCampus);
          await setDormLocation(block, room);
        }}
      />

      <GuestLoginModal
        visible={loginPrompt.visible}
        message={loginPrompt.message}
        onClose={() => setLoginPrompt({ visible: false, message: '' })}
        onSignIn={() => navigation.navigate('Login')}
      />

      <Modal
        visible={infoModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoModal({ visible: false, title: '', body: '' })}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>{infoModal.title}</Text>
            <Text style={styles.infoBody}>{infoModal.body}</Text>
            <TouchableOpacity
              style={styles.infoCloseBtn}
              onPress={() => setInfoModal({ visible: false, title: '', body: '' })}
            >
              <Text style={styles.infoCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: UOG_THEME.background },
  headerCard: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    paddingVertical: 26,
    paddingHorizontal: 20,
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 12,
  },
  avatarImage: { width: 82, height: 82 },
  avatarText: { fontSize: 32, fontWeight: '800', color: '#FFFFFF' },
  name: { fontSize: 20, fontWeight: '800', color: UOG_THEME.textDark },
  subText: { fontSize: 13, color: UOG_THEME.textMuted, marginTop: 4 },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UOG_THEME.gold,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
    marginTop: 14,
  },
  signInBtnText: { fontSize: 14, fontWeight: '800', color: '#1F2937' },
  campusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UOG_THEME.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 10,
  },
  campusBadgeText: { fontSize: 12, fontWeight: '700', color: UOG_THEME.green },

  menuCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuLabel: { fontSize: 15, fontWeight: '600', color: UOG_THEME.textDark },
  menuSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  earnBadge: {
    backgroundColor: UOG_THEME.goldLight,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  earnBadgeText: { fontSize: 11, fontWeight: '800', color: '#B45309' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 14 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  infoBox: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  infoTitle: { fontSize: 18, fontWeight: '700', color: UOG_THEME.textDark },
  infoBody: { fontSize: 14, color: UOG_THEME.textMuted, marginTop: 10, lineHeight: 20 },
  infoCloseBtn: {
    marginTop: 18,
    backgroundColor: UOG_THEME.green,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  infoCloseText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default ProfileScreen;
