import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { Txt } from './Txt';
import { IconButton } from './primitives';
import { useTheme } from '../../theme/ThemeContext';
import { radius } from '../../theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  leading?: React.ReactNode; // elemento a la izquierda del título (p. ej. la señal de categoría)
  children: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  keyboard?: boolean;
  heightRatio?: number;
};

// Hoja modal inferior: velo que aparece con fundido y panel que sube (respeta "reducir movimiento").
export function Sheet({
  visible, onClose, title, subtitle, leading, children, footer, scroll = true, keyboard = false, heightRatio = 0.88,
}: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const anim = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      anim.setValue(0);
      return;
    }
    anim.setValue(1);
    Animated.spring(anim, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 220, mass: 0.9 }).start();
  }, [visible, reduceMotion, anim]);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 90] });

  const body = scroll ? (
    <ScrollView
      style={{ flexShrink: 1 }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, { flexShrink: 1 }]}>{children}</View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
        />
        <KeyboardAvoidingView behavior={keyboard ? 'padding' : undefined}>
          <Animated.View
            style={[
              styles.panel,
              {
                backgroundColor: c.surface,
                maxHeight: height * heightRatio,
                paddingBottom: Math.max(insets.bottom, 12) + 8,
                transform: [{ translateY }],
              },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: c.line }]} />
            {title ? (
              <View style={styles.header}>
                {leading}
                <View style={{ flex: 1 }}>
                  <Txt v="title2">{title}</Txt>
                  {subtitle ? <Txt v="small" color={c.muted} style={{ marginTop: 2 }}>{subtitle}</Txt> : null}
                </View>
                <IconButton icon={X} onPress={onClose} label="Cerrar" variant="raised" size={38} />
              </View>
            ) : null}
            {body}
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  panel: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: 8,
  },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 14,
  },
  content: { paddingHorizontal: 20, paddingBottom: 8 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
});
