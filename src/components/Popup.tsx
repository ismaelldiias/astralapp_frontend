import React, { useRef, ReactNode } from 'react';
import {
  Modal,
  Pressable,
  Animated,
  PanResponder,
  TouchableOpacity,
  Text,
} from 'react-native';
import { globalStyles } from '../styles/globalStyles';

interface PopupProps {
  visible: boolean;
  onClose: () => void;
  children?: ReactNode;
}

export default function Popup({
  visible,
  onClose,
  children,
}: PopupProps) {
  const pan = useRef(new Animated.ValueXY()).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: Animated.event(
        [null, { dx: pan.x, dy: pan.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: () => {},
    })
  ).current;

  return (
    <Modal transparent visible={visible} animationType="fade">
      <Pressable style={globalStyles.overlay} onPress={onClose}>
        <Animated.View
          style={[globalStyles.popup, pan.getLayout()]}
          {...panResponder.panHandlers}
        >
          <TouchableOpacity
            onPress={onClose}
            style={globalStyles.closeButton}
          >
            <Text style={globalStyles.closeText}>✕</Text>
          </TouchableOpacity>

          {children}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}