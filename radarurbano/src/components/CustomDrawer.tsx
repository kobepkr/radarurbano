import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Updates from 'expo-updates';
import { ChevronRight, Info, LogOut, Map, Moon, Settings, Star, User, LucideIcon } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Txt } from './ui/Txt';
import { Avatar } from './ui/primitives';
import { useTheme } from '../theme/ThemeContext';
import { estadoColors, premiumColor, radius } from '../theme/tokens';

function Item({
  icon: Icon, label, active, onPress, right, color,
}: { icon: LucideIcon; label: string; active?: boolean; onPress?: () => void; right?: React.ReactNode; color?: string }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [
        styles.item,
        { backgroundColor: active ? c.raised : 'transparent', opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Icon size={21} color={color ?? (active ? c.text : c.muted)} strokeWidth={2.2} />
      <Txt v={active ? 'bodyStrong' : 'body'} color={color ?? c.text} style={{ flex: 1 }}>{label}</Txt>
      {right}
    </Pressable>
  );
}

export default function CustomDrawer(props: any) {
  const { c, dark, setDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [userData, setUserData] = useState({ nombre: 'Usuario', email: '', premium: false });
  const rutaActiva = props.state?.routes?.[props.state.index]?.name;

  useEffect(() => {
    AsyncStorage.getItem('usuario')
      .then(usuarioStr => {
        if (!usuarioStr) return;
        const usuario = JSON.parse(usuarioStr);
        setUserData({ nombre: usuario.nombre || 'Usuario', email: usuario.email || '', premium: !!usuario.premium });
      })
      .catch(error => console.error('Error cargando datos del usuario:', error));
  }, []);

  const ir = (ruta: string) => {
    props.navigation.closeDrawer();
    props.navigation.navigate(ruta);
  };

  // Al borrar el token, App detecta la sesión cerrada y muestra el inicio de sesión.
  const cerrarSesion = () => {
    Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta en este teléfono?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar sesión',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.removeItem('token');
          await AsyncStorage.removeItem('usuario');
        },
      },
    ]);
  };

  const version = `Radar Urbano ${Updates.runtimeVersion ?? '1.5.0'}`;

  return (
    <View style={[styles.container, { backgroundColor: c.surface, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
      <Pressable
        onPress={() => ir('Profile')}
        accessibilityRole="button"
        accessibilityLabel="Ver mi perfil"
        style={({ pressed }) => [styles.profile, { opacity: pressed ? 0.7 : 1 }]}
      >
        <Avatar nombre={userData.nombre} size={52} />
        <View style={{ flex: 1 }}>
          <Txt v="title3" numberOfLines={1}>{userData.nombre}</Txt>
          {userData.premium ? (
            <View style={styles.premiumRow}>
              <Star size={13} color={premiumColor} fill={premiumColor} />
              <Txt v="caption" color={premiumColor}>Premium</Txt>
            </View>
          ) : (
            <Txt v="small" color={c.muted} numberOfLines={1}>{userData.email || 'Cuenta gratuita'}</Txt>
          )}
        </View>
        <ChevronRight size={18} color={c.faint} />
      </Pressable>

      <View style={[styles.divider, { backgroundColor: c.line }]} />

      <View style={styles.items}>
        <Item icon={Map} label="Mapa" active={rutaActiva === 'MapScreen'} onPress={() => ir('MapScreen')} />
        <Item icon={User} label="Mi perfil" active={rutaActiva === 'Profile'} onPress={() => ir('Profile')} />
        <Item icon={Settings} label="Configuración" active={rutaActiva === 'Settings'} onPress={() => ir('Settings')} />
        <Item
          icon={Moon}
          label="Modo oscuro"
          onPress={() => setDark(!dark)}
          right={
            <Switch
              value={dark}
              onValueChange={setDark}
              trackColor={{ false: c.line, true: c.text }}
              thumbColor={dark ? c.bg : '#FFFFFF'}
              accessibilityLabel="Modo oscuro"
            />
          }
        />
        <Item
          icon={Info}
          label="Acerca de"
          onPress={() =>
            Alert.alert('Radar Urbano', `Alertas de tu barrio reportadas y confirmadas por vecinos.\n\nVersión ${Updates.runtimeVersion ?? '1.5.0'}`)
          }
        />
      </View>

      <View style={{ flex: 1 }} />

      <Item icon={LogOut} label="Cerrar sesión" onPress={cerrarSesion} color={estadoColors.falso} />
      <Txt v="caption" color={c.faint} style={styles.version}>{version}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 12 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 8 },
  premiumRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 14, marginHorizontal: 8 },
  items: { gap: 2 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 50,
    paddingHorizontal: 12,
    borderRadius: radius.control,
  },
  version: { paddingHorizontal: 12, marginTop: 8 },
});
