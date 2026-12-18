import React from 'react';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import { Check, LocateFixed, MessageCircle, MoreVertical } from 'lucide-react-native';
import { Txt } from './ui/Txt';
import { EstadoBadge, IconButton } from './ui/primitives';
import { CategoryPlate } from './ui/CategoryPlate';
import { useTheme } from '../theme/ThemeContext';
import { estadoColors, radius } from '../theme/tokens';

interface EventCardProps {
  tipo?: string;
  title: string;
  address: string;
  distance: string;
  time: string;
  categoria: string;
  description: string;
  confirmaciones: number;
  reportesFalsos?: number;
  estado: string;
  onPress: () => void;
  onConfirm: () => void;
  onFalseReport: () => void;
  reacciones?: {
    like?: number;
    urgente?: number;
    peligro?: number;
  };
  onReaccion?: (tipo: string) => void;
  esPremium?: boolean;
  comentariosCount?: number;
  onOpenComments?: () => void;
  onLocate?: () => void;
  creadoPorNombre?: string;
  yaConfirmado?: boolean;
  imagenUrl?: string | null;
  esPropio?: boolean;
  onDelete?: () => void;
  onOcultar?: () => void;
  onEdit?: () => void;
  vistas?: number;
}

// Fila de alerta en el listado: se escanea de un vistazo y deja una sola acción rápida (confirmar).
// Reportar falso y las reacciones viven en el detalle, donde hay espacio para explicarlas.
export default function EventCard({
  tipo,
  title,
  address,
  distance,
  time,
  description,
  confirmaciones,
  estado,
  onPress,
  onConfirm,
  comentariosCount = 0,
  onOpenComments,
  onLocate,
  creadoPorNombre,
  yaConfirmado,
  imagenUrl,
  esPropio,
  onDelete,
  onOcultar,
  onEdit,
}: EventCardProps) {
  const { c } = useTheme();
  // Quien llama pasa la descripción vacía cuando es la generada automáticamente.
  const descripcionPropia = !!description && !/^Reporte de /i.test(description);

  const abrirMenu = () => {
    const opciones: { text: string; style?: 'destructive' | 'cancel'; onPress?: () => void }[] = [];
    if (esPropio) {
      opciones.push({ text: 'Editar', onPress: onEdit });
      opciones.push({ text: 'Eliminar', style: 'destructive', onPress: onDelete });
    } else {
      opciones.push({ text: 'Ocultar de mi lista', onPress: onOcultar });
    }
    opciones.push({ text: 'Cancelar', style: 'cancel' });
    Alert.alert('Opciones del reporte', undefined, opciones as any);
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${time}, a ${distance}`}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: c.line, opacity: estado === 'falso' ? 0.6 : 1, backgroundColor: pressed ? c.raised : 'transparent' },
      ]}
    >
      <CategoryPlate tipo={tipo} size={40} />

      <View style={styles.body}>
        <View style={styles.header}>
          <Txt v="title3" numberOfLines={1} style={{ flex: 1 }}>{title}</Txt>
          <EstadoBadge estado={estado} />
        </View>

        <Txt v="small" color={c.muted} numberOfLines={1}>{address}</Txt>

        <View style={styles.meta}>
          <Txt v="caption" color={c.faint}>{time}</Txt>
          <Txt v="caption" color={c.faint}>a {distance}</Txt>
          {creadoPorNombre ? (
            <Txt v="caption" color={c.faint} numberOfLines={1} style={{ flexShrink: 1 }}>por {creadoPorNombre}</Txt>
          ) : null}
        </View>

        {descripcionPropia ? (
          <Txt v="small" numberOfLines={2} style={styles.descripcion}>{description}</Txt>
        ) : null}

        {imagenUrl ? <Image source={{ uri: imagenUrl }} style={styles.imagen} resizeMode="cover" /> : null}

        <View style={styles.acciones}>
          <Pressable
            onPress={onConfirm}
            accessibilityRole="button"
            accessibilityLabel={yaConfirmado ? 'Ya confirmaste esta alerta' : 'Confirmar que sigue ocurriendo'}
            style={({ pressed }) => [
              styles.confirmar,
              {
                backgroundColor: yaConfirmado ? estadoColors.confirmado + '22' : c.raised,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Check size={16} color={yaConfirmado ? estadoColors.confirmado : c.text} strokeWidth={2.8} />
            <Txt v="smallStrong" color={yaConfirmado ? estadoColors.confirmado : c.text}>
              {yaConfirmado ? 'Confirmado' : 'Confirmar'}
            </Txt>
            <Txt v="smallStrong" color={c.muted}>{confirmaciones}</Txt>
          </Pressable>

          <View style={{ flex: 1 }} />

          <Pressable
            onPress={() => onOpenComments && onOpenComments()}
            accessibilityRole="button"
            accessibilityLabel={`Comentarios: ${comentariosCount}`}
            hitSlop={6}
            style={({ pressed }) => [styles.contador, { opacity: pressed ? 0.6 : 1 }]}
          >
            <MessageCircle size={18} color={c.muted} />
            <Txt v="smallStrong" color={c.muted}>{comentariosCount}</Txt>
          </Pressable>
          {onLocate ? (
            <IconButton icon={LocateFixed} label="Ver en el mapa" onPress={onLocate} variant="plain" size={38} color={c.muted} />
          ) : null}
          <IconButton icon={MoreVertical} label="Más opciones" onPress={abrirMenu} variant="plain" size={38} color={c.muted} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1, gap: 3 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 1 },
  descripcion: { marginTop: 6 },
  imagen: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.control, marginTop: 10 },
  acciones: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  confirmar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.chip,
  },
  contador: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, height: 38 },
});
