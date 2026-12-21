import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Switch } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Updates from 'expo-updates';
import * as api from '../services/api';
import { cerrarSesion } from '../services/sesion';
import { Bell, Camera, Eye, FileText, MapPin, PawPrint, Radar, Shield, Star, Trash2, LucideIcon } from 'lucide-react-native';
import { Txt } from '../components/ui/Txt';
import { Button, Chip, Group, Row, TopBar } from '../components/ui/primitives';
import { Sheet } from '../components/ui/Sheet';
import { useTheme } from '../theme/ThemeContext';
import { premiumColor } from '../theme/tokens';


// Muestra qué código está corriendo: el que vino en el APK o una actualización OTA (id corto + fecha de publicación).
const dosDigitos = (n: number) => String(n).padStart(2, '0');
function textoVersion(): string {
  const base = `Radar Urbano ${Updates.runtimeVersion ?? '1.5.0'}`;
  if (!Updates.updateId || Updates.isEmbeddedLaunch) {
    return `${base}\nVersión instalada desde el APK`;
  }
  const f = Updates.createdAt;
  const fecha = f
    ? `, publicada el ${dosDigitos(f.getDate())}/${dosDigitos(f.getMonth() + 1)} a las ${dosDigitos(f.getHours())}:${dosDigitos(f.getMinutes())}`
    : '';
  return `${base}\nActualización ${Updates.updateId.slice(0, 8)}${fecha}`;
}

const terminosCondiciones = `TÉRMINOS Y CONDICIONES DE USO

Última actualización: Julio 2026

1. ACEPTACIÓN DE LOS TÉRMINOS
Al descargar y usar la aplicación Radar Urbano, aceptás estos términos y condiciones. Si no estás de acuerdo, no uses la aplicación.

2. DESCRIPCIÓN DEL SERVICIO
Radar Urbano es una plataforma comunitaria para reportar y visualizar incidentes urbanos como accidentes de tránsito, emergencias, problemas de seguridad y servicios comunitarios. Los usuarios pueden crear alertas, confirmarlas, comentar y reaccionar.

3. USO RESPONSABLE
• No publiques información falsa o engañosa.
• No uses la app para acosar, amenazar o difamar a otros.
• No publiques contenido ilegal, violento o inapropiado.
• Respetá la privacidad de terceros.

4. CUENTA DE USUARIO
Sos responsable de mantener la confidencialidad de tu cuenta y contraseña. Cualquier actividad bajo tu cuenta es tu responsabilidad.

5. CONTENIDO GENERADO POR USUARIOS
Los reportes y comentarios son responsabilidad de quien los publica. Radar Urbano no verifica la exactitud de la información. Las alertas falsas pueden resultar en la suspensión de tu cuenta.

Al publicar cualquier contenido en Radar Urbano (alertas, reportes, comentarios, reacciones, ubicaciones y datos asociados), cedés a Radar Urbano todos los derechos sobre dicha información. Radar Urbano podrá usar, reproducir, analizar, almacenar y distribuir estos datos de forma libre y sin restricción, incluyendo pero no limitado a: recopilación de datos estadísticos, elaboración de gráficos, mapas de calor, informes, estudios de mercado, comercialización de datos anonimizados y cualquier otro uso que la plataforma considere pertinente. Esta cesión es gratuita, irrevocable y de carácter mundial.

6. LIMITACIÓN DE RESPONSABILIDAD
Radar Urbano se proporciona "tal cual". No garantizamos la disponibilidad continua del servicio ni la exactitud de los reportes. No somos responsables por daños derivados del uso de la app.

7. MODIFICACIONES
Nos reservamos el derecho de modificar estos términos en cualquier momento. Los cambios entrarán en vigor al publicarse.

8. CONTACTO
Para consultas: victorlabbe26@gmail.com`;

