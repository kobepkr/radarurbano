// Sesión de Radar Urbano: perfil en caché (las pantallas leen 'usuario' de AsyncStorage) y push token.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { supabase } from '../lib/supabase';
import { guardarPushToken, miPerfil } from './api';

// Claves que dejó la versión con el backend anterior (token propio); ya no sirven.
const CLAVES_SESION = ['usuario', 'token'];

// Trae el perfil y lo deja en caché. Si no hay red, conserva el que ya estaba.
export async function cargarUsuario(): Promise<void> {
  try {
    const perfil = await miPerfil();
    if (perfil) await AsyncStorage.setItem('usuario', JSON.stringify(perfil));
  } catch (e) {
    console.warn('No se pudo actualizar el perfil:', (e as Error)?.message);
  }
}

// Pide permiso de notificaciones (Android 13+ no las muestra sin él) y guarda el token del teléfono.
export async function registrarPushToken(): Promise<void> {
  try {
    let permiso = await Notifications.getPermissionsAsync();
    if (permiso.status !== 'granted' && permiso.canAskAgain) {
      permiso = await Notifications.requestPermissionsAsync();
    }
    if (permiso.status !== 'granted') return;
    const token = await Notifications.getExpoPushTokenAsync();
    await guardarPushToken(token.data);
  } catch (e) {
    console.warn('No se pudo registrar el push token:', (e as Error)?.message);
  }
}

export async function borrarDatosDeSesion(): Promise<void> {
  await AsyncStorage.multiRemove(CLAVES_SESION);
}

// Cierra la sesión. App detecta el cambio y muestra el inicio de sesión.
export async function cerrarSesion(): Promise<void> {
  try {
    await guardarPushToken(null);
  } catch {
    // sin red: igual se cierra la sesión en el teléfono
  }
  await supabase.auth.signOut().catch(() => supabase.auth.signOut({ scope: 'local' }));
  await borrarDatosDeSesion();
}
