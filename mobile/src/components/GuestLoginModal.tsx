import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UOG_THEME } from '../data/campusData';

interface Props {
  visible: boolean;
  title?: string;
  message: string;
  onClose: () => void;
  onSignIn: () => void;
}

const GuestLoginModal: React.FC<Props> = ({
  visible,
  title = 'Sign In Required',
  message,
  onClose,
  onSignIn,
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="person-circle-outline" size={34} color={UOG_THEME.green} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.cancelText}>Maybe Later</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => {
              onClose();
              onSignIn();
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.loginText}>Sign In / Register</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: UOG_THEME.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '700', color: UOG_THEME.textDark, textAlign: 'center' },
  message: {
    fontSize: 14,
    color: UOG_THEME.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 20, width: '100%' },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: UOG_THEME.background,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '600', color: UOG_THEME.textMuted },
  loginBtn: {
    flex: 1.3,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: UOG_THEME.gold,
    alignItems: 'center',
  },
  loginText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default GuestLoginModal;
