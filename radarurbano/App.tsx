import React, { useEffect, useMemo, useState } from 'react';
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
  const [userToken, setUserToken] = useState<string | null>(null);

  useEffect(() => {
    const checkToken = async () => {
      const token = await AsyncStorage.getItem('token');
      setUserToken(token);
      setIsLoading(false);
    };

    checkToken();

    const interval = setInterval(checkToken, 500);

    const sub = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const data = response.notification.request.content.data;
      if (data?.lat && data?.lng) {
        await AsyncStorage.setItem('targetLat', String(data.lat));
        await AsyncStorage.setItem('targetLng', String(data.lng));
      }
    });

    return () => {
      clearInterval(interval);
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
      {userToken ? (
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
