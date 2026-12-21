// Acceso a datos de Radar Urbano (Supabase). Las pantallas usan estas funciones y reciben las alertas
// con la misma forma que entregaba el backend anterior (_id, ubicacion.coordinates, createdAt…).
import { supabase } from '../lib/supabase';

export type TipoReaccion = 'like' | 'urgente' | 'peligro';

export interface Reporte {
  _id: string;
  tipo: string;
  categoria?: string;
  descripcion: string;
  ubicacion: { coordinates: [number, number] };
  confirmaciones: number;
  reportesFalsos: number;
  estado: string;
  archivado: boolean;
  createdAt?: string;
  updatedAt?: string;
  expiraEn?: string;
  reacciones?: { like?: number; urgente?: number; peligro?: number };
  comentariosCount?: number;
  imagenUrl?: string | null;
  creadoPor?: string;
  creadoPorNombre?: string;
  yaConfirmado?: boolean;
}

export interface Comentario {
  _id: string;
  usuarioId: string | null;
  nombre: string;
  texto: string;
  createdAt: string;
}

export interface Perfil {
  id: string;
  nombre: string;
  email: string;
  telefono: string | null;
  rol: string;
  premium: boolean;
  premiumHasta: string | null;
  notificacionesActivas: boolean;
}

export interface LimiteReportes {
  es_premium: boolean;
  premiumHasta: string | null;
  limite: number;
  reportes_hoy: number;
  restantes: number;
}

// Error con mensaje listo para mostrar. `codigo`: RU400 inválido, RU401 sin sesión, RU403 sin permiso,
// RU404 no existe, RU409 ya hecho, RU429 límite; `sinConexion` si no se llegó al servidor.
export class ApiError extends Error {
  codigo?: string;
  sinConexion: boolean;
  constructor(mensaje: string, codigo?: string, sinConexion = false) {
    super(mensaje);
    this.name = 'ApiError';
    this.codigo = codigo;
    this.sinConexion = sinConexion;
  }
}

const MENSAJE_RED = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
const MENSAJE_SERVIDOR = 'Algo falló de nuestro lado. Inténtalo de nuevo en unos minutos.';

const esErrorDeRed = (mensaje?: string) => !!mensaje && /network request failed|failed to fetch|fetch failed|timeout|timed out/i.test(mensaje);

function aApiError(error: { message?: string; code?: string } | null | undefined): ApiError {
  const codigo = error?.code || undefined;
  if (codigo?.startsWith('RU')) return new ApiError(error?.message || MENSAJE_SERVIDOR, codigo);
  if (esErrorDeRed(error?.message)) return new ApiError(MENSAJE_RED, codigo, true);
  return new ApiError(MENSAJE_SERVIDOR, codigo);
}

// Mensaje para mostrar a partir de cualquier error capturado.
export const mensajeDeError = (e: unknown, porDefecto = MENSAJE_SERVIDOR): string =>
  e instanceof ApiError ? e.message : esErrorDeRed((e as Error)?.message) ? MENSAJE_RED : porDefecto;

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  let resultado;
  try {
    resultado = await supabase.rpc(fn, args);
  } catch (e) {
    throw aApiError({ message: (e as Error)?.message });
  }
  if (resultado.error) throw aApiError(resultado.error);
  return resultado.data as T;
}

async function invocar<T>(funcion: string): Promise<T> {
  const { data, error } = await supabase.functions.invoke(funcion, { method: 'POST', body: {} });
  if (error) {
    let mensaje = MENSAJE_SERVIDOR;
    const respuesta = (error as { context?: Response }).context;
    if (respuesta && typeof respuesta.json === 'function') {
      try {
        const cuerpo = await respuesta.json();
        if (cuerpo?.error) mensaje = cuerpo.error;
      } catch {
        // sin cuerpo JSON
      }
    } else if (esErrorDeRed(error.message)) {
      mensaje = MENSAJE_RED;
    }
    throw new ApiError(mensaje);
  }
  return data as T;
}

// Fila de la base (o del tiempo real) → alerta en el formato que usan las pantallas.
export function aReporte(f: any): Reporte {
  return {
    _id: f.id,
    tipo: f.tipo || '',
    categoria: f.categoria,
    descripcion: f.descripcion || '',
    ubicacion: { coordinates: [Number(f.lng), Number(f.lat)] },
    confirmaciones: f.confirmaciones ?? 0,
    reportesFalsos: f.reportes_falsos ?? 0,
    estado: f.estado || 'no_confirmado',
    archivado: !!f.archivado,
    createdAt: f.creado_en,
    updatedAt: f.actualizado_en,
    expiraEn: f.expira_en,
    reacciones: { like: f.reaccion_like ?? 0, urgente: f.reaccion_urgente ?? 0, peligro: f.reaccion_peligro ?? 0 },
    comentariosCount: f.comentarios_count ?? 0,
    imagenUrl: f.imagen_url ?? null,
    creadoPor: f.creado_por ?? undefined,
    creadoPorNombre: f.creado_por_nombre || 'Anónimo',
    yaConfirmado: typeof f.ya_confirmado === 'boolean' ? f.ya_confirmado : undefined,
  };
}

// ---------- Fotos ----------

