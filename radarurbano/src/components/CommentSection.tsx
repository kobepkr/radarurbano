import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import axios from 'axios';
import { SendHorizontal } from 'lucide-react-native';
import { Txt } from './ui/Txt';
import { Avatar } from './ui/primitives';
import { useTheme } from '../theme/ThemeContext';
import { estadoColors, fonts, radius } from '../theme/tokens';

const API_URL = 'https://radarurbano-1.onrender.com/api';

interface Comentario {
  _id?: string;
  usuarioId: string;
  nombre: string;
  texto: string;
  createdAt: string;
}

interface CommentSectionProps {
  reporteId: string;
  esPremium: boolean;
  token: string;
  onComentarioAgregado?: () => void;
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  reporteId,
  token,
  onComentarioAgregado,
}) => {
  const { c } = useTheme();
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [nuevoComentario, setNuevoComentario] = useState('');
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const cargarComentarios = async () => {
    try {
      const response = await axios.get(`${API_URL}/reportes/${reporteId}/comentarios`);
      setComentarios(response.data.comentarios || []);
    } catch (e) {
      console.error('Error cargando comentarios:', e);
    } finally {
      setLoading(false);
    }
  };

  const enviarComentario = async () => {
    if (!nuevoComentario.trim()) return;

    setEnviando(true);
    setError('');
    try {
      const response = await axios.post(
        `${API_URL}/reportes/${reporteId}/comentarios`,
        { texto: nuevoComentario.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setNuevoComentario('');
        await cargarComentarios();
        if (onComentarioAgregado) onComentarioAgregado();
      }
    } catch (e: any) {
      setError(e.response?.data?.error || 'No se pudo publicar el comentario. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  useEffect(() => {
    cargarComentarios();
  }, [reporteId]);

  const formatFecha = (fecha: string) => {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const puedeEnviar = !!nuevoComentario.trim() && !enviando;

  return (
    <View>
      {loading ? (
        <View style={styles.cargando}>
          <ActivityIndicator color={c.muted} />
        </View>
      ) : comentarios.length === 0 ? (
        <Txt v="small" color={c.muted} style={styles.vacio}>
          Nadie ha comentado todavía. Si sabes algo más de lo que está pasando, cuéntalo aquí.
        </Txt>
      ) : (
        comentarios.map((comentario, index) => (
          <View
            key={comentario._id || index}
            style={[styles.comentario, index < comentarios.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
          >
            <Avatar nombre={comentario.nombre} size={32} />
            <View style={{ flex: 1 }}>
              <View style={styles.cabecera}>
                <Txt v="smallStrong" numberOfLines={1} style={{ flexShrink: 1 }}>{comentario.nombre}</Txt>
                <Txt v="caption" color={c.faint}>{formatFecha(comentario.createdAt)}</Txt>
              </View>
              <Txt v="body" style={{ marginTop: 2 }}>{comentario.texto}</Txt>
            </View>
          </View>
        ))
      )}

      <View style={[styles.entrada, { backgroundColor: c.raised }]}>
        <TextInput
          style={[styles.input, { color: c.text }]}
          placeholder="Escribe un comentario"
          placeholderTextColor={c.faint}
          selectionColor={c.text}
          value={nuevoComentario}
          onChangeText={setNuevoComentario}
          multiline
          maxLength={300}
          accessibilityLabel="Comentario"
        />
        <Pressable
          onPress={enviarComentario}
          disabled={!puedeEnviar}
          accessibilityRole="button"
          accessibilityLabel="Publicar comentario"
          style={({ pressed }) => [
            styles.enviar,
            { backgroundColor: c.primary, opacity: !puedeEnviar ? 0.35 : pressed ? 0.8 : 1 },
          ]}
        >
          {enviando ? <ActivityIndicator size="small" color={c.onPrimary} /> : <SendHorizontal size={18} color={c.onPrimary} strokeWidth={2.4} />}
        </Pressable>
      </View>
      {error ? <Txt v="small" color={estadoColors.falso} style={{ marginTop: 8 }}>{error}</Txt> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  cargando: { paddingVertical: 24, alignItems: 'center' },
  vacio: { paddingVertical: 16 },
  comentario: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  entrada: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 12,
    borderRadius: radius.control + 8,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    maxHeight: 110,
    paddingVertical: 8,
  },
  enviar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
