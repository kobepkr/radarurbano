import React, { useEffect, useMemo, useRef, useState } from 'react';
import io from 'socket.io-client';
import {
  ActivityIndicator, Alert, Image, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { ScrollView as GHScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosResponse } from 'axios';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import * as ImagePicker from 'expo-image-picker';
import {
  Check, ChevronDown, Flame, ImagePlus, LocateFixed, MapPin, Menu, MessageCircle, Navigation, Pencil, Plus,
  RefreshCw, Share2, SlidersHorizontal, Star, ThumbsUp, Trash2, TriangleAlert, X, LucideIcon,
} from 'lucide-react-native';
import EventCard from '../components/EventCard';
import CustomAlert from '../components/CustomAlert';
import MapMarker, { MARKER_BOX } from '../components/MapMarker';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { CommentSection } from '../components/CommentSection';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { offlineReportService, OfflineReport } from '../services/OfflineReportService';
import { regionesChile } from '../utils/regiones';
import { getAddress } from '../utils/geocoding';
import { Txt } from '../components/ui/Txt';
import { Avatar, Button, Chip, EstadoBadge, Field, Group, IconButton, Row } from '../components/ui/primitives';
import { CategoryPlate } from '../components/ui/CategoryPlate';
import { Sheet } from '../components/ui/Sheet';
import { useTheme } from '../theme/ThemeContext';
import { Categoria, estadoColors, premiumColor, radius } from '../theme/tokens';
import { FILTROS_CATEGORIA, GRUPOS_REPORTE, getTipo } from '../theme/tipos';
import { mapStyleDark, mapStyleLight } from '../theme/mapStyles';

const API_URL = 'https://radarurbano-1.onrender.com/api';
const SOCKET_URL = 'https://radarurbano-1.onrender.com';

const TREINTA_MIN = 30 * 60 * 1000;
const MAX_PULSOS = 12;
const LIMITE_VISTAS = 5;

// Región por defecto si no hay permiso de ubicación (centro de Santiago).
const REGION_POR_DEFECTO = { latitude: -33.4489, longitude: -70.6693, latitudeDelta: 0.08, longitudeDelta: 0.08 };

const ORDENES = [
  { key: 'recientes', label: 'Más recientes', resumen: 'Más recientes primero' },
  { key: 'confirmados', label: 'Más confirmadas', resumen: 'Más confirmadas primero' },
  { key: 'cercanos', label: 'Más cercanas', resumen: 'Más cercanas primero' },
];

const ESTADOS = [
  { key: 'todos', label: 'Todas' },
  { key: 'confirmado', label: 'Confirmadas' },
  { key: 'no_confirmado', label: 'Sin confirmar' },
  { key: 'falso', label: 'Falsas' },
];

const REACCIONES: { key: 'like' | 'urgente' | 'peligro'; label: string; Icon: LucideIcon }[] = [
  { key: 'like', label: 'Me sirve', Icon: ThumbsUp },
  { key: 'urgente', label: 'Urgente', Icon: Flame },
  { key: 'peligro', label: 'Peligro', Icon: TriangleAlert },
];

// Las descripciones generadas automáticamente ("Reporte de Choque") no aportan nada nuevo.
const esDescripcionAuto = (d?: string) => !d || /^Reporte de /i.test(d) || d.includes('pendiente de sincronizar');

interface Reporte {
  _id: string;
  tipo: string;
  descripcion: string;
  ubicacion: {
    coordinates: [number, number];
  };
  confirmaciones: number;
  reportesFalsos: number;
  estado: string;
  archivado: boolean;
  createdAt?: string;
  confirmadoPor?: string[];
  reacciones?: {
    like?: number;
    urgente?: number;
    peligro?: number;
  };
  comentarios?: Array<{
    _id?: string;
    usuarioId: string;
    nombre: string;
    texto: string;
    createdAt: string;
  }>;
  imagenUrl?: string | null;
  creadoPor?: string;
  creadoPorNombre?: string;
}

interface Coordinate {
  latitude: number;
  longitude: number;
}

type RootDrawerParamList = {
  MapScreen: undefined;
  Profile: undefined;
};

const formatearTiempoRelativo = (fecha: string): string => {
  const ahora = new Date();
  const reporte = new Date(fecha);
  const diffMs = ahora.getTime() - reporte.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHoras = Math.floor(diffMs / 3600000);
  const diffDias = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  if (diffHoras < 24) return `Hace ${diffHoras} h`;
  if (diffDias === 1) return 'Ayer';
  if (diffDias < 7) return `Hace ${diffDias} días`;
  return reporte.toLocaleDateString('es-CL');
};

const formatearDistancia = (distancia: number): string => {
  if (distancia < 1) return `${Math.round(distancia * 1000)} m`;
  return `${distancia.toFixed(1)} km`;
};

const calcularDistancia = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Punto elegido a mano para un reporte (se arrastra para ajustarlo).
function PuntoElegido({
  coordinate, color, outline, onMove,
}: { coordinate: Coordinate; color: string; outline: string; onMove: (c: Coordinate) => void }) {
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    setTracking(true);
    const t = setTimeout(() => setTracking(false), 600);
    return () => clearTimeout(t);
  }, [color]);

  return (
    <Marker
      coordinate={coordinate}
      draggable
      tracksViewChanges={tracking}
      anchor={{ x: 0.5, y: 1 }}
      zIndex={20}
      title="Lugar del reporte"
      description="Arrástralo o mantén presionado otro punto para moverlo"
      onDragEnd={e => onMove(e.nativeEvent.coordinate)}
    >
      {/* Misma caja de 100 px que los marcadores (ver MapMarker); la punta queda en el borde inferior. */}
      <View style={styles.pinBox} collapsable={false}>
        <View style={[styles.pin, { backgroundColor: color, borderColor: outline }]}>
          <MapPin size={Math.round(MARKER_BOX * 0.34)} color={outline} strokeWidth={2.6} />
        </View>
        <View style={[styles.pinTail, { backgroundColor: color }]} />
      </View>
    </Marker>
  );
}

