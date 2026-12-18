import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, PixelRatio, Platform, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { CategoryPlate } from './ui/CategoryPlate';
import { getTipo } from '../theme/tipos';
import { categorias } from '../theme/tokens';

// En Android, react-native-maps 1.20 (con la arquitectura nueva) convierte el marcador en una
// imagen fija de 100 × 100 píxeles físicos: lo que se salga de ahí se recorta y el centro de esa
// imagen es el que cae en la coordenada. Por eso la caja mide exactamente 100 px en cualquier
// densidad de pantalla y todo va centrado dentro de ella.
export const MARKER_BOX = Platform.OS === 'android' ? Math.floor(100 / PixelRatio.get()) : 48;
const PLATE = Math.round(MARKER_BOX * 0.72);
const CICLO_MS = 1800;

type Props = {
  coordinate: { latitude: number; longitude: number };
  tipo: string;
  outline: string;     // color del borde, para despegar la señal del mapa
  pulso?: boolean;     // ping de radar animado en el color de la categoría
  atenuado?: boolean;  // fuera del filtro de categoría activo
  falso?: boolean;
  seleccionado?: boolean;
  zIndex?: number;
  onPress?: () => void;
};

// Onda que nace en el borde de la señal y se expande hasta el borde de la caja mientras se desvanece.
function Onda({ valor, color }: { valor: Animated.Value; color: string }) {
  return (
    <Animated.View
      style={[
        styles.anillo,
        {
          borderColor: color,
          backgroundColor: color + '33',
          opacity: valor.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.85, 0] }),
          transform: [{ scale: valor.interpolate({ inputRange: [0, 1], outputRange: [PLATE / MARKER_BOX, 1] }) }],
        },
      ]}
    />
  );
}

function MapMarkerBase({ coordinate, tipo, outline, pulso, atenuado, falso, seleccionado, zIndex, onPress }: Props) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [tracking, setTracking] = useState(true);
  const onda1 = useRef(new Animated.Value(0)).current;
  const onda2 = useRef(new Animated.Value(0)).current;
  const animando = !!pulso && !reduceMotion;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  // Dos ondas desfasadas medio ciclo, como el barrido de un radar.
  useEffect(() => {
    if (!animando) return;
    const ciclo = (v: Animated.Value) =>
      Animated.loop(Animated.timing(v, { toValue: 1, duration: CICLO_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    const a = ciclo(onda1);
    const b = Animated.sequence([Animated.delay(CICLO_MS / 2), ciclo(onda2)]);
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
      onda1.setValue(0);
      onda2.setValue(0);
    };
  }, [animando, onda1, onda2]);

  // Un marcador con vista propia se vuelve a dibujar como imagen mientras tracksViewChanges esté
  // activo. Con pulso tiene que seguir activo; sin pulso, solo lo justo para que la señal se pinte.
  useEffect(() => {
    setTracking(true);
    if (animando) return;
    const t = setTimeout(() => setTracking(false), 700);
    return () => clearTimeout(t);
  }, [animando, outline, falso, atenuado, seleccionado, tipo]);

  const color = categorias[getTipo(tipo).categoria].color;
  const haloFijo = seleccionado || (!!pulso && reduceMotion);

  return (
    <Marker
      coordinate={coordinate}
      onPress={onPress}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracking}
      zIndex={zIndex}
      opacity={atenuado ? 0.35 : falso ? 0.45 : 1}
    >
      <View style={styles.box} collapsable={false}>
        {haloFijo ? (
          <View
            style={[
              styles.anillo,
              {
                backgroundColor: color + (seleccionado ? '45' : '30'),
                borderColor: color + (seleccionado ? 'E6' : '99'),
                borderWidth: seleccionado ? 2 : 1.5,
              },
            ]}
          />
        ) : null}
        {animando ? (
          <>
            <Onda valor={onda1} color={color} />
            <Onda valor={onda2} color={color} />
          </>
        ) : null}
        <CategoryPlate tipo={tipo} size={PLATE} outline={outline} />
      </View>
    </Marker>
  );
}

export default React.memo(MapMarkerBase);

const styles = StyleSheet.create({
  box: { width: MARKER_BOX, height: MARKER_BOX, alignItems: 'center', justifyContent: 'center' },
  anillo: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: MARKER_BOX,
    height: MARKER_BOX,
    borderRadius: MARKER_BOX / 2,
    borderWidth: 2,
  },
});
