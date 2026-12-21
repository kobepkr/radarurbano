import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  TextInput,
  Pressable,
  Alert,
  Animated,
  AccessibilityInfo,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { supabase } from '../lib/supabase';
import { mensajeDeError, telefonoRegistrado } from '../services/api';
import { Txt } from '../components/ui/Txt';
import { Button, Field, IconButton } from '../components/ui/primitives';
import { CategoryPlate } from '../components/ui/CategoryPlate';
import { useTheme } from '../theme/ThemeContext';
import { fonts, radius } from '../theme/tokens';

GoogleSignin.configure({
  webClientId: '212828336741-idt5het927aec208c313nbakdvcsaahk.apps.googleusercontent.com',
  offlineAccess: true,
  scopes: ['profile', 'email'],
});

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;
const MENSAJE_PASSWORD = 'La contraseña necesita al menos 8 caracteres, con una mayúscula, una minúscula, un número y un símbolo.';

// Errores de Supabase Auth → mensajes en español.
const mensajeAuth = (error, porDefecto) => {
  const m = (error?.message || '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'El correo o la contraseña no son correctos.';
  if (m.includes('email not confirmed')) return 'Tu cuenta aún no está activada. Ingresa el código que te enviamos por correo.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Ya hay una cuenta con ese correo. Inicia sesión o recupera tu contraseña.';
  if (m.includes('expired') || (m.includes('invalid') && (m.includes('otp') || m.includes('token')))) return 'El código no es correcto o ya venció. Pide uno nuevo.';
  if (m.includes('weak') || m.includes('password should')) return MENSAJE_PASSWORD;
  if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes')) return 'Hiciste muchos intentos seguidos. Espera unos minutos y vuelve a intentarlo.';
  if (m.includes('database error saving new user')) return 'No pudimos crear la cuenta. Revisa que el teléfono no esté registrado en otra cuenta.';
  return mensajeDeError(error, porDefecto);
};

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegistro, setIsRegistro] = useState(false);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [mostrarVerificacion, setMostrarVerificacion] = useState(false);
  const [codigoVerificacion, setCodigoVerificacion] = useState('');
  const [mostrarRecuperar, setMostrarRecuperar] = useState(false);
  const [codigoReset, setCodigoReset] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [pasoRecuperar, setPasoRecuperar] = useState(0);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const { c } = useTheme();
  const insets = useSafeAreaInsets();

  // Al iniciar sesión, App detecta la sesión de Supabase y muestra el mapa.
  const googleLogin = async () => {
    setLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      const respuesta = await GoogleSignin.signIn();
      // v16 devuelve { type, data }; versiones anteriores devolvían el usuario directo.
      if (respuesta?.type === 'cancelled') return;
      const idToken = respuesta?.data?.idToken ?? respuesta?.idToken;
      if (!idToken) {
        Alert.alert('Error', 'Google no devolvió un token. Inténtalo de nuevo.');
        return;
      }
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
      if (error) throw error;
    } catch (error) {
      if (error?.code === 'SIGN_IN_CANCELLED' || error?.code === 'CANCELED' || error?.code === '12501') return;
      console.error('Google login error:', error);
      Alert.alert('Error', mensajeAuth(error, 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  const correo = () => email.trim().toLowerCase();

  const handleSubmit = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Ingresa tu correo y tu contraseña.');
      return;
    }

    if (isRegistro && (!nombre || !telefono)) {
      Alert.alert('Error', 'Completa nombre, teléfono, correo y contraseña.');
      return;
    }

    if (isRegistro) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(correo())) {
        Alert.alert('Error', 'Ingresa un correo válido, por ejemplo nombre@correo.com.');
        return;
      }
      if (!PASSWORD_REGEX.test(password)) {
        Alert.alert('Error', MENSAJE_PASSWORD);
        return;
      }
      if (nombre.trim().length < 4) {
        Alert.alert('Error', 'El nombre debe tener al menos 4 caracteres.');
        return;
      }
      const telefonoRegex = /^\+?[0-9]{8,15}$/;
      if (!telefonoRegex.test(telefono.replace(/\s/g, ''))) {
        Alert.alert('Error', 'Ingresa un teléfono válido, de 8 a 15 dígitos.');
        return;
      }
      await realizarRegistro();
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: correo(), password });
      if (error) {
        if ((error.message || '').toLowerCase().includes('email not confirmed')) {
          setCodigoVerificacion('');
          setMostrarVerificacion(true);
          await supabase.auth.resend({ type: 'signup', email: correo() }).catch(() => {});
          return;
        }
        throw error;
      }
    } catch (error) {
      Alert.alert('Error', mensajeAuth(error, 'No se pudo iniciar sesión. Inténtalo de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  // Si el proyecto pide confirmar el correo, Supabase no entrega sesión y se pide el código de 6 dígitos.
  const realizarRegistro = async () => {
    setLoading(true);
    try {
      const telefonoLimpio = telefono.replace(/\s/g, '');
      if (await telefonoRegistrado(telefonoLimpio)) {
        Alert.alert('Error', 'Ese teléfono ya está registrado en otra cuenta.');
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: correo(),
        password,
        options: { data: { nombre: nombre.trim(), telefono: telefonoLimpio } },
      });
      if (error) throw error;
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        Alert.alert('Error', 'Ya hay una cuenta con ese correo. Inicia sesión o recupera tu contraseña.');
        return;
      }
      if (!data.session) {
        setCodigoVerificacion('');
        setMostrarVerificacion(true);
        Alert.alert('Código enviado', 'Te enviamos un código de 6 dígitos. Si no lo ves, revisa la carpeta de spam.');
      }
    } catch (error) {
      Alert.alert('Error', mensajeAuth(error, 'No se pudo crear la cuenta. Inténtalo de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  const verificarCodigo = async () => {
    if (codigoVerificacion.length !== 6) {
      Alert.alert('Error', 'Ingresa el código de 6 dígitos.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({ email: correo(), token: codigoVerificacion, type: 'email' });
      if (error) throw error;
    } catch (error) {
      Alert.alert('Error', mensajeAuth(error, 'El código no es correcto.'));
    } finally {
      setLoading(false);
    }
  };

  // Supabase no revela si el correo existe: siempre se avanza al paso del código.
  const solicitarRecuperacion = async () => {
    if (!email) {
      Alert.alert('Error', 'Ingresa tu correo.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(correo());
      if (error) throw error;
      setCodigoReset('');
      setPasoRecuperar(1);
      Alert.alert('Revisa tu correo', 'Si hay una cuenta con ese correo, te enviamos un código de 6 dígitos.');
    } catch (error) {
      Alert.alert('Error', mensajeAuth(error, 'No se pudo enviar el código. Inténtalo de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  // El código abre una sesión temporal con la que se guarda la contraseña nueva; luego se entra a la app.
  const confirmarRecuperacion = async () => {
    if (codigoReset.length !== 6) {
      Alert.alert('Error', 'Ingresa el código de 6 dígitos.');
      return;
    }
    if (!PASSWORD_REGEX.test(nuevaPassword)) {
      Alert.alert('Error', MENSAJE_PASSWORD);
      return;
    }
    setLoading(true);
    try {
      const { error: errorCodigo } = await supabase.auth.verifyOtp({ email: correo(), token: codigoReset, type: 'recovery' });
      if (errorCodigo) throw errorCodigo;
      const { error } = await supabase.auth.updateUser({ password: nuevaPassword });
      if (error) throw error;
      Alert.alert('Contraseña actualizada', 'Ya puedes usar tu contraseña nueva.');
    } catch (error) {
      Alert.alert('Error', mensajeAuth(error, 'No se pudo cambiar la contraseña. Inténtalo de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  const ojo = (
    <IconButton
      icon={mostrarPassword ? EyeOff : Eye}
      onPress={() => setMostrarPassword(!mostrarPassword)}
      label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      variant="plain"
      color={c.muted}
    />
  );

  const volverAlInicio = () => {
    setMostrarRecuperar(false);
    setPasoRecuperar(0);
  };

  if (mostrarVerificacion) {
    return (
      <PantallaSimple c={c} insets={insets} onBack={() => setMostrarVerificacion(false)}>
        <Txt v="title1">Revisa tu correo</Txt>
        <Txt v="body" color={c.muted} style={styles.lead}>
          {email
            ? `Te enviamos un código de 6 dígitos a ${email}. Ingrésalo para activar tu cuenta.`
            : 'Te enviamos un código de 6 dígitos. Ingrésalo para activar tu cuenta.'}
        </Txt>
        <CodigoInput value={codigoVerificacion} onChange={setCodigoVerificacion} c={c} />
        <Button label="Verificar cuenta" onPress={verificarCodigo} loading={loading} full />
      </PantallaSimple>
    );
  }

  if (mostrarRecuperar) {
    return (
      <PantallaSimple c={c} insets={insets} onBack={volverAlInicio}>
        <Txt v="title1">Recupera tu cuenta</Txt>
        {pasoRecuperar === 0 ? (
          <>
            <Txt v="body" color={c.muted} style={styles.lead}>
              Te enviaremos un código a tu correo para que elijas una contraseña nueva.
            </Txt>
            <Field
              label="Correo"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              placeholder="nombre@correo.com"
            />
            <Button label="Enviar código" onPress={solicitarRecuperacion} loading={loading} full />
          </>
        ) : (
          <>
            <Txt v="body" color={c.muted} style={styles.lead}>
              Ingresa el código que te enviamos y elige tu contraseña nueva.
            </Txt>
            <CodigoInput value={codigoReset} onChange={setCodigoReset} c={c} />
            <Field
              label="Contraseña nueva"
              value={nuevaPassword}
              onChangeText={setNuevaPassword}
              secureTextEntry={!mostrarPassword}
              autoCapitalize="none"
              right={ojo}
            />
            <Txt v="small" color={c.faint} style={styles.hint}>
              Al menos 8 caracteres, con una mayúscula, una minúscula, un número y un símbolo.
            </Txt>
            <Button label="Cambiar contraseña" onPress={confirmarRecuperacion} loading={loading} full />
          </>
        )}
      </PantallaSimple>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior="padding">
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <RadarHero c={c} />

        <View style={styles.body}>
          <Txt v="display">Radar Urbano</Txt>
          <Txt v="body" color={c.muted} style={styles.tagline}>
            Lo que pasa cerca de ti, reportado y confirmado por tus vecinos.
          </Txt>

          {isRegistro && (
            <>
              <Field
                label="Nombre"
                value={nombre}
                onChangeText={setNombre}
                autoComplete="name"
                placeholder="Así te verán otros vecinos"
              />
              <Field
                label="Teléfono"
                value={telefono}
                onChangeText={setTelefono}
                keyboardType="phone-pad"
                autoComplete="tel"
                placeholder="+56 9 1234 5678"
              />
            </>
          )}

          <Field
            label="Correo"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholder="nombre@correo.com"
          />
          <Field
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!mostrarPassword}
            autoCapitalize="none"
            autoComplete={isRegistro ? 'new-password' : 'current-password'}
            right={ojo}
          />

          {isRegistro ? (
            <Txt v="small" color={c.faint} style={styles.hint}>
              Al menos 8 caracteres, con una mayúscula, una minúscula, un número y un símbolo.
            </Txt>
          ) : (
            <Pressable
              onPress={() => setMostrarRecuperar(true)}
              accessibilityRole="button"
              hitSlop={8}
              style={styles.olvide}
            >
              <Txt v="smallStrong" color={c.muted}>¿Olvidaste tu contraseña?</Txt>
            </Pressable>
          )}

          <Button
            label={isRegistro ? 'Crear cuenta' : 'Iniciar sesión'}
            onPress={handleSubmit}
            loading={loading}
            full
          />

          {!isRegistro && (
            <>
              <View style={styles.separador}>
                <View style={[styles.linea, { backgroundColor: c.line }]} />
                <Txt v="small" color={c.faint}>o</Txt>
                <View style={[styles.linea, { backgroundColor: c.line }]} />
              </View>
              <Pressable
                onPress={() => googleLogin()}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Continuar con Google"
                style={({ pressed }) => [
                  styles.google,
                  { borderColor: c.line, opacity: loading ? 0.5 : pressed ? 0.8 : 1 },
                ]}
              >
                <GoogleG />
                <Txt v="bodyStrong">Continuar con Google</Txt>
              </Pressable>
            </>
          )}
        </View>

        <Pressable
          onPress={() => setIsRegistro(!isRegistro)}
          accessibilityRole="button"
          style={styles.cambiarModo}
        >
          <Txt v="small" color={c.muted}>
            {isRegistro ? '¿Ya tienes cuenta? ' : '¿No tienes cuenta? '}
            <Txt v="smallStrong">{isRegistro ? 'Inicia sesión' : 'Crea una'}</Txt>
          </Txt>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Pantallas de un paso (verificación, recuperación): volver + contenido.
function PantallaSimple({ children, onBack, c, insets }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior="padding">
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <IconButton icon={ArrowLeft} onPress={onBack} label="Volver" variant="plain" style={{ marginLeft: -10, marginBottom: 20 }} />
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Código de 6 dígitos: seis casillas que reflejan un campo real superpuesto (pegar y autocompletar funcionan).
function CodigoInput({ value, onChange, c }) {
  const digitos = (value || '').split('');
  const activo = Math.min(digitos.length, 5);
  return (
    <View style={styles.codigoFila}>
      {Array.from({ length: 6 }).map((_, i) => (
        <View
          key={i}
          style={[styles.codigoCasilla, { backgroundColor: c.raised, borderColor: i === activo ? c.text : 'transparent' }]}
        >
          <Txt v="title1">{digitos[i] || ''}</Txt>
        </View>
      ))}
      <TextInput
        value={value}
        onChangeText={t => onChange(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        maxLength={6}
        autoFocus
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        caretHidden
        accessibilityLabel="Código de 6 dígitos"
        style={styles.codigoReal}
      />
    </View>
  );
}

// Ilustración de entrada: anillos de radar con señales de categoría alrededor de tu ubicación.
function RadarHero({ c }) {
  const { width } = useWindowDimensions();
  const alto = 230;
  const cx = width * 0.68;
  const cy = 126;
  const aparecer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelado = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reducir => {
        if (cancelado) return;
        if (reducir) {
          aparecer.setValue(1);
        } else {
          Animated.timing(aparecer, { toValue: 1, duration: 900, useNativeDriver: true }).start();
        }
      });
    return () => {
      cancelado = true;
    };
  }, [aparecer]);

  const punto = (r, grados) => {
    const a = (grados * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };
  const senales = [
    { tipo: 'choque', ...punto(116, 200), size: 34 },
    { tipo: 'patrulla', ...punto(74, -60), size: 30 },
    { tipo: 'incendio', ...punto(160, 150), size: 32 },
    { tipo: 'corteLuz', ...punto(116, 40), size: 28 },
  ];

  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        height: alto,
        opacity: aparecer,
        transform: [{ scale: aparecer.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
      }}
    >
      <Svg width={width} height={alto} style={StyleSheet.absoluteFill}>
        {[34, 74, 116, 160, 206].map(r => (
          <Circle key={r} cx={cx} cy={cy} r={r} stroke={c.line} strokeWidth={1.2} fill="none" />
        ))}
        <Circle cx={cx} cy={cy} r={13} fill={c.text} opacity={0.14} />
        <Circle cx={cx} cy={cy} r={6} fill={c.text} />
      </Svg>
      {senales.map(s => (
        <View key={s.tipo} style={{ position: 'absolute', left: s.x - s.size / 2, top: s.y - s.size / 2 }}>
          <CategoryPlate tipo={s.tipo} size={s.size} outline={c.bg} />
        </View>
      ))}
    </Animated.View>
  );
}

function GoogleG() {
  return (
    <Svg width={18} height={18} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24 },
  tagline: { marginTop: 6, marginBottom: 28, maxWidth: 320 },
  lead: { marginTop: 8, marginBottom: 24 },
  hint: { marginTop: -8, marginBottom: 20 },
  olvide: { alignSelf: 'flex-start', marginTop: -6, marginBottom: 20, paddingVertical: 4 },
  separador: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 18 },
  linea: { flex: 1, height: StyleSheet.hairlineWidth },
  google: {
    minHeight: 50,
    borderRadius: radius.control,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  cambiarModo: { alignSelf: 'center', marginTop: 28, padding: 8 },
  codigoFila: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  codigoCasilla: {
    flex: 1,
    aspectRatio: 0.82,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codigoReal: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.02,
    color: 'transparent',
    fontFamily: fonts.regular,
  },
});