export default function MapScreen() {
  const navigation = useNavigation<DrawerNavigationProp<RootDrawerParamList>>();
  const { c, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // ========== STATES ==========
  const [region, setRegion] = useState<any>(null);
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [token, setToken] = useState<string>('');
  const [sheetIndex, setSheetIndex] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingReporte, setLoadingReporte] = useState(false);
  const [tipoEnviando, setTipoEnviando] = useState<string | null>(null);
  const [alertVisible, setAlertVisible] = useState(false);
  const [cardModalVisible, setCardModalVisible] = useState(false);
  const [filtroCategoria, setFiltroCategoria] = useState<string>('todos');
  const [selectedReporte, setSelectedReporte] = useState<Reporte | null>(null);
  const { isOnline } = useNetworkStatus();
  const [pendingOfflineReports, setPendingOfflineReports] = useState<OfflineReport[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [esPremium, setEsPremium] = useState(false);
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [vistasPorReporte, setVistasPorReporte] = useState<{ [key: string]: number }>({});
  const [comentariosVistos, setComentariosVistos] = useState<{ [key: string]: number }>({});
  const [commentModalVisible, setCommentModalVisible] = useState(false);
  const [reporteParaComentar, setReporteParaComentar] = useState<Reporte | null>(null);
  const [descripcionCustom, setDescripcionCustom] = useState('');
  const [imagenSeleccionada, setImagenSeleccionada] = useState<string | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editReporteId, setEditReporteId] = useState<string | null>(null);
  const [editDescripcion, setEditDescripcion] = useState('');
  const [userLocation, setUserLocation] = useState<Coordinate | null>(null);
  const [selectedCoordinate, setSelectedCoordinate] = useState<Coordinate | null>(null);
  const [regionSeleccionada, setRegionSeleccionada] = useState(0);
  const [regionDropdownOpen, setRegionDropdownOpen] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [filtrosVisible, setFiltrosVisible] = useState(false);
  const [ordenActual, setOrdenActual] = useState<string>('recientes');
  const [grupoActivo, setGrupoActivo] = useState<string>('transito');
  const [cargandoReportes, setCargandoReportes] = useState(true);
  const [errorReportes, setErrorReportes] = useState(false);
  const [reportesConfirmados, setReportesConfirmados] = useState<Set<string>>(new Set());
  const [userIdActual, setUserIdActual] = useState<string>('');
  const [direcciones, setDirecciones] = useState<{ [key: string]: string }>({});
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    type: 'success' as 'success' | 'error' | 'info',
  });

  // ========== REFS ==========
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const socketRef = useRef<any>(null);
  const isSocketConnected = useRef(false);

  // Altura de la hoja plegada: asa + encabezado + fila de filtros.
  const alturaPlegada = 152 + insets.bottom;
  const snapPoints = useMemo(() => [alturaPlegada, '52%', '100%'], [alturaPlegada]);

  // ========== FUNCIONES ==========
  const cargarReportes = async (lat: number, lng: number, radio: number = 50) => {
    const storedRadio = await AsyncStorage.getItem('radioBusqueda');
    const radioKm = storedRadio ? Number(storedRadio) : radio;
    const maxRadio = esPremium ? 500 : 100;
    const radioFinal = Math.min(radioKm, maxRadio);
    setCargandoReportes(true);
    setErrorReportes(false);
    try {
      // El servidor (plan gratuito de Render) tarda hasta ~1 minuto en despertar si estuvo inactivo.
      const response: AxiosResponse<Reporte[]> = await axios.get(`${API_URL}/reportes/cercanos`, {
        params: { lat, lng, radio: radioFinal },
        timeout: 75000,
      });

      const reportesLimpios = response.data.map(reporte => ({
        ...reporte,
        confirmadoPor: Array.isArray(reporte.confirmadoPor) ? reporte.confirmadoPor : [],
        confirmaciones: typeof reporte.confirmaciones === 'number' ? reporte.confirmaciones : 0,
        reportesFalsos: typeof reporte.reportesFalsos === 'number' ? reporte.reportesFalsos : 0,
        tipo: reporte.tipo || '',
        descripcion: reporte.descripcion || '',
        estado: reporte.estado || 'no_confirmado',
      }));

      setReportes(reportesLimpios);
    } catch (error) {
      console.error('Error cargando reportes:', error);
      setErrorReportes(true);
    } finally {
      setCargandoReportes(false);
    }
  };

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setAlertConfig({ title, message, type });
    setAlertVisible(true);
  };

  const crearReporte = async (tipo: string, coordinate: Coordinate | null) => {
    const targetCoord = selectedCoordinate || coordinate;
    if (!targetCoord) return;

    const nombreTipo = getTipo(tipo).label;
    setLoadingReporte(true);

    try {
      if (isOnline) {
        const response: AxiosResponse<Reporte> = await axios.post(`${API_URL}/reportes`, {
          tipo,
          descripcion: esPremium && descripcionCustom.trim() ? descripcionCustom.trim() : `Reporte de ${nombreTipo}`,
          lat: targetCoord.latitude,
          lng: targetCoord.longitude,
          imagen: imagenSeleccionada,
        }, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const nuevoReporte = response.data;
        setReportes(prev => [nuevoReporte, ...prev]);
        setModalVisible(false);
        setSelectedCoordinate(null);
        setDescripcionCustom('');
        setImagenSeleccionada(null);
        await AsyncStorage.setItem('ultimaFechaReporte', new Date().toISOString().split('T')[0]);
        mapRef.current?.animateToRegion({
          latitude: targetCoord.latitude,
          longitude: targetCoord.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }, 500);
        showAlert('Reporte publicado', `${nombreTipo} ya aparece en el mapa de tus vecinos.`, 'success');
      } else {
        const offlineId = await offlineReportService.saveOfflineReport({
          tipo,
          descripcion: `Reporte de ${nombreTipo}`,
          lat: targetCoord.latitude,
          lng: targetCoord.longitude,
        });

        const tempReporte: Reporte = {
          _id: offlineId,
          tipo,
          descripcion: `Reporte de ${nombreTipo}`,
          ubicacion: {
            coordinates: [targetCoord.longitude, targetCoord.latitude],
          },
          confirmaciones: 0,
          reportesFalsos: 0,
          estado: 'no_confirmado',
          archivado: false,
          createdAt: new Date().toISOString(),
        };

        setReportes(prev => [tempReporte, ...prev]);

        const pending = await offlineReportService.getPendingReports();
        setPendingOfflineReports(pending.filter(r => r.status === 'pending'));

        setModalVisible(false);
        setSelectedCoordinate(null);
        showAlert('Guardado sin conexión', 'Tu reporte se enviará apenas vuelva la señal.', 'info');
      }
    } catch (error) {
      console.error('Error creando reporte:', error);
      showAlert('No se pudo publicar', 'Revisa tu conexión e inténtalo de nuevo.', 'error');
    } finally {
      setLoadingReporte(false);
    }
  };

  const verificarLimiteAntesCrear = async () => {
    try {
      const t = await AsyncStorage.getItem('token');
      const response = await axios.get(`${API_URL}/usuarios/limite-reportes`, {
        headers: { Authorization: `Bearer ${t}` },
      });

      if (response.data.es_premium) {
        return true;
      }

      if (response.data.restantes <= 0) {
        showAlert(
          'Llegaste al límite de hoy',
          `Ya usaste tus ${response.data.limite} reportes de hoy. Mañana puedes publicar más.`,
          'info'
        );
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error verificando límite:', error);
      return true;
    }
  };

  const confirmarReporte = async (id: string) => {
    try {
      await axios.post(`${API_URL}/reportes/${id}/confirmar`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReportesConfirmados(prev => new Set(prev).add(id));
      const confDadas = await AsyncStorage.getItem('confirmacionesDadas');
      await AsyncStorage.setItem('confirmacionesDadas', String((confDadas ? Number(confDadas) : 0) + 1));
    } catch (error: any) {
      if (error.response?.status === 400) {
        setReportesConfirmados(prev => new Set(prev).add(id));
        showAlert('Ya la habías confirmado', 'Cada persona puede confirmar una alerta una sola vez.', 'info');
      } else {
        showAlert('No se pudo confirmar', 'Revisa tu conexión e inténtalo de nuevo.', 'error');
      }
    }
  };

  const reportarFalso = async (id: string) => {
    try {
      await axios.post(`${API_URL}/reportes/${id}/reportar-falso`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      showAlert('Marcada como falsa', 'Gracias por avisar. Esto ayuda a que el mapa sea confiable.', 'info');
    } catch (error) {
      console.error('Error reportando falso:', error);
      showAlert('No se pudo marcar como falsa', 'Revisa tu conexión e inténtalo de nuevo.', 'error');
    }
  };

  const eliminarReporte = async (id: string) => {
    try {
      await axios.delete(`${API_URL}/reportes/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReportes(prev => prev.filter(r => r._id !== id));
      setCardModalVisible(false);
      showAlert('Reporte eliminado', 'Ya no aparece en el mapa.', 'success');
    } catch (error) {
      showAlert('No se pudo eliminar', 'Inténtalo de nuevo en un momento.', 'error');
    }
  };

  const seleccionarImagen = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Sin acceso a tus fotos', 'Para adjuntar una foto, permite el acceso a la galería en los ajustes del teléfono.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets?.[0]?.base64) {
      setImagenSeleccionada(result.assets[0].base64);
    }
  };

  const editarReporte = async () => {
    if (!editReporteId) return;
    try {
      const body: any = {};
      if (editDescripcion.trim()) body.descripcion = editDescripcion.trim();
      if (imagenSeleccionada) body.imagen = imagenSeleccionada;
      if (Object.keys(body).length === 0) { setEditModalVisible(false); return; }

      await axios.put(`${API_URL}/reportes/${editReporteId}`, body,
        { headers: { Authorization: `Bearer ${token}` } });
      setReportes(prev => prev.map(r => r._id === editReporteId
        ? { ...r, descripcion: editDescripcion.trim() || r.descripcion }
        : r));
      setEditModalVisible(false);
      setImagenSeleccionada(null);
      showAlert('Cambios guardados', 'Tu reporte se actualizó.', 'success');
    } catch (error) {
      showAlert('No se pudieron guardar los cambios', 'Revisa tu conexión e inténtalo de nuevo.', 'error');
    }
  };

  const reaccionarReporte = async (reporteId: string, tipo: string) => {
    try {
      const response = await axios.post(
        `${API_URL}/reportes/${reporteId}/reaccionar`,
        { tipo },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setReportes(prev => prev.map(r =>
          r._id === reporteId
            ? { ...r, reacciones: response.data.reacciones }
            : r
        ));
      }
    } catch (error: any) {
      const msg = error.response?.data?.error || 'Revisa tu conexión e inténtalo de nuevo.';
      console.error('Error al reaccionar:', error);
      showAlert('No se pudo reaccionar', msg, 'error');
    }
  };

  const compartirReporte = async (reporte: Reporte) => {
    try {
      const [lng, lat] = reporte.ubicacion.coordinates;
      const mapsLink = `https://maps.google.com/?q=${lat},${lng}`;
      const estado = reporte.estado === 'confirmado' ? 'Confirmada' : reporte.estado === 'falso' ? 'Marcada como falsa' : 'Sin confirmar';
      const detalle = esDescripcionAuto(reporte.descripcion) ? '' : `${reporte.descripcion}\n\n`;
      const mensaje =
        `*${getTipo(reporte.tipo).label}*\n\n` +
        detalle +
        `Ver en el mapa: ${mapsLink}\n` +
        `Estado: ${estado} (${reporte.confirmaciones} ${reporte.confirmaciones === 1 ? 'confirmación' : 'confirmaciones'})\n` +
        `Reportado: ${new Date(reporte.createdAt || '').toLocaleString('es-CL')}\n\n` +
        `Compartido desde Radar Urbano`;

      await Share.share({
        message: mensaje,
        title: 'Compartir alerta',
      });
    } catch (error) {
      console.error('Error compartiendo:', error);
      showAlert('No se pudo compartir', 'Inténtalo de nuevo en un momento.', 'error');
    }
  };

  const avisarLimiteVistas = (mensaje: string) => {
    Alert.alert('Límite de vistas', mensaje, [
      { text: 'Ahora no', style: 'cancel' },
      { text: 'Ver Premium', onPress: () => navigation.navigate('Profile') },
    ]);
  };

  // Abre el detalle de una alerta (con el límite de vistas para cuentas gratuitas).
  const mostrarOpcionesCard = async (reporte: Reporte) => {
    if (!esPremium) {
      const vistasActuales = (vistasPorReporte[reporte._id] || 0) + 1;
      const nuevoVistas = { ...vistasPorReporte, [reporte._id]: vistasActuales };
      setVistasPorReporte(nuevoVistas);
      await AsyncStorage.setItem('vistasPorReporte', JSON.stringify(nuevoVistas));
      if (vistasActuales > LIMITE_VISTAS) {
        avisarLimiteVistas(`Ya abriste esta alerta ${LIMITE_VISTAS} veces. Con Premium puedes verla sin límite.`);
        return;
      }
    }
    setSelectedReporte(reporte);
    setCardModalVisible(true);
  };

  const abrirComentarios = (reporte: Reporte) => {
    if (!esPremium) {
      const vistasActuales = (comentariosVistos[reporte._id] || 0) + 1;
      const nuevoVistas = { ...comentariosVistos, [reporte._id]: vistasActuales };
      setComentariosVistos(nuevoVistas);
      AsyncStorage.setItem('comentariosVistos', JSON.stringify(nuevoVistas));
      if (vistasActuales > LIMITE_VISTAS) {
        avisarLimiteVistas(`Ya abriste los comentarios de esta alerta ${LIMITE_VISTAS} veces. Con Premium puedes verlos sin límite.`);
        return;
      }
    }
    setReporteParaComentar(reporte);
    setCommentModalVisible(true);
  };

  const verEnMapa = (reporte: Reporte) => {
    const [lng, lat] = reporte.ubicacion.coordinates;
    sheetRef.current?.snapToIndex(0);
    mapRef.current?.animateToRegion({ latitude: lat, longitude: lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
  };

  const pedirEliminar = (reporte: Reporte) => {
    Alert.alert('¿Eliminar este reporte?', 'Dejará de aparecer en el mapa para todos.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => eliminarReporte(reporte._id) },
    ]);
  };

  const abrirEdicion = (reporte: Reporte) => {
    setEditReporteId(reporte._id);
    setEditDescripcion(esDescripcionAuto(reporte.descripcion) ? '' : reporte.descripcion || '');
    setImagenSeleccionada(null);
    setEditModalVisible(true);
  };

  const pedirMarcarFalso = (reporte: Reporte) => {
    Alert.alert(
      '¿Marcar como falsa?',
      'Hazlo solo si estás cerca y no está pasando. Si varios vecinos la marcan, deja de mostrarse como confiable.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Marcar como falsa',
          style: 'destructive',
          onPress: () => {
            setCardModalVisible(false);
            reportarFalso(reporte._id);
          },
        },
      ]
    );
  };

  const publicar = async (tipo: string) => {
    setTipoEnviando(tipo);
    await crearReporte(tipo, userLocation || region);
    setTipoEnviando(null);
  };

  const elegirEnMapa = () => {
    setModalVisible(false);
    showAlert('Elige el lugar', 'Mantén presionado el mapa donde está ocurriendo y vuelve a tocar Reportar.', 'info');
  };

  const refrescar = () => {
    if (!region || cargandoReportes) return;
    cargarReportes(region.latitude, region.longitude);
  };

  // ========== EFECTO 1: INICIALIZACIÓN ==========
  useEffect(() => {
    let isMounted = true;

    const inicializar = async () => {
      try {
        const t = await AsyncStorage.getItem('token');
        if (isMounted) setToken(t || '');

        const usuarioStr = await AsyncStorage.getItem('usuario');
        if (usuarioStr && isMounted) {
          const usuario = JSON.parse(usuarioStr);
          setEsPremium(usuario.premium || false);
          setUserIdActual(usuario.id || '');
          setNombreUsuario(usuario.nombre || '');
        }

        const vistasStr = await AsyncStorage.getItem('vistasPorReporte');
        if (vistasStr && isMounted) setVistasPorReporte(JSON.parse(vistasStr));
        const comentariosStr = await AsyncStorage.getItem('comentariosVistos');
        if (comentariosStr && isMounted) setComentariosVistos(JSON.parse(comentariosStr));

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Sin acceso a tu ubicación',
            'Te mostramos Santiago. Para ver alertas cerca de ti, permite el acceso a la ubicación en los ajustes del teléfono.'
          );
          if (isMounted) {
            setRegion(REGION_POR_DEFECTO);
            setLoading(false);
          }
          await cargarReportes(REGION_POR_DEFECTO.latitude, REGION_POR_DEFECTO.longitude);
          return;
        }

        // Primero la última ubicación conocida (instantánea); si no hay, un GPS con tope de espera.
        let location: Location.LocationObject | null = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 })
          .catch(() => null);
        if (!location) {
          location = await Promise.race([
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            new Promise<null>(resolve => setTimeout(() => resolve(null), 12000)),
          ]).catch(() => null);
        }
        if (!location) {
          showAlert('No encontramos tu ubicación', 'Te mostramos Santiago. Toca el botón de centrar cuando tengas señal GPS.', 'info');
        }
        const newRegion = location
          ? { latitude: location.coords.latitude, longitude: location.coords.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }
          : REGION_POR_DEFECTO;

        // El mapa se muestra de inmediato; las alertas llegan después, sin bloquear la pantalla.
        if (isMounted) {
          setRegion(newRegion);
          setLoading(false);
        }

        const targetLat = await AsyncStorage.getItem('targetLat');
        const targetLng = await AsyncStorage.getItem('targetLng');
        if (targetLat && targetLng && isMounted) {
          const tLat = parseFloat(targetLat);
          const tLng = parseFloat(targetLng);
          setRegion({ latitude: tLat, longitude: tLng, latitudeDelta: 0.01, longitudeDelta: 0.01 });
          setTimeout(() => {
            mapRef.current?.animateToRegion({ latitude: tLat, longitude: tLng, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 800);
          }, 1000);
          await AsyncStorage.removeItem('targetLat');
          await AsyncStorage.removeItem('targetLng');
        }

        await cargarReportes(newRegion.latitude, newRegion.longitude);
      } catch (error) {
        console.error('Error en inicialización:', error);
        if (isMounted) {
          setRegion((prev: any) => prev ?? REGION_POR_DEFECTO);
          setLoading(false);
        }
      }
    };

    inicializar();

    return () => {
      isMounted = false;
    };
  }, []);

  // ========== EFECTO 2: SOCKET.IO ==========
  useEffect(() => {
    if (isSocketConnected.current) {
      return;
    }

    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current.on('connect', () => {
      isSocketConnected.current = true;
    });

    socketRef.current.on('nuevo-reporte', (nuevoReporte: Reporte) => {
      setReportes(prev => {
        const existe = prev.find(r => r._id === nuevoReporte._id);
        if (existe) return prev;

        if (userLocation) {
          const [rLng, rLat] = nuevoReporte.ubicacion.coordinates;
          const dist = calcularDistancia(userLocation.latitude, userLocation.longitude, rLat, rLng);
          if (dist > 50) return prev;
        }

        return [nuevoReporte, ...prev];
      });
    });

    socketRef.current.on('reporte-actualizado', (reporteActualizado: Reporte) => {
      setReportes(prev => {
        if (reporteActualizado.archivado) {
          return prev.filter(r => r._id !== reporteActualizado._id);
        }

        const existe = prev.some(r => r._id === reporteActualizado._id);
        if (existe) {
          return prev.map(r => r._id === reporteActualizado._id ? reporteActualizado : r);
        }

        return [reporteActualizado, ...prev];
      });
    });

    socketRef.current.on('disconnect', () => {
      isSocketConnected.current = false;
    });

    socketRef.current.on('connect_error', (error: any) => {
      console.error('Error de conexión del socket:', error.message);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      isSocketConnected.current = false;
    };
  }, []);

  // ========== EFECTO 3: ACTUALIZAR UBICACIÓN ==========
  useEffect(() => {
    const actualizar = async () => {
      if (!region || !token) return;
      try {
        await axios.post(`${API_URL}/usuarios/ubicacion`, {
          lat: region.latitude,
          lng: region.longitude,
        }, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (error) {
        console.error('Error actualizando ubicación:', error);
      }
    };

    actualizar();
  }, [region, token]);

  // ========== EFECTO 4: CARGAR REPORTES PENDIENTES OFFLINE ==========
  useEffect(() => {
    const loadPendingReports = async () => {
      const pending = await offlineReportService.getPendingReports();
      setPendingOfflineReports(pending.filter(r => r.status === 'pending' || r.status === 'syncing'));
    };
    loadPendingReports();
  }, []);

  // ========== EFECTO 5: SINCRONIZAR CUANDO HAY CONEXIÓN ==========
  useEffect(() => {
    const syncIfOnline = async () => {
      if (isOnline && !syncing) {
        const pendingCount = await offlineReportService.getPendingCount();
        if (pendingCount > 0) {
          setSyncing(true);
          const tokenStored = await AsyncStorage.getItem('token');
          if (tokenStored) {
            await offlineReportService.syncPendingReports(tokenStored);

            if (region) {
              await cargarReportes(region.latitude, region.longitude);
            }

            const pending = await offlineReportService.getPendingReports();
            setPendingOfflineReports(pending.filter(r => r.status === 'pending' || r.status === 'syncing'));
          }
          setSyncing(false);
        }
      }
    };

    syncIfOnline();
  }, [isOnline, region]);

  // Ubicación del usuario
  useEffect(() => {
    const getLocation = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setUserLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
      }
    };
    getLocation();
  }, []);

  useEffect(() => {
    const resolverDirecciones = async () => {
      for (const r of reportes) {
        if (!direcciones[r._id]) {
          const addr = await getAddress(r.ubicacion.coordinates[1], r.ubicacion.coordinates[0]);
          setDirecciones(prev => ({ ...prev, [r._id]: addr }));
        }
      }
    };
    if (reportes.length > 0) resolverDirecciones();
  }, [reportes]);

  const centrarMapa = () => {
    if (mapRef.current && userLocation) {
      mapRef.current.animateToRegion({
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }, 500);
    }
  };

  const cambiarRegion = async (index: number) => {
    setRegionSeleccionada(index);
    const regionData = regionesChile[index];

    if (index === 0) {
      if (userLocation) {
        const newRegion = {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        };
        setRegion(newRegion);
        mapRef.current?.animateToRegion(newRegion, 500);
        await cargarReportes(userLocation.latitude, userLocation.longitude, 50);
      }
    } else {
      const newRegion = {
        latitude: regionData.lat,
        longitude: regionData.lng,
        latitudeDelta: regionData.radio / 50,
        longitudeDelta: regionData.radio / 50,
      };
      setRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 800);
      await cargarReportes(regionData.lat, regionData.lng, regionData.radio);
    }
  };

  // ========== RENDER ==========
  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <ActivityIndicator color={c.muted} />
        <Txt v="small" color={c.muted} style={{ marginTop: 12 }}>Buscando tu ubicación…</Txt>
      </View>
    );
  }

  // ---------- Datos derivados ----------
  const ahora = Date.now();
  const reportesUnicos = [...new Map(reportes.map(r => [r._id, r])).values()];
  const origen = region ? { lat: region.latitude, lng: region.longitude } : null;
  const distanciaA = (r: Reporte) =>
    origen ? calcularDistancia(origen.lat, origen.lng, r.ubicacion.coordinates[1], r.ubicacion.coordinates[0]) : 0;

  const lista = reportesUnicos
    .filter(r => filtroCategoria === 'todos' || getTipo(r.tipo).categoria === filtroCategoria)
    .filter(r => filtroEstado === 'todos' || (r.estado || 'no_confirmado') === filtroEstado)
    .sort((a, b) => {
      if (ordenActual === 'confirmados') return b.confirmaciones - a.confirmaciones;
      if (ordenActual === 'cercanos') return distanciaA(a) - distanciaA(b);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  // Marcadores con ping de radar: los de la categoría filtrada y los de menos de 30 minutos
  // (incluido el que acabas de reportar), más el que está abierto. Con tope, porque en Android
  // cada marcador animado se vuelve a dibujar como imagen varias veces por segundo.
  const edad = (r: Reporte) => (r.createdAt ? ahora - new Date(r.createdAt).getTime() : Infinity);
  const pulsantes = new Set(
    reportesUnicos
      .filter(r => (filtroCategoria !== 'todos' && getTipo(r.tipo).categoria === filtroCategoria) || edad(r) < TREINTA_MIN)
      .sort((a, b) => edad(a) - edad(b))
      .slice(0, MAX_PULSOS)
      .map(r => r._id)
  );
  if (cardModalVisible && selectedReporte) pulsantes.add(selectedReporte._id);

  const hayFiltros = filtroCategoria !== 'todos' || filtroEstado !== 'todos';
  const lugar = regionSeleccionada === 0 ? 'Cerca de ti' : regionesChile[regionSeleccionada].nombre;
  const orden = ORDENES.find(o => o.key === ordenActual) ?? ORDENES[0];
  const estadoSel = ESTADOS.find(e => e.key === filtroEstado);
  const resumen = filtroEstado === 'todos' ? orden.resumen : `${estadoSel?.label}, ${orden.resumen.toLowerCase()}`;
  const filtrosCat = FILTROS_CATEGORIA.filter(f => !f.premium || esPremium);
  const grupos = GRUPOS_REPORTE.filter(g => !g.premium || esPremium);
  const grupo = grupos.find(g => g.key === grupoActivo) ?? grupos[0];
  const anchoMosaico = Math.floor((width - 40 - 16) / 3);

  const detalle = selectedReporte ? reportes.find(r => r._id === selectedReporte._id) ?? selectedReporte : null;
  const detalleInfo = detalle ? getTipo(detalle.tipo) : null;
  const detallePropio = !!detalle && !!detalle.creadoPor && detalle.creadoPor === userIdActual;

  const quitarFiltros = () => {
    setFiltroCategoria('todos');
    setFiltroEstado('todos');
    setOrdenActual('recientes');
  };

  // Fila para adjuntar o cambiar la foto (crear y editar).
  const filaFoto = (textoSinFoto: string) => (
    <Pressable
      onPress={seleccionarImagen}
      accessibilityRole="button"
      style={({ pressed }) => [styles.foto, { backgroundColor: c.raised, opacity: pressed ? 0.8 : 1 }]}
    >
      {imagenSeleccionada ? (
        <Image source={{ uri: `data:image/jpeg;base64,${imagenSeleccionada}` }} style={styles.fotoMini} />
      ) : (
        <View style={[styles.fotoMini, { alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }]}>
          <ImagePlus size={20} color={c.text} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Txt v="bodyStrong">{imagenSeleccionada ? 'Foto adjunta' : textoSinFoto}</Txt>
        <Txt v="small" color={c.muted}>{imagenSeleccionada ? 'Toca para cambiarla' : 'Opcional, desde tu galería'}</Txt>
      </View>
      {imagenSeleccionada ? (
        <IconButton icon={X} label="Quitar foto" variant="plain" size={36} color={c.muted} onPress={() => setImagenSeleccionada(null)} />
      ) : null}
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      {region && (
        <MapView
          ref={mapRef}
          provider="google"
          key={dark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
          region={region}
          showsUserLocation
          showsMyLocationButton={false}
          showsCompass={false}
          toolbarEnabled={false}
          customMapStyle={dark ? mapStyleDark : mapStyleLight}
          mapPadding={{ top: insets.top + 64, right: 0, bottom: alturaPlegada, left: 0 }}
          onLongPress={(e) => {
            const { latitude, longitude } = e.nativeEvent.coordinate;
            setSelectedCoordinate({ latitude, longitude });
          }}
        >
          {reportesUnicos.map(reporte => {
            const seleccionado = cardModalVisible && selectedReporte?._id === reporte._id;
            const pulso = pulsantes.has(reporte._id);
            return (
              <MapMarker
                key={reporte._id}
                coordinate={{
                  latitude: reporte.ubicacion.coordinates[1],
                  longitude: reporte.ubicacion.coordinates[0],
                }}
                tipo={reporte.tipo}
                outline={c.mapOutline}
                pulso={pulso}
                atenuado={filtroCategoria !== 'todos' && getTipo(reporte.tipo).categoria !== filtroCategoria}
                falso={reporte.estado === 'falso'}
                seleccionado={seleccionado}
                zIndex={seleccionado ? 10 : pulso ? 2 : 1}
                onPress={() => mostrarOpcionesCard(reporte)}
              />
            );
          })}

          {selectedCoordinate && (
            <PuntoElegido
              coordinate={selectedCoordinate}
              color={c.text}
              outline={c.mapOutline}
              onMove={setSelectedCoordinate}
            />
          )}
        </MapView>
      )}

      {/* Barra flotante superior */}
      <View style={[styles.topBar, { top: insets.top + 8 }]} pointerEvents="box-none">
        <IconButton icon={Menu} label="Abrir menú" onPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
        <Pressable
          onPress={() => setRegionDropdownOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`Zona: ${lugar}. Cambiar zona`}
          style={({ pressed }) => [
            styles.zona,
            { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          {regionSeleccionada === 0 ? <Navigation size={16} color={c.text} strokeWidth={2.4} /> : <MapPin size={17} color={c.text} strokeWidth={2.4} />}
          <Txt v="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{lugar}</Txt>
          <ChevronDown size={18} color={c.muted} />
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Profile')}
          accessibilityRole="button"
          accessibilityLabel="Mi perfil"
          style={({ pressed }) => [styles.avatarBtn, { borderColor: c.surface, opacity: pressed ? 0.85 : 1 }]}
        >
          <Avatar nombre={nombreUsuario} size={40} />
        </Pressable>
      </View>

      <ConnectionStatus pendingCount={pendingOfflineReports.length} />

      {/* Controles del mapa y botón principal, sobre la hoja plegada */}
      {sheetIndex <= 0 && (
        <View style={[styles.controles, { bottom: alturaPlegada + 14 }]} pointerEvents="box-none">
          <IconButton icon={LocateFixed} label="Centrar en mi ubicación" onPress={centrarMapa} />
          {cargandoReportes ? (
            <View style={[styles.cargandoBtn, { backgroundColor: c.surface, borderColor: c.line }]}>
              <ActivityIndicator size="small" color={c.text} />
            </View>
          ) : (
            <IconButton icon={RefreshCw} label="Actualizar alertas" onPress={refrescar} />
          )}
          <Pressable
            onPress={() => setModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Reportar algo que está pasando"
            style={({ pressed }) => [styles.fab, { backgroundColor: c.primary, opacity: pressed ? 0.88 : 1 }]}
          >
            <Plus size={22} color={c.onPrimary} strokeWidth={2.8} />
            <Txt v="bodyStrong" color={c.onPrimary}>Reportar</Txt>
          </Pressable>
        </View>
      )}

      {/* Hoja inferior con el listado */}
      <BottomSheet
        ref={sheetRef}
        index={0}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        topInset={insets.top}
        onChange={setSheetIndex}
        backgroundStyle={{ backgroundColor: c.surface }}
        handleIndicatorStyle={{ backgroundColor: c.line, width: 40 }}
      >
        <View style={styles.sheetHeader}>
          <View style={{ flex: 1 }}>
            <Txt v="title2">
              {lista.length > 0
                ? `${lista.length} ${lista.length === 1 ? 'alerta' : 'alertas'}`
                : cargandoReportes ? 'Buscando alertas' : 'Sin alertas'}
            </Txt>
            <Txt v="small" color={c.muted} numberOfLines={1}>
              {cargandoReportes ? 'Actualizando…' : resumen}
            </Txt>
          </View>
          <Button
            small
            variant="secondary"
            icon={SlidersHorizontal}
            label={filtroEstado !== 'todos' ? 'Filtros (1)' : 'Filtros'}
            onPress={() => setFiltrosVisible(true)}
          />
        </View>

        <View>
          <GHScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {filtrosCat.map(f => (
              <Chip
                key={f.key}
                label={f.label}
                selected={filtroCategoria === f.key}
                categoria={f.key === 'todos' ? undefined : (f.key as Categoria)}
                onPress={() => setFiltroCategoria(f.key)}
              />
            ))}
          </GHScrollView>
        </View>

        <BottomSheetScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        >
          {!esPremium && (
            <Pressable
              onPress={() => navigation.navigate('Profile')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.premium, { borderBottomColor: c.line, backgroundColor: pressed ? c.raised : 'transparent' }]}
            >
              <Star size={18} color={premiumColor} fill={premiumColor} />
              <Txt v="small" color={c.muted} style={{ flex: 1 }}>Ve alertas sin límite y reporta en más categorías</Txt>
              <Txt v="smallStrong">Hazte Premium</Txt>
            </Pressable>
          )}

          {lista.length === 0 ? (
            <View style={styles.vacio}>
              {cargandoReportes && reportesUnicos.length === 0 ? (
                <>
                  <ActivityIndicator color={c.muted} style={{ marginBottom: 12 }} />
                  <Txt v="title3" center>Buscando alertas en la zona</Txt>
                  <Txt v="body" color={c.muted} center style={styles.vacioTexto}>
                    Si nadie ha usado la app en un rato, la primera carga puede tardar hasta un minuto.
                  </Txt>
                </>
              ) : errorReportes && reportesUnicos.length === 0 ? (
                <>
                  <Txt v="title3" center>No se pudieron cargar las alertas</Txt>
                  <Txt v="body" color={c.muted} center style={styles.vacioTexto}>
                    Revisa tu conexión e inténtalo de nuevo.
                  </Txt>
                  <Button label="Reintentar" icon={RefreshCw} variant="secondary" onPress={refrescar} />
                </>
              ) : hayFiltros && reportesUnicos.length > 0 ? (
                <>
                  <Txt v="title3" center>Ninguna alerta coincide con estos filtros</Txt>
                  <Txt v="body" color={c.muted} center style={styles.vacioTexto}>
                    Hay {reportesUnicos.length} {reportesUnicos.length === 1 ? 'alerta' : 'alertas'} en la zona con otros filtros.
                  </Txt>
                  <Button label="Quitar filtros" variant="secondary" onPress={quitarFiltros} />
                </>
              ) : (
                <>
                  <Txt v="title3" center>No hay alertas en esta zona</Txt>
                  <Txt v="body" color={c.muted} center style={styles.vacioTexto}>
                    Si ves algo en la calle, repórtalo para que tus vecinos lo sepan.
                  </Txt>
                  <Button label="Reportar" icon={Plus} onPress={() => setModalVisible(true)} />
                </>
              )}
            </View>
          ) : (
            lista.map(reporte => (
              <EventCard
                key={reporte._id}
                tipo={reporte.tipo}
                title={getTipo(reporte.tipo).label}
                address={direcciones[reporte._id] || 'Buscando dirección…'}
                distance={formatearDistancia(distanciaA(reporte))}
                time={reporte.createdAt ? formatearTiempoRelativo(reporte.createdAt) : 'Reciente'}
                categoria={getTipo(reporte.tipo).categoria}
                description={esDescripcionAuto(reporte.descripcion) ? '' : reporte.descripcion}
                confirmaciones={reporte.confirmaciones}
                reportesFalsos={reporte.reportesFalsos}
                estado={reporte.estado || 'no_confirmado'}
                onPress={() => mostrarOpcionesCard(reporte)}
                onConfirm={() => confirmarReporte(reporte._id)}
                onFalseReport={() => pedirMarcarFalso(reporte)}
                reacciones={reporte.reacciones}
                onReaccion={(tipo) => reaccionarReporte(reporte._id, tipo)}
                comentariosCount={reporte.comentarios?.length || 0}
                onOpenComments={() => abrirComentarios(reporte)}
                onLocate={() => verEnMapa(reporte)}
                creadoPorNombre={reporte.creadoPorNombre}
                yaConfirmado={reportesConfirmados.has(reporte._id)}
                imagenUrl={reporte.imagenUrl}
                esPropio={!!reporte.creadoPor && reporte.creadoPor === userIdActual}
                vistas={vistasPorReporte[reporte._id] || 0}
                onDelete={() => pedirEliminar(reporte)}
                onEdit={() => abrirEdicion(reporte)}
                onOcultar={() => setReportes(prev => prev.filter(r => r._id !== reporte._id))}
              />
            ))
          )}
        </BottomSheetScrollView>
      </BottomSheet>

      {/* Crear reporte */}
      <Sheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="Reportar"
        subtitle="Elige qué está pasando. Se publica de inmediato en el mapa."
        keyboard={esPremium}
        heightRatio={0.9}
      >
        <View style={[styles.ubicacion, { backgroundColor: c.raised }]}>
          {selectedCoordinate ? <MapPin size={20} color={c.text} /> : <Navigation size={18} color={c.text} />}
          <View style={{ flex: 1 }}>
            <Txt v="bodyStrong">{selectedCoordinate ? 'Punto elegido en el mapa' : 'Tu ubicación actual'}</Txt>
            <Txt v="small" color={c.muted}>
              {selectedCoordinate ? 'Quítalo para usar tu ubicación' : 'Para otro lugar, mantén presionado el mapa'}
            </Txt>
          </View>
          {selectedCoordinate ? (
            <Button small variant="ghost" label="Quitar" onPress={() => setSelectedCoordinate(null)} />
          ) : (
            <Button small variant="ghost" label="Cambiar" onPress={elegirEnMapa} />
          )}
        </View>

        {esPremium && (
          <View style={{ marginTop: 16 }}>
            <Field
              label="Descripción (opcional)"
              placeholder="Agrega detalles que ayuden a tus vecinos"
              value={descripcionCustom}
              onChangeText={setDescripcionCustom}
              maxLength={200}
              multiline
              style={{ minHeight: 76, textAlignVertical: 'top' }}
            />
            {filaFoto('Agregar una foto')}
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabs}
          contentContainerStyle={{ gap: 8 }}
        >
          {grupos.map(g => (
            <Chip
              key={g.key}
              label={g.label}
              categoria={g.categoria}
              selected={grupo.key === g.key}
              onPress={() => setGrupoActivo(g.key)}
            />
          ))}
        </ScrollView>

        <View style={styles.mosaicos}>
          {grupo.tipos.map(t => {
            const info = getTipo(t);
            const enviando = tipoEnviando === t;
            return (
              <Pressable
                key={t}
                disabled={loadingReporte}
                onPress={() => publicar(t)}
                accessibilityRole="button"
                accessibilityLabel={`Reportar ${info.label}`}
                accessibilityState={{ disabled: loadingReporte, busy: enviando }}
                style={({ pressed }) => [
                  styles.mosaico,
                  {
                    width: anchoMosaico,
                    backgroundColor: c.raised,
                    opacity: loadingReporte && !enviando ? 0.4 : pressed ? 0.75 : 1,
                  },
                ]}
              >
                <View style={styles.mosaicoSenal}>
                  {enviando ? <ActivityIndicator color={c.text} /> : <CategoryPlate tipo={t} size={40} />}
                </View>
                <Txt v="smallStrong" center numberOfLines={2}>{info.label}</Txt>
              </Pressable>
            );
          })}
        </View>
      </Sheet>

      {/* Detalle de una alerta */}
      <Sheet
        visible={cardModalVisible && !!detalle}
        onClose={() => setCardModalVisible(false)}
        title={detalleInfo?.label}
        subtitle={
          detalle
            ? `${detalle.createdAt ? formatearTiempoRelativo(detalle.createdAt) : 'Reciente'}, a ${formatearDistancia(distanciaA(detalle))}`
            : undefined
        }
        leading={detalle ? <CategoryPlate tipo={detalle.tipo} size={44} /> : undefined}
      >
        {detalle && (
          <>
            <View style={styles.detalleFila}>
              <EstadoBadge estado={detalle.estado} />
              {detalle.creadoPorNombre ? (
                <Txt v="small" color={c.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
                  Reportado por {detalle.creadoPorNombre}
                </Txt>
              ) : null}
            </View>

            <View style={styles.direccion}>
              <MapPin size={16} color={c.muted} />
              <Txt v="small" color={c.muted} style={{ flex: 1 }}>
                {direcciones[detalle._id] || 'Buscando dirección…'}
              </Txt>
            </View>

            {!esDescripcionAuto(detalle.descripcion) ? (
              <Txt v="body" style={{ marginTop: 14 }}>{detalle.descripcion}</Txt>
            ) : null}

            {detalle.imagenUrl ? (
              <Image source={{ uri: detalle.imagenUrl }} style={styles.detalleImagen} resizeMode="cover" />
            ) : null}

            {/* Confianza: cuántos vecinos la confirman frente a cuántos la marcan falsa */}
            <View style={styles.confianza}>
              <View style={styles.confianzaTexto}>
                <Txt v="smallStrong" color={detalle.confirmaciones ? estadoColors.confirmado : c.muted}>
                  {detalle.confirmaciones} {detalle.confirmaciones === 1 ? 'confirmación' : 'confirmaciones'}
                </Txt>
                <Txt v="smallStrong" color={detalle.reportesFalsos ? estadoColors.falso : c.muted}>
                  {detalle.reportesFalsos} {detalle.reportesFalsos === 1 ? 'la marcó falsa' : 'la marcaron falsa'}
                </Txt>
              </View>
              <View style={[styles.barra, { backgroundColor: c.raised }]}>
                {detalle.confirmaciones > 0 && <View style={{ flex: detalle.confirmaciones, backgroundColor: estadoColors.confirmado }} />}
                {detalle.reportesFalsos > 0 && <View style={{ flex: detalle.reportesFalsos, backgroundColor: estadoColors.falso }} />}
              </View>
            </View>

            <View style={styles.acciones}>
              <Button
                label={reportesConfirmados.has(detalle._id) ? 'Confirmada' : 'Confirmar'}
                icon={Check}
                disabled={reportesConfirmados.has(detalle._id)}
                onPress={() => confirmarReporte(detalle._id)}
                style={{ flex: 1 }}
              />
              <Button label="Es falsa" variant="danger" onPress={() => pedirMarcarFalso(detalle)} style={{ flex: 1 }} />
              <IconButton icon={Share2} label="Compartir" variant="raised" size={50} onPress={() => compartirReporte(detalle)} />
            </View>

            <View style={styles.reacciones}>
              {REACCIONES.map(({ key, label, Icon }) => (
                <Pressable
                  key={key}
                  onPress={() => reaccionarReporte(detalle._id, key)}
                  accessibilityRole="button"
                  accessibilityLabel={`${label}: ${detalle.reacciones?.[key] || 0}`}
                  style={({ pressed }) => [styles.reaccion, { backgroundColor: c.raised, opacity: pressed ? 0.75 : 1 }]}
                >
                  <Icon size={16} color={c.text} strokeWidth={2.4} />
                  <Txt v="smallStrong">{label}</Txt>
                  <Txt v="smallStrong" color={c.muted}>{detalle.reacciones?.[key] || 0}</Txt>
                </Pressable>
              ))}
            </View>

            <Group style={{ backgroundColor: c.raised, marginTop: 20 }}>
              <Row
                icon={MessageCircle}
                label="Comentarios"
                value={String(detalle.comentarios?.length || 0)}
                onPress={() => {
                  setCardModalVisible(false);
                  abrirComentarios(detalle);
                }}
              />
              <Row
                icon={LocateFixed}
                label="Ver en el mapa"
                onPress={() => {
                  setCardModalVisible(false);
                  verEnMapa(detalle);
                }}
                last={!detallePropio}
              />
              {detallePropio && (
                <>
                  <Row
                    icon={Pencil}
                    label="Editar reporte"
                    onPress={() => {
                      setCardModalVisible(false);
                      abrirEdicion(detalle);
                    }}
                  />
                  <Row icon={Trash2} label="Eliminar reporte" danger last onPress={() => pedirEliminar(detalle)} />
                </>
              )}
            </Group>
          </>
        )}
      </Sheet>

      {/* Filtrar y ordenar */}
      <Sheet
        visible={filtrosVisible}
        onClose={() => setFiltrosVisible(false)}
        title="Filtrar y ordenar"
        footer={
          <Button
            full
            label={lista.length === 0 ? 'Listo' : `Ver ${lista.length} ${lista.length === 1 ? 'alerta' : 'alertas'}`}
            onPress={() => setFiltrosVisible(false)}
          />
        }
      >
        <Txt v="smallStrong" color={c.muted} style={styles.seccion}>Ordenar por</Txt>
        <Group style={{ backgroundColor: c.raised }}>
          {ORDENES.map((o, i) => (
            <Row
              key={o.key}
              label={o.label}
              onPress={() => setOrdenActual(o.key)}
              right={ordenActual === o.key ? <Check size={20} color={c.text} strokeWidth={2.6} /> : <View style={{ width: 20 }} />}
              last={i === ORDENES.length - 1}
            />
          ))}
        </Group>

        <Txt v="smallStrong" color={c.muted} style={[styles.seccion, { marginTop: 20 }]}>Estado</Txt>
        <View style={styles.chipsWrap}>
          {ESTADOS.map(e => (
            <Chip key={e.key} label={e.label} selected={filtroEstado === e.key} onPress={() => setFiltroEstado(e.key)} />
          ))}
        </View>

        {(hayFiltros || ordenActual !== 'recientes') && (
          <Button variant="ghost" label="Restablecer filtros" onPress={quitarFiltros} style={{ marginTop: 12 }} />
        )}
      </Sheet>

      {/* Zona */}
      <Sheet
        visible={regionDropdownOpen}
        onClose={() => setRegionDropdownOpen(false)}
        title="Zona"
        subtitle="Dónde quieres ver alertas"
      >
        <Group style={{ backgroundColor: c.raised }}>
          {regionesChile.map((r, index) => (
            <Row
              key={r.nombre}
              icon={index === 0 ? Navigation : undefined}
              label={index === 0 ? 'Cerca de ti' : r.nombre}
              onPress={() => {
                setRegionDropdownOpen(false);
                cambiarRegion(index);
              }}
              right={regionSeleccionada === index ? <Check size={20} color={c.text} strokeWidth={2.6} /> : <View style={{ width: 20 }} />}
              last={index === regionesChile.length - 1}
            />
          ))}
        </Group>
      </Sheet>

      {/* Editar reporte */}
      <Sheet
        visible={editModalVisible}
        onClose={() => {
          setEditModalVisible(false);
          setImagenSeleccionada(null);
        }}
        title="Editar reporte"
        keyboard
        footer={<Button full label="Guardar cambios" onPress={editarReporte} />}
      >
        <Field
          label="Descripción"
          placeholder="Cuenta qué está pasando"
          value={editDescripcion}
          onChangeText={setEditDescripcion}
          maxLength={200}
          multiline
          style={{ minHeight: 96, textAlignVertical: 'top' }}
        />
        {filaFoto('Cambiar la foto')}
      </Sheet>

      {/* Comentarios */}
      <Sheet
        visible={commentModalVisible}
        onClose={() => setCommentModalVisible(false)}
        title="Comentarios"
        subtitle={reporteParaComentar ? getTipo(reporteParaComentar.tipo).label : undefined}
        keyboard
      >
        {reporteParaComentar && (
          <CommentSection
            reporteId={reporteParaComentar._id}
            esPremium={esPremium}
            token={token}
            onComentarioAgregado={() => {
              if (region) {
                cargarReportes(region.latitude, region.longitude);
              }
            }}
          />
        )}
      </Sheet>

      <CustomAlert
        visible={alertVisible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertVisible(false)}
        autoClose={3000}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  topBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  zona: {
    flex: 1,
    height: 44,
    borderRadius: radius.chip,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  avatarBtn: {
    borderRadius: 24,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },

  controles: {
    position: 'absolute',
    right: 12,
    alignItems: 'flex-end',
    gap: 10,
  },
  cargandoBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  fab: {
    height: 54,
    paddingLeft: 18,
    paddingRight: 22,
    borderRadius: radius.chip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 7,
  },

  pinBox: { alignItems: 'center', justifyContent: 'flex-end', width: MARKER_BOX, height: MARKER_BOX },
  pin: {
    width: Math.round(MARKER_BOX * 0.68),
    height: Math.round(MARKER_BOX * 0.68),
    borderRadius: Math.round(MARKER_BOX * 0.34),
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinTail: { width: 3, height: Math.round(MARKER_BOX * 0.26), borderRadius: 2, marginTop: -1 },

  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 12,
  },
  chips: { gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  premium: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  vacio: { alignItems: 'center', paddingHorizontal: 32, paddingTop: 32, gap: 4 },
  vacioTexto: { marginTop: 4, marginBottom: 16 },

  ubicacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 12,
    borderRadius: radius.control,
  },
  foto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: radius.control,
  },
  fotoMini: { width: 48, height: 48, borderRadius: 10 },
  tabs: { marginTop: 20, marginHorizontal: -20, paddingHorizontal: 20, flexGrow: 0 },
  mosaicos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  mosaico: {
    minHeight: 108,
    borderRadius: radius.tile,
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 8,
  },
  mosaicoSenal: { height: 40, justifyContent: 'center' },

  detalleFila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  direccion: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 10 },
  detalleImagen: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.tile, marginTop: 14 },
  confianza: { marginTop: 18 },
  confianzaTexto: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  barra: { height: 6, borderRadius: 3, flexDirection: 'row', overflow: 'hidden', gap: 2 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20 },
  reacciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  reaccion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.chip,
  },

  seccion: { marginBottom: 8 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
