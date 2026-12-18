
import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { ToastConfigParams } from 'react-native-toast-message';
import { useResponsive } from '../utils/responsive';

type ToastType = 'success' | 'error' | 'info' | 'warning';

type CustomToastProps = ToastConfigParams<{}> & {
  type: ToastType;
};

const TOAST_TYPE: Record<
  ToastType,
  {
    backgroundColor: string;
    icon: keyof typeof FontAwesome5.glyphMap;
  }
> = {
  success: {
    backgroundColor: '#2ecc71',
    icon: 'check-circle',
  },
  error: {
    backgroundColor: '#e74c3c',
    icon: 'exclamation-circle',
  },
  info: {
    backgroundColor: '#3498db',
    icon: 'info-circle',
  },
  warning: {
    backgroundColor: '#f39c12',
    icon: 'exclamation-triangle',
  },
};

export const CustomToast = ({
  type,
  text1,
  text2,
  isVisible,
  hide,
}: CustomToastProps) => {
  const responsive = useResponsive();

  const opacity = useRef(new Animated.Value(1)).current;
  const isDismissing = useRef(false);

  // Reinicia a animação sempre que o Toast fica visível
  useEffect(() => {
    if (isVisible) {
      opacity.stopAnimation();
      opacity.setValue(1);
      isDismissing.current = false;
    }
  }, [isVisible, opacity]);

  const toastType =
    TOAST_TYPE[type as ToastType] ?? TOAST_TYPE.info;

  const dismissToast = () => {
    if (isDismissing.current) return;

    isDismissing.current = true;

    Animated.timing(opacity, {
      toValue: 0,
      duration: 1000,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        hide();
      }
    });
  };

  return (
    <Animated.View style={{ opacity, width: '100%' }}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={dismissToast}
        style={[
          styles.container,
          {
            backgroundColor: toastType.backgroundColor,
          },
        ]}
      >
        <FontAwesome5
          name={toastType.icon}
          size={responsive.fontSize(30)}
          color="#FFF"
        />

        <View style={styles.textContainer}>
          {!!text1 && (
            <Text
              style={[
                styles.title,
                { fontSize: responsive.fontSize(12) },
              ]}
            >
              {text1}
            </Text>
          )}

          {!!text2 && (
            <Text
              style={[
                styles.description,
                { fontSize: responsive.fontSize(10) },
              ]}
            >
              {text2}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '90%',
    alignSelf: 'center',
    maxHeight: 80,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },

  textContainer: {
    flex: 1,
    marginLeft: 12,
  },

  title: {
    fontWeight: '600',
    color: '#FFF',
  },

  description: {
    fontWeight: '400',
    color: '#FFF',
    marginTop: 2,
  },
});