const politicaPrivacidad = `POLÍTICA DE PRIVACIDAD

Última actualización: Julio 2026

1. INFORMACIÓN QUE RECOPILAMOS
• Datos de registro: nombre, email, teléfono.
• Datos de ubicación: para mostrar alertas cercanas y enviar notificaciones relevantes.
• Contenido que publicás: reportes, comentarios, reacciones.
• Token de dispositivo: para enviar notificaciones push.

2. USO DE LA INFORMACIÓN
• Mostrar y crear alertas en el mapa.
• Enviar notificaciones push sobre alertas cercanas (solo si las tenés activadas).
• Mejorar la calidad del servicio.
• Prevenir fraudes y usos indebidos.

3. COMPARTIR INFORMACIÓN
Podemos compartir tu información en los siguientes casos:
• Con otros usuarios: tu nombre aparece en los reportes y comentarios que publicás.
• Con terceros: para fines comerciales, estadísticos, publicitarios o de análisis de datos.
• Por obligación legal: si una autoridad lo requiere con orden judicial.
• Para mejorar nuestros servicios: con proveedores y socios tecnológicos.

4. TUS DERECHOS
• Acceder a tus datos personales.
• Solicitar la eliminación de tu cuenta y datos.
• Desactivar notificaciones push desde Configuración.
• Modificar tus preferencias de ubicación.

5. ELIMINACIÓN DE DATOS
Podés eliminar tu cuenta desde Configuración. Esto borrará tu perfil, pero los reportes y comentarios que hayas creado permanecerán de forma anónima.

6. CONTACTO
Para ejercer tus derechos o consultas: victorlabbe26@gmail.com`;

