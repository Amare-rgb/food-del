import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UOG_THEME } from '../data/campusData';

interface Props {
  label?: string;
  onComplete: () => void | Promise<void>;
  disabled?: boolean;
}

const THUMB_SIZE = 46;
const PADDING = 4;

const SlideToCompleteButton: React.FC<Props> = ({
  label = 'Slide to Complete Delivery',
  onComplete,
  disabled = false,
}) => {
  const [trackWidth, setTrackWidth] = useState(260);
  const completingRef = useRef(false);
  const disabledRef = useRef(disabled);
  const onCompleteRef = useRef(onComplete);
  disabledRef.current = disabled;
  onCompleteRef.current = onComplete;
  const maxSlide = Math.max(40, trackWidth - THUMB_SIZE - PADDING * 2);
  const translateX = useRef(new Animated.Value(0)).current;
  const maxSlideRef = useRef(maxSlide);
  maxSlideRef.current = maxSlide;

  const complete = async () => {
    if (disabledRef.current || completingRef.current) return;
    completingRef.current = true;
    try {
      await onCompleteRef.current();
    } finally {
      completingRef.current = false;
      translateX.setValue(0);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabledRef.current,
      onMoveShouldSetPanResponder: () => !disabledRef.current,
      onPanResponderMove: (_evt, gesture) => {
        if (disabledRef.current || completingRef.current) return;
        const clamped = Math.max(0, Math.min(gesture.dx, maxSlideRef.current));
        translateX.setValue(clamped);
      },
      onPanResponderRelease: (_evt, gesture) => {
        if (disabledRef.current || completingRef.current) return;
        if (gesture.dx >= maxSlideRef.current * 0.7) {
          Animated.timing(translateX, {
            toValue: maxSlideRef.current,
            duration: 120,
            useNativeDriver: false,
          }).start(() => void complete());
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  return (
    <View
      style={[styles.track, disabled && styles.disabled]}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
    >
      <Text style={styles.label} numberOfLines={1}>
        {label} →
      </Text>

      <Animated.View
        {...panResponder.panHandlers}
        style={[styles.thumb, { transform: [{ translateX }] }]}
      >
        <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
      </Animated.View>

      <TouchableOpacity
        style={styles.quickTapTarget}
        onPress={() => void complete()}
        disabled={disabled}
        accessibilityLabel={label}
      >
        <Ionicons name="checkmark-circle" size={22} color={disabled ? '#9CA3AF' : UOG_THEME.green} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    height: 54,
    borderRadius: 16,
    backgroundColor: UOG_THEME.greenLight,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: PADDING,
    overflow: 'hidden',
    position: 'relative',
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    color: UOG_THEME.green,
    paddingHorizontal: 54,
  },
  thumb: {
    position: 'absolute',
    left: PADDING,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 13,
    backgroundColor: UOG_THEME.green,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  quickTapTarget: {
    position: 'absolute',
    right: 10,
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabled: { opacity: 0.6 },
});

export default SlideToCompleteButton;