function base64ABytes(base64: string): Uint8Array {
  const binario = atob(base64);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function subirFoto(base64: string): Promise<string> {
  const { data: sesion } = await supabase.auth.getSession();
  const uid = sesion.session?.user.id;
  if (!uid) throw new ApiError('Inicia sesión para continuar.', 'RU401');
  const ruta = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const bytes = base64ABytes(base64);
  const { error } = await supabase.storage.from('reportes').upload(ruta, bytes.buffer as ArrayBuffer, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) {
    if (esErrorDeRed(error.message)) throw new ApiError(MENSAJE_RED, undefined, true);
    throw new ApiError('No se pudo subir la foto. Prueba con otra imagen o inténtalo más tarde.');
  }
  return supabase.storage.from('reportes').getPublicUrl(ruta).data.publicUrl;
}

// ---------- Alertas ----------

export async function reportesCercanos(lat: number, lng: number, radioKm: number): Promise<Reporte[]> {
  const filas = await rpc<any[]>('reportes_cercanos', { p_lat: lat, p_lng: lng, p_radio_km: radioKm });
  return (filas || []).map(aReporte);
}

export async function crearReporte(datos: {
  tipo: string; lat: number; lng: number; descripcion?: string | null; imagenBase64?: string | null;
}): Promise<Reporte> {
  const imagenUrl = datos.imagenBase64 ? await subirFoto(datos.imagenBase64) : null;
  const fila = await rpc<any>('crear_reporte', {
    p_tipo: datos.tipo,
    p_lat: datos.lat,
    p_lng: datos.lng,
    p_descripcion: datos.descripcion ?? null,
    p_imagen_url: imagenUrl,
  });
  return aReporte(fila);
}

export async function confirmarReporte(id: string): Promise<Reporte> {
  return aReporte(await rpc<any>('confirmar_reporte', { p_id: id }));
}

export async function reportarFalso(id: string): Promise<Reporte> {
  return aReporte(await rpc<any>('reportar_falso', { p_id: id }));
}

export async function reaccionar(id: string, tipo: TipoReaccion) {
  return rpc<{ activa: boolean; reacciones: { like: number; urgente: number; peligro: number } }>(
    'reaccionar', { p_id: id, p_tipo: tipo },
  );
}

export async function editarReporte(id: string, cambios: { descripcion?: string; imagenBase64?: string | null }): Promise<Reporte> {
  const imagenUrl = cambios.imagenBase64 ? await subirFoto(cambios.imagenBase64) : null;
  const fila = await rpc<any>('editar_reporte', {
    p_id: id,
    p_descripcion: cambios.descripcion ?? null,
    p_imagen_url: imagenUrl,
  });
  return aReporte(fila);
}

export async function eliminarReporte(id: string): Promise<void> {
  await rpc('eliminar_reporte', { p_id: id });
}

export async function misReportes(): Promise<Reporte[]> {
  const filas = await rpc<any[]>('mis_reportes');
  return (filas || []).map(aReporte);
}

// ---------- Comentarios ----------

export async function comentariosDe(reporteId: string): Promise<Comentario[]> {
  const { data, error } = await supabase
    .from('comentarios')
    .select('id, usuario_id, nombre, texto, creado_en')
    .eq('reporte_id', reporteId)
    .order('creado_en', { ascending: true });
  if (error) throw aApiError(error);
  return (data || []).map(c => ({
    _id: c.id, usuarioId: c.usuario_id, nombre: c.nombre, texto: c.texto, createdAt: c.creado_en,
  }));
}

export async function comentar(reporteId: string, texto: string): Promise<void> {
  await rpc('comentar', { p_id: reporteId, p_texto: texto });
}

// ---------- Cuenta ----------

export const miPerfil = () => rpc<Perfil>('mi_perfil');
export const limiteReportes = () => rpc<LimiteReportes>('limite_reportes');

export async function actualizarUbicacion(lat: number, lng: number): Promise<void> {
  await rpc('actualizar_ubicacion', { p_lat: lat, p_lng: lng });
}

export async function guardarPushToken(token: string | null): Promise<void> {
  await rpc('guardar_push_token', { p_token: token });
}

export const configurarNotificaciones = (activas: boolean) =>
  rpc<boolean>('configurar_notificaciones', { p_activas: activas });

export const telefonoRegistrado = (telefono: string) =>
  rpc<boolean>('telefono_registrado', { p_telefono: telefono });

export const iniciarPagoPremium = () => invocar<{ url: string }>('flow-checkout');

export async function eliminarCuenta(): Promise<void> {
  await invocar('eliminar-cuenta');
}

// ---------- Tiempo real ----------

// Escucha altas y cambios de alertas. Devuelve la función para dejar de escuchar.
export function escucharReportes(alCambiar: (reporte: Reporte, evento: 'INSERT' | 'UPDATE') => void): () => void {
  const canal = supabase
    .channel('reportes-en-vivo')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reportes' }, payload => {
      alCambiar(aReporte(payload.new), 'INSERT');
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'reportes' }, payload => {
      alCambiar(aReporte(payload.new), 'UPDATE');
    })
    .subscribe();
  return () => {
    supabase.removeChannel(canal);
  };
}