const beneficiosPremium: { icon: LucideIcon; titulo: string; detalle: string }[] = [
  { icon: Radar, titulo: 'Radio de hasta 500 km', detalle: 'El plan gratuito llega a 100 km. Con Premium sigues alertas en todo Chile.' },
  { icon: PawPrint, titulo: 'Categorías extra', detalle: 'Mascotas perdidas, medio ambiente y servicios como internet o transporte.' },
  { icon: Camera, titulo: 'Fotos y descripción', detalle: 'Agrega una foto y tu propia descripción a cada alerta que publiques.' },
  { icon: Eye, titulo: 'Sin límite de vistas', detalle: 'Abre alertas y comentarios todas las veces que quieras.' },
  { icon: Star, titulo: 'Insignia Premium', detalle: 'Aparece en tu perfil y en tus publicaciones.' },
];

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [notificaciones, setNotificaciones] = useState(true);
  const [radioBusqueda, setRadioBusqueda] = useState(50);
  const [radioModalOpen, setRadioModalOpen] = useState(false);
  const [esPremium, setEsPremium] = useState(false);
  const [legalModal, setLegalModal] = useState<'terminos' | 'privacidad' | 'premium' | null>(null);
  const [regionDefault, setRegionDefault] = useState('Mi ubicación');

  useEffect(() => {
    AsyncStorage.getItem('notificaciones').then(v => {
      if (v !== null) setNotificaciones(v === 'true');
    });
    AsyncStorage.getItem('radioBusqueda').then(v => {
      if (v) setRadioBusqueda(Number(v));
    });
    AsyncStorage.getItem('regionDefault').then(v => {
      if (v) setRegionDefault(v);
    });
    AsyncStorage.getItem('usuario').then(v => {
      if (v) setEsPremium(JSON.parse(v).premium || false);
    });
  }, []);

  const toggleNotificaciones = async (value: boolean) => {
    setNotificaciones(value);
    await AsyncStorage.setItem('notificaciones', String(value));
    try {
      await api.configurarNotificaciones(value);
    } catch (e) {
      setNotificaciones(!value);
      await AsyncStorage.setItem('notificaciones', String(!value));
    }
  };

  const elegirRadio = (r: number) => {
    setRadioBusqueda(r);
    AsyncStorage.setItem('radioBusqueda', String(r));
  };

  const elegirRegion = () => {
    Alert.alert('Región predeterminada', 'Elige la región desde el selector del mapa principal.', [
      { text: 'Entendido' },
    ]);
  };

  const eliminarCuenta = () => {
    Alert.alert(
      'Eliminar cuenta',
      'Se borran tu cuenta, tu perfil y tus fotos. Tus alertas y comentarios quedan publicados como Anónimo. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.eliminarCuenta();
              // Al cerrar la sesión, App vuelve a mostrar el inicio de sesión.
              await cerrarSesion();
              await AsyncStorage.clear();
            } catch (e) {
              Alert.alert('No se pudo eliminar la cuenta', api.mensajeDeError(e, 'Inténtalo de nuevo en unos minutos.'));
            }
          },
        },
      ],
    );
  };

  const opcionesRadio = esPremium ? [10, 50, 100, 200, 300, 400, 500] : [10, 25, 50, 75, 100];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title="Configuración" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}>
        <Txt v="smallStrong" color={c.muted} style={styles.groupLabel}>Alertas</Txt>
        <Group>
          <Row
            icon={Bell}
            label="Notificaciones"
            onPress={() => toggleNotificaciones(!notificaciones)}
            right={
              <Switch
                value={notificaciones}
                onValueChange={toggleNotificaciones}
                trackColor={{ false: c.line, true: c.text }}
                thumbColor={notificaciones ? c.bg : '#FFFFFF'}
                accessibilityLabel="Notificaciones"
              />
            }
          />
          <Row icon={Radar} label="Radio de búsqueda" value={`${radioBusqueda} km`} onPress={() => setRadioModalOpen(true)} />
          <Row icon={MapPin} label="Región predeterminada" value={regionDefault} onPress={elegirRegion} last />
        </Group>

        <Txt v="smallStrong" color={c.muted} style={styles.groupLabel}>Plan</Txt>
        <Group>
          <Row
            icon={Star}
            iconColor={premiumColor}
            label={esPremium ? 'Tu plan Premium' : 'Beneficios de Premium'}
            value={esPremium ? 'Activo' : undefined}
            onPress={() => setLegalModal('premium')}
            last
          />
        </Group>

        <Txt v="smallStrong" color={c.muted} style={styles.groupLabel}>Legal</Txt>
        <Group>
          <Row icon={FileText} label="Términos y condiciones" onPress={() => setLegalModal('terminos')} />
          <Row icon={Shield} label="Política de privacidad" onPress={() => setLegalModal('privacidad')} last />
        </Group>

        <Txt v="smallStrong" color={c.muted} style={styles.groupLabel}>Cuenta</Txt>
        <Group>
          <Row icon={Trash2} label="Eliminar cuenta" onPress={eliminarCuenta} danger last />
        </Group>

        <Txt v="caption" color={c.faint} center style={styles.version}>{textoVersion()}</Txt>
      </ScrollView>

      {/* Radio de búsqueda */}
      <Sheet
        visible={radioModalOpen}
        onClose={() => setRadioModalOpen(false)}
        title="Radio de búsqueda"
        subtitle={esPremium ? 'Con Premium puedes ver alertas hasta 500 km.' : 'Hasta 100 km. Con Premium, hasta 500 km.'}
        footer={<Button label="Listo" onPress={() => setRadioModalOpen(false)} full />}
      >
        <Txt v="display" style={{ marginVertical: 8 }}>{radioBusqueda} km</Txt>
        <View style={styles.opciones}>
          {opcionesRadio.map(r => (
            <Chip key={r} label={`${r} km`} selected={radioBusqueda === r} onPress={() => elegirRadio(r)} />
          ))}
        </View>
      </Sheet>

      {/* Legal y Premium */}
      <Sheet
        visible={legalModal !== null}
        onClose={() => setLegalModal(null)}
        title={legalModal === 'terminos' ? 'Términos y condiciones' : legalModal === 'privacidad' ? 'Política de privacidad' : 'Radar Urbano Premium'}
        subtitle={legalModal === 'premium' ? '$2.990 al mes' : undefined}
        footer={
          legalModal === 'premium' && !esPremium ? (
            <Button
              label="Hazte Premium"
              icon={Star}
              onPress={() => {
                setLegalModal(null);
                navigation.navigate('Profile');
              }}
              full
            />
          ) : (
            <Button label="Cerrar" variant="secondary" onPress={() => setLegalModal(null)} full />
          )
        }
      >
        {legalModal === 'premium' ? (
          <View style={{ gap: 18, paddingBottom: 8 }}>
            {beneficiosPremium.map(b => (
              <View key={b.titulo} style={styles.beneficio}>
                <View style={[styles.beneficioIcono, { backgroundColor: c.raised }]}>
                  <b.icon size={20} color={c.text} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt v="bodyStrong">{b.titulo}</Txt>
                  <Txt v="small" color={c.muted}>{b.detalle}</Txt>
                </View>
              </View>
            ))}
            <Txt v="small" color={c.faint}>¿Preguntas? Escribe a victorlabbe26@gmail.com</Txt>
          </View>
        ) : (
          <Txt v="small" color={c.muted} style={{ lineHeight: 22 }}>
            {legalModal === 'terminos' ? terminosCondiciones : politicaPrivacidad}
          </Txt>
        )}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 8 },
  groupLabel: { marginTop: 24, marginBottom: 8, marginLeft: 4 },
  version: { marginTop: 32 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 8 },
  beneficio: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  beneficioIcono: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
