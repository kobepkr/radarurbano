import React from 'react';
import {
  ActivityIndicator, Pressable, StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Check, ChevronRight, CircleDashed, LucideIcon, X } from 'lucide-react-native';
import { Txt } from './Txt';
import { CategoryPlate } from './CategoryPlate';
import { useTheme } from '../../theme/ThemeContext';
import { Categoria, estadoColors, fonts, radius, space, type } from '../../theme/tokens';

// ---------- Botón ----------
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

export function Button({
  label, onPress, variant = 'primary', icon: Icon, loading, disabled, small, full, style, accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const palette: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.primary, fg: c.onPrimary },
    secondary: { bg: c.raised, fg: c.text },
    outline: { bg: 'transparent', fg: c.text, border: c.line },
    ghost: { bg: 'transparent', fg: c.text },
    danger: { bg: estadoColors.falso + '1F', fg: estadoColors.falso },
  };
  const p = palette[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        full && styles.btnFull,
        { backgroundColor: p.bg, borderColor: p.border ?? 'transparent', opacity: inactive ? 0.5 : pressed ? 0.82 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <>
          {Icon ? <Icon size={small ? 16 : 18} color={p.fg} strokeWidth={2.4} /> : null}
          <Txt v={small ? 'smallStrong' : 'bodyStrong'} color={p.fg}>{label}</Txt>
        </>
      )}
    </Pressable>
  );
}

// ---------- Botón de ícono ----------
export function IconButton({
  icon: Icon, onPress, label, size = 44, variant = 'surface', color, style,
}: {
  icon: LucideIcon;
  onPress?: () => void;
  label: string;
  size?: number;
  variant?: 'surface' | 'plain' | 'raised';
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const bg = variant === 'surface' ? c.surface : variant === 'raised' ? c.raised : 'transparent';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: variant === 'surface' ? StyleSheet.hairlineWidth : 0,
          borderColor: c.line,
          opacity: pressed ? 0.75 : 1,
        },
        variant === 'surface' && styles.floating,
        style,
      ]}
    >
      <Icon size={Math.round(size * 0.45)} color={color ?? c.text} strokeWidth={2.2} />
    </Pressable>
  );
}

// ---------- Chip ----------
export function Chip({
  label, selected, onPress, categoria,
}: { label: string; selected?: boolean; onPress?: () => void; categoria?: Categoria }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? c.primary : c.raised,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {categoria ? <CategoryPlate categoria={categoria} size={14} showIcon={false} /> : null}
      <Txt v="smallStrong" color={selected ? c.onPrimary : c.text}>{label}</Txt>
    </Pressable>
  );
}

// ---------- Avatar con iniciales ----------
export function Avatar({ nombre, size = 44 }: { nombre?: string; size?: number }) {
  const { c } = useTheme();
  const iniciales = (nombre || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p.charAt(0).toUpperCase())
    .join('');
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Txt
        style={{ fontFamily: fonts.extrabold, fontSize: Math.round(size * 0.38), lineHeight: Math.round(size * 0.46) }}
        color={c.onPrimary}
      >
        {iniciales}
      </Txt>
    </View>
  );
}

// ---------- Estado de confianza ----------
export function EstadoBadge({ estado }: { estado?: string }) {
  const { c } = useTheme();
  if (estado === 'confirmado') {
    return (
      <View style={[styles.badge, { backgroundColor: estadoColors.confirmado + '24' }]}>
        <Check size={13} color={estadoColors.confirmado} strokeWidth={3} />
        <Txt v="caption" color={estadoColors.confirmado}>Confirmado</Txt>
      </View>
    );
  }
  if (estado === 'falso') {
    return (
      <View style={[styles.badge, { backgroundColor: estadoColors.falso + '22' }]}>
        <X size={13} color={estadoColors.falso} strokeWidth={3} />
        <Txt v="caption" color={estadoColors.falso}>Falso</Txt>
      </View>
    );
  }
  return (
    <View style={[styles.badge, { backgroundColor: c.raised }]}>
      <CircleDashed size={13} color={c.muted} strokeWidth={2.6} />
      <Txt v="caption" color={c.muted}>Sin confirmar</Txt>
    </View>
  );
}

// ---------- Barra superior de pantallas secundarias ----------
export function TopBar({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
      {onBack ? <IconButton icon={ArrowLeft} onPress={onBack} label="Volver" variant="plain" /> : <View style={{ width: 8 }} />}
      <Txt v="title2" style={{ flex: 1 }} numberOfLines={1}>{title}</Txt>
      {right}
    </View>
  );
}

// ---------- Campo de texto con etiqueta ----------
export function Field({
  label, right, error, style, ...input
}: TextInputProps & { label: string; right?: React.ReactNode; error?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ marginBottom: space.lg }}>
      <Txt v="smallStrong" color={c.muted} style={{ marginBottom: 6 }}>{label}</Txt>
      <View style={[styles.field, { backgroundColor: c.raised, borderColor: error ? estadoColors.falso : 'transparent' }]}>
        <TextInput
          placeholderTextColor={c.faint}
          selectionColor={c.text}
          {...input}
          style={[styles.fieldInput, { color: c.text }, style]}
        />
        {right}
      </View>
      {error ? <Txt v="small" color={estadoColors.falso} style={{ marginTop: 6 }}>{error}</Txt> : null}
    </View>
  );
}

// ---------- Fila de lista (ajustes, menú) ----------
export function Row({
  icon: Icon, iconColor, label, value, onPress, right, danger, last,
}: {
  icon?: LucideIcon;
  iconColor?: string;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
  last?: boolean;
}) {
  const { c } = useTheme();
  const tint = danger ? estadoColors.falso : iconColor ?? c.text;
  const content = (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
      {Icon ? <Icon size={20} color={tint} strokeWidth={2.2} /> : null}
      <Txt v="body" color={danger ? estadoColors.falso : c.text} style={{ flex: 1 }}>{label}</Txt>
      {value ? <Txt v="small" color={c.muted}>{value}</Txt> : null}
      {right ?? (onPress && !danger ? <ChevronRight size={18} color={c.faint} /> : null)}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {content}
    </Pressable>
  );
}

export function Group({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[styles.group, { backgroundColor: c.surface }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 50,
    paddingHorizontal: 20,
    borderRadius: radius.control,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnSmall: { minHeight: 38, paddingHorizontal: 14, borderRadius: 12 },
  btnFull: { alignSelf: 'stretch' },
  floating: {
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.chip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 24,
    borderRadius: radius.chip,
    alignSelf: 'flex-start',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.control,
    borderWidth: 1.5,
    minHeight: 52,
    paddingRight: 4,
  },
  fieldInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  group: {
    borderRadius: radius.tile,
    overflow: 'hidden',
  },
});
