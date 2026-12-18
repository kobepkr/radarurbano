import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ScrollView, ActivityIndicator, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Flame, LogOut, Pencil, Star } from 'lucide-react-native';
import { Txt } from '../components/ui/Txt';
import { Avatar, Button, EstadoBadge, Field, Group, IconButton, TopBar } from '../components/ui/primitives';
import { CategoryPlate } from '../components/ui/CategoryPlate';
import { Sheet } from '../components/ui/Sheet';
import { useTheme } from '../theme/ThemeContext';
import { getTipo } from '../theme/tipos';
import { estadoColors, premiumColor, radius } from '../theme/tokens';

const API_URL = 'https://radarurbano-1.onrender.com/api';

const NIVELES = [
  { min: 0, nombre: 'Nuevo' },
  { min: 3, nombre: 'Principiante' },
  { min: 10, nombre: 'Intermedio' },
  { min: 25, nombre: 'Avanzado' },
  { min: 50, nombre: 'Maestro' },
];

function nivelDe(total: number) {
  let i = 0;
  NIVELES.forEach((n, idx) => {
    if (total >= n.min) i = idx;
  });
  const actual = NIVELES[i];
  const siguiente = NIVELES[i + 1];
  const progreso = siguiente ? (total - actual.min) / (siguiente.min - actual.min) : 1;
  return { actual, siguiente, progreso: Math.max(0, Math.min(1, progreso)) };
}

