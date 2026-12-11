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
  onComplete: () => void;
}

const THUMB_SIZE = 46;
const PADDING = 4;

const SlideToCompleteButton: React.FC<Props> = ({
  label = 'Slide to Complete Delivery',
  onComplete,
}) => {
  const [trackWidth, setTrackWidth] = useState(260);
  const maxSlide = Math.max(40, trackWidth - THUMB_SIZE - PADDING * 2);
  const translateX = useRef(new Animated.Value(0)).current;
  const maxSlideRef = useRef(maxSlide);
  maxSlideRef.current = maxSlide;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gesture) => {
        const clamped = Math.max(0, Math.min(gesture.dx, maxSlideRef.current));
        translateX.setValue(clamped);
      },
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dx >= maxSlideRef.current * 0.7) {
          Animated.timing(translateX, {
            toValue: maxSlideRef.current,
            duration: 120,
            useNativeDriver: false,
          }).start(() => {
            onComplete();
            translateX.setValue(0);
          });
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
      style={styles.track}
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
        onPress={onComplete}
        accessibilityLabel={label}
      >
        <Ionicons name="checkmark-circle" size={22} color={UOG_THEME.green} />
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
});

export default SlideToCompleteButton;
