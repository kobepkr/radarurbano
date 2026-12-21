import React, { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Overpass_400Regular } from '@expo-google-fonts/overpass/400Regular';
import { Overpass_600SemiBold } from '@expo-google-fonts/overpass/600SemiBold';
import { Overpass_700Bold } from '@expo-google-fonts/overpass/700Bold';
import { Overpass_800ExtraBold } from '@expo-google-fonts/overpass/800ExtraBold';
import LoginScreen from './src/screens/LoginScreen';
import MapScreen from './src/screens/MapScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import CustomDrawer from './src/components/CustomDrawer';
import { navigationRef } from './src/navigation/RootNavigation';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { supabase } from './src/lib/supabase';
import { borrarDatosDeSesion, cargarUsuario, registrarPushToken } from './src/services/sesion';

const Drawer = createDrawerNavigator();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Overpass_400Regular,
    Overpass_600SemiBold,
    Overpass_700Bold,
    Overpass_800ExtraBold,
  });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>{fontsLoaded || fontError ? <Root /> : null}</ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Root() {
  const { dark, c, ready } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [sesion, setSesion] = useState<Session | null>(null);

  useEffect(() => {
    let activo = true;

    // Antes de mostrar el mapa se deja el perfil en caché, porque las pantallas lo leen al abrir.
    const entrar = async (s: Session) => {
      await cargarUsuario();
      if (!activo) return;
      setSesion(s);
      setIsLoading(false);
      registrarPushToken();
    };

    // INITIAL_SESSION llega al suscribirse; SIGNED_IN al iniciar sesión; null al cerrarla.
    // Las llamadas a Supabase se difieren: hacerlas dentro del callback puede trabar el cliente.
    const { data: auth } = supabase.auth.onAuthStateChange((evento, s) => {
      if (!s) {
        setSesion(null);
        setIsLoading(false);
        borrarDatosDeSesion();
        return;
      }
      if (evento === 'INITIAL_SESSION' || evento === 'SIGNED_IN') {
        setTimeout(() => entrar(s), 0);
      } else {
        setSesion(s);
      }
    });

    const sub = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const data = response.notification.request.content.data;
      if (data?.lat && data?.lng) {
        await AsyncStorage.setItem('targetLat', String(data.lat));
        await AsyncStorage.setItem('targetLng', String(data.lng));
      }
    });

    return () => {
      activo = false;
      auth.subscription.unsubscribe();
      sub.remove();
    };
  }, []);

  // Tema de React Navigation alineado con la paleta, para que no haya destellos blancos entre pantallas.
  const navTheme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, background: c.bg, card: c.surface, text: c.text, border: c.line, primary: c.text },
    };
  }, [dark, c]);

  if (isLoading || !ready) return null;

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {sesion ? (
        <Drawer.Navigator
          drawerContent={(props) => <CustomDrawer {...props} />}
          screenOptions={{
            headerShown: false,
            drawerType: 'front',
            overlayColor: c.scrim,
            drawerStyle: { backgroundColor: c.surface, width: 300 },
            sceneStyle: { backgroundColor: c.bg },
          }}
        >
          <Drawer.Screen name="MapScreen" component={MapScreen} />
          <Drawer.Screen name="Profile" component={ProfileScreen} />
          <Drawer.Screen name="Settings" component={SettingsScreen} />
        </Drawer.Navigator>
      ) : (
        <LoginScreen />
      )}
    </NavigationContainer>
  );
}
