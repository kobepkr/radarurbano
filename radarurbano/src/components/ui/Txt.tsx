import React from 'react';
import { StyleSheet, Text, TextProps } from 'react-native';
import { type, TypeVariant } from '../../theme/tokens';
import { useTheme } from '../../theme/ThemeContext';

type Props = TextProps & { v?: TypeVariant; color?: string; center?: boolean };

export function Txt({ v = 'body', color, center, style, ...rest }: Props) {
  const { c } = useTheme();
  return (
    <Text
      {...rest}
      style={[styles.base, type[v], { color: color ?? c.text }, center && styles.center, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: { includeFontPadding: false },
  center: { textAlign: 'center' },
});
