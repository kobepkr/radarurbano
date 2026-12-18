import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, CircleX, Info } from 'lucide-react-native';
import { Txt } from './ui/Txt';
import { useTheme } from '../theme/ThemeContext';
import { estadoColors, radius } from '../theme/tokens';

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
  autoClose?: number; // tiempo en ms para cerrar automático
}

// Aviso breve que baja desde arriba; se cierra solo o al tocar en cualquier parte.
export default function CustomAlert({
  visible,
  title,
  message,
  type = 'success',
  onClose,
  autoClose = 9000,
}: CustomAlertProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      anim.setValue(0);
      return;
    }
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduce => {
        if (cancelled) return;
        if (reduce) anim.setValue(1);
        else Animated.spring(anim, { toValue: 1, damping: 20, stiffness: 260, useNativeDriver: true }).start();
      });
    AccessibilityInfo.announceForAccessibility(`${title}. ${message}`);

    if (autoClose > 0) {
      const timer = setTimeout(onClose, autoClose);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const tono = type === 'error' ? estadoColors.falso : type === 'info' ? c.text : estadoColors.confirmado;
  const Icon = type === 'error' ? CircleX : type === 'info' ? Info : CircleCheck;

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });

  return (
    <Modal transparent visible={visible} animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.root} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar aviso">
        <Animated.View
          style={[
            styles.toast,
            {
              marginTop: insets.top + 12,
              backgroundColor: c.surface,
              borderColor: c.line,
              opacity: anim,
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={[styles.franja, { backgroundColor: tono }]} />
          <Icon size={24} color={tono} strokeWidth={2.4} />
          <View style={{ flex: 1 }}>
            <Txt v="bodyStrong">{title}</Txt>
            {message ? <Txt v="small" color={c.muted} style={{ marginTop: 2 }}>{message}</Txt> : null}
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 12 },
  toast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 14,
    paddingLeft: 18,
    paddingRight: 16,
    borderRadius: radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  franja: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
});