export default function ProfileScreen({ navigation }: any) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [misReportes, setMisReportes] = useState<any[]>([]);
  const [limite, setLimite] = useState<any>(null);
  const [stats, setStats] = useState({
    total: 0,
    confirmados: 0,
    falsos: 0,
    pendientes: 0
  });
  const [racha, setRacha] = useState(0);
  const [confirmacionesDadas, setConfirmacionesDadas] = useState(0);
  const [premiumHasta, setPremiumHasta] = useState<string | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editReporteId, setEditReporteId] = useState<string | null>(null);
  const [editDescripcion, setEditDescripcion] = useState('');
  const [pagando, setPagando] = useState(false);

  useEffect(() => {
    cargarDatosUsuario();
  }, []);

  const cargarDatosUsuario = async () => {
    try {
      const usuarioStr = await AsyncStorage.getItem('usuario');
      const token = await AsyncStorage.getItem('token');

      if (!usuarioStr || !token) {
        navigation.replace('Login');
        return;
      }

      const usuario = JSON.parse(usuarioStr);
      setUser(usuario);

      // Cargar reportes
      const response = await axios.get(`${API_URL}/reportes/filtros?creadoPor=${usuario.id}&limit=1000`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const reportes = response.data.reportes || [];
      setMisReportes(reportes);

      // Calcular estadísticas básicas
      const statsCalc = {
        total: reportes.length,
        confirmados: reportes.filter((r: any) => r.estado === 'confirmado').length,
        falsos: reportes.filter((r: any) => r.estado === 'falso').length,
        pendientes: reportes.filter((r: any) => r.estado === 'no_confirmado').length
      };
      setStats(statsCalc);

      const hoy = new Date().toISOString().split('T')[0];
      const ultimaFecha = await AsyncStorage.getItem('ultimaFechaReporte');
      const rachaStorage = await AsyncStorage.getItem('rachaDias');
      let rachaActual = rachaStorage ? Number(rachaStorage) : 0;

      if (ultimaFecha) {
        const ayer = new Date();
        ayer.setDate(ayer.getDate() - 1);
        const ayerStr = ayer.toISOString().split('T')[0];
        if (ultimaFecha === ayerStr) rachaActual += 1;
        else if (ultimaFecha !== hoy) rachaActual = stats.total > 0 ? 1 : 0;
      } else if (stats.total > 0) {
        rachaActual = 1;
      }
      setRacha(rachaActual);
      await AsyncStorage.setItem('rachaDias', String(rachaActual));

      const confDadas = await AsyncStorage.getItem('confirmacionesDadas');
      setConfirmacionesDadas(confDadas ? Number(confDadas) : 0);

      // Límite de reportes y vigencia de Premium
      const limiteRes = await axios.get(`${API_URL}/usuarios/limite-reportes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setLimite(limiteRes.data);
      if (limiteRes.data.premiumHasta) {
        setPremiumHasta(limiteRes.data.premiumHasta);
      }
    } catch (error) {
      console.error('Error cargando perfil:', error);
      Alert.alert('No se pudo cargar tu perfil', 'Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const editarReporte = async () => {
    if (!editReporteId) return;
    try {
      const token = await AsyncStorage.getItem('token');
      const body: any = {};
      if (editDescripcion.trim()) body.descripcion = editDescripcion.trim();
      if (Object.keys(body).length === 0) { setEditModalVisible(false); return; }
      await axios.put(`${API_URL}/reportes/${editReporteId}`, body, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setMisReportes(prev => prev.map(r => r._id === editReporteId ? { ...r, descripcion: editDescripcion.trim() || r.descripcion } : r));
      setEditModalVisible(false);
      Alert.alert('Reporte actualizado', 'Guardamos la nueva descripción.');
    } catch (error) {
      Alert.alert('No se pudo guardar', 'Inténtalo de nuevo en unos segundos.');
    }
  };

  const iniciarPago = async () => {
    setPagando(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await axios.post(`${API_URL}/usuarios/checkout-premium`, {}, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.data.url) Linking.openURL(res.data.url);
    } catch (e) {
      Alert.alert('No se pudo iniciar el pago', 'Inténtalo de nuevo en unos minutos.');
    } finally {
      setPagando(false);
    }
  };

  // Al borrar el token, App detecta la sesión cerrada y muestra el inicio de sesión.
  const handleLogout = async () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Quieres salir de tu cuenta en este teléfono?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('token');
            await AsyncStorage.removeItem('usuario');
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <ActivityIndicator size="large" color={c.text} />
        <Txt v="small" color={c.muted} style={{ marginTop: 12 }}>Cargando tu perfil</Txt>
      </View>
    );
  }

  const { actual, siguiente, progreso } = nivelDe(stats.total);
  const diasPremium = premiumHasta
    ? Math.max(0, Math.ceil((new Date(premiumHasta).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  const celdas = [
    { valor: stats.total, etiqueta: 'Publicados', color: c.text },
    { valor: stats.confirmados, etiqueta: 'Confirmados', color: estadoColors.confirmado },
    { valor: stats.pendientes, etiqueta: 'Sin confirmar', color: c.muted },
    { valor: stats.falsos, etiqueta: 'Falsos', color: estadoColors.falso },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title="Perfil" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}>
        {/* Identidad */}
        <View style={styles.identidad}>
          <Avatar nombre={user?.nombre} size={64} />
          <View style={{ flex: 1 }}>
            <Txt v="title1" numberOfLines={1}>{user?.nombre}</Txt>
            {user?.email ? <Txt v="small" color={c.muted} numberOfLines={1}>{user.email}</Txt> : null}
            {user?.telefono ? <Txt v="small" color={c.muted}>{user.telefono}</Txt> : null}
          </View>
        </View>

        {/* Nivel */}
        <Group style={styles.bloque}>
          <View style={styles.nivelFila}>
            <Txt v="title3">Nivel {actual.nombre}</Txt>
            <Txt v="smallStrong" color={c.muted}>{stats.total} {stats.total === 1 ? 'reporte' : 'reportes'}</Txt>
          </View>
          <View style={[styles.barra, { backgroundColor: c.raised }]}>
            <View style={[styles.barraRelleno, { backgroundColor: c.text, width: `${progreso * 100}%` }]} />
          </View>
          <Txt v="small" color={c.muted}>
            {siguiente
              ? `Te ${siguiente.min - stats.total === 1 ? 'falta 1 reporte' : `faltan ${siguiente.min - stats.total} reportes`} para el nivel ${siguiente.nombre}.`
              : 'Llegaste al nivel más alto.'}
          </Txt>
          <View style={styles.actividad}>
            <View style={styles.actividadItem}>
              <Flame size={16} color={c.muted} />
              <Txt v="small" color={c.text}>Racha de {racha} {racha === 1 ? 'día' : 'días'}</Txt>
            </View>
            <View style={styles.actividadItem}>
              <Check size={16} color={c.muted} />
              <Txt v="small" color={c.text}>Confirmaste {confirmacionesDadas}</Txt>
            </View>
          </View>
        </Group>

        {/* Estadísticas */}
        <View style={styles.grilla}>
          {celdas.map(cel => (
            <View key={cel.etiqueta} style={[styles.celda, { backgroundColor: c.surface }]}>
              <Txt v="display" color={cel.color}>{cel.valor}</Txt>
              <Txt v="smallStrong" color={c.muted}>{cel.etiqueta}</Txt>
            </View>
          ))}
        </View>

        {/* Plan */}
        {limite?.es_premium ? (
          <Group style={[styles.bloque, styles.premiumActivo, { borderColor: premiumColor + '66' }]}>
            <View style={styles.premiumFila}>
              <Star size={20} color={premiumColor} fill={premiumColor} />
              <Txt v="title3">Premium activo</Txt>
            </View>
            <Txt v="small" color={c.muted}>
              {diasPremium !== null
                ? `Te quedan ${diasPremium} ${diasPremium === 1 ? 'día' : 'días'} de reportes ilimitados y descripción personalizada.`
                : 'Reportes ilimitados y descripción personalizada.'}
            </Txt>
          </Group>
        ) : (
          <Group style={styles.bloque}>
            <View style={styles.premiumFila}>
              <Star size={20} color={premiumColor} />
              <Txt v="title3">Radar Urbano Premium</Txt>
            </View>
            <Txt v="small" color={c.muted} style={{ marginBottom: 14 }}>
              Reportes ilimitados, fotos y descripción en tus alertas, y un radio de hasta 500 km.
            </Txt>
            <Button label="Hazte Premium por $2.990 al mes" onPress={iniciarPago} loading={pagando} full />
          </Group>
        )}

        {/* Últimos reportes */}
        <Txt v="title3" style={styles.seccion}>Tus últimos reportes</Txt>
        {misReportes.length === 0 ? (
          <Group style={styles.bloque}>
            <Txt v="body" color={c.muted}>
              Aún no publicas reportes. Cuando veas algo en tu barrio, repórtalo desde el mapa con el botón Reportar.
            </Txt>
          </Group>
        ) : (
          <Group>
            {misReportes.slice(0, 5).map((reporte, i, arr) => (
              <View
                key={reporte._id}
                style={[
                  styles.reporte,
                  i < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
                ]}
              >
                <CategoryPlate tipo={reporte.tipo} size={36} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt v="bodyStrong" numberOfLines={1}>{getTipo(reporte.tipo).label}</Txt>
                  {reporte.descripcion ? (
                    <Txt v="small" color={c.muted} numberOfLines={2}>{reporte.descripcion}</Txt>
                  ) : null}
                  <View style={styles.reporteMeta}>
                    <EstadoBadge estado={reporte.estado} />
                    <Txt v="caption" color={c.faint}>{new Date(reporte.createdAt).toLocaleDateString('es-CL')}</Txt>
                  </View>
                </View>
                {reporte.estado !== 'falso' ? (
                  <IconButton
                    icon={Pencil}
                    label="Editar descripción"
                    variant="plain"
                    size={40}
                    color={c.muted}
                    onPress={() => {
                      setEditReporteId(reporte._id);
                      setEditDescripcion(reporte.descripcion || '');
                      setEditModalVisible(true);
                    }}
                  />
                ) : null}
              </View>
            ))}
          </Group>
        )}

        <Button label="Cerrar sesión" icon={LogOut} variant="danger" onPress={handleLogout} full style={{ marginTop: 28 }} />
      </ScrollView>

      <Sheet
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        title="Editar descripción"
        keyboard
        footer={<Button label="Guardar" onPress={editarReporte} full />}
      >
        <Field
          label="Descripción"
          value={editDescripcion}
          onChangeText={setEditDescripcion}
          maxLength={200}
          multiline
          placeholder="Qué está pasando, en pocas palabras"
          style={{ minHeight: 96, textAlignVertical: 'top' }}
        />
        <Txt v="caption" color={c.faint} style={{ marginTop: -8 }}>{editDescripcion.length} de 200 caracteres</Txt>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { paddingHorizontal: 16, paddingTop: 8 },
  identidad: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 4, paddingVertical: 12 },
  bloque: { padding: 16, marginTop: 12 },
  nivelFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  barra: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
  barraRelleno: { height: '100%', borderRadius: 4 },
  actividad: { flexDirection: 'row', gap: 20, marginTop: 14 },
  actividadItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  celda: { flexBasis: '48%', flexGrow: 1, borderRadius: radius.tile, padding: 16, gap: 2 },
  premiumActivo: { borderWidth: 1 },
  premiumFila: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  seccion: { marginTop: 28, marginBottom: 10, marginLeft: 4 },
  reporte: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  reporteMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
});
