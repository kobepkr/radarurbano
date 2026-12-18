// src/components/ConnectionStatus.tsx
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { Txt } from './ui/Txt';
import { useTheme } from '../theme/ThemeContext';
import { categorias, radius } from '../theme/tokens';

interface ConnectionStatusProps {
  pendingCount: number;
  top?: number; // distancia desde el borde superior seguro (debajo de la barra flotante)
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ pendingCount, top = 64 }) => {
  const { isOnline } = useNetworkStatus();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();

  if (isOnline && pendingCount === 0) return null;

  const offline = !isOnline;
  const texto = offline
    ? pendingCount > 0
      ? `Sin conexión. ${pendingCount} ${pendingCount === 1 ? 'reporte se enviará' : 'reportes se enviarán'} al volver la señal.`
      : 'Sin conexión. Tus reportes se guardan y se envían al volver la señal.'
    : `Enviando ${pendingCount} ${pendingCount === 1 ? 'reporte pendiente' : 'reportes pendientes'}…`;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.banner, { top: insets.top + top, backgroundColor: c.surface, borderColor: c.line }]}
    >
      {offline ? (
        <WifiOff size={18} color={categorias.transito.color} strokeWidth={2.4} />
      ) : (
        <ActivityIndicator size="small" color={c.text} />
      )}
      <Txt v="small" style={{ flex: 1 }}>{texto}</Txt>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
});
