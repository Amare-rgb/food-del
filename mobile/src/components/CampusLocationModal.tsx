import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { getCampusCards, UOG_THEME } from '../data/campusData';
import type { UoGCampus } from '../types/types';

interface Props {
  visible: boolean;
  onClose: () => void;
  currentCampus: UoGCampus | string;
  currentBlock: string;
  currentRoom: string;
  onSave: (campus: UoGCampus | string, block: string, room: string) => Promise<void> | void;
}

const CampusLocationModal: React.FC<Props> = ({
  visible,
  onClose,
  currentCampus,
  currentBlock,
  currentRoom,
  onSave,
}) => {
  const { sellers, campuses } = useApp();
  const campusOptions = getCampusCards(sellers, campuses);
  const [selectedCampus, setSelectedCampus] = useState<string>(currentCampus || 'Tewodros');
  const [block, setBlock] = useState(currentBlock || '');
  const [room, setRoom] = useState(currentRoom || '');

  useEffect(() => {
    if (visible) {
      setSelectedCampus(currentCampus || 'Tewodros');
      setBlock(currentBlock || '');
      setRoom(currentRoom || '');
    }
  }, [visible, currentCampus, currentBlock, currentRoom]);

  const handleConfirm = async () => {
    await onSave(selectedCampus, block.trim(), room.trim());
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Select UoG Campus & Dorm</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={UOG_THEME.textDark} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Campus</Text>
            {campusOptions.map((c) => {
              const active = selectedCampus === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.campusRow, active && styles.campusRowActive]}
                  onPress={() => setSelectedCampus(c.id)}
                  activeOpacity={0.85}
                >
                  <View style={styles.campusIcon}>
                    <Ionicons
                      name="school"
                      size={20}
                      color={active ? '#FFFFFF' : UOG_THEME.green}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.campusLabel}>{c.label}</Text>
                    <Text style={styles.campusSub}>{c.subtitle}</Text>
                  </View>
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'ellipse-outline'}
                    size={22}
                    color={active ? UOG_THEME.green : '#D1D5DB'}
                  />
                </TouchableOpacity>
              );
            })}

            <Text style={[styles.label, { marginTop: 16 }]}>Dorm / Office Location (Optional)</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                placeholder="Dorm Block (e.g. Block 12)"
                placeholderTextColor={UOG_THEME.textMuted}
                value={block}
                onChangeText={setBlock}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Room (e.g. 204)"
                placeholderTextColor={UOG_THEME.textMuted}
                value={room}
                onChangeText={setRoom}
              />
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.saveBtn} onPress={handleConfirm} activeOpacity={0.9}>
            <Text style={styles.saveBtnText}>Save Campus Location</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: { fontSize: 18, fontWeight: '700', color: UOG_THEME.textDark },
  closeBtn: { padding: 4 },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: UOG_THEME.textMuted,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  campusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  campusRowActive: {
    borderColor: UOG_THEME.green,
    backgroundColor: UOG_THEME.greenLight,
  },
  campusIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  campusLabel: { fontSize: 15, fontWeight: '700', color: UOG_THEME.textDark },
  campusSub: { fontSize: 12, color: UOG_THEME.textMuted, marginTop: 2 },
  inputRow: { flexDirection: 'row', marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: UOG_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: UOG_THEME.textDark,
    backgroundColor: UOG_THEME.background,
  },
  saveBtn: {
    backgroundColor: UOG_THEME.green,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});

export default CampusLocationModal;
