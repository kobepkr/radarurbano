import React, { useEffect, useState } from 'react';
import { PixelRatio, Platform, StyleSheet, View } from 'react-native';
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

type Props = {
  coordinate: { latitude: number; longitude: number };
  tipo: string;
  outline: string;   // color del borde, para despegar la señal del mapa
  reciente?: boolean; // menos de 30 minutos: se marca con un halo
  falso?: boolean;
  seleccionado?: boolean;
  onPress?: () => void;
};

// Marcador estático con la señal de la categoría. En Android, un marcador con vista propia
// se redibuja en cada cuadro mientras tracksViewChanges esté activo; lo dejamos activo solo
// lo necesario para que la señal (SVG) alcance a pintarse y luego lo apagamos.
function MapMarkerBase({ coordinate, tipo, outline, reciente, falso, seleccionado, onPress }: Props) {
  const [tracking, setTracking] = useState(true);

  useEffect(() => {
    setTracking(true);
    const t = setTimeout(() => setTracking(false), 700);
    return () => clearTimeout(t);
  }, [outline, reciente, falso, seleccionado, tipo]);

  const color = categorias[getTipo(tipo).categoria].color;

  return (
    <Marker
      coordinate={coordinate}
      onPress={onPress}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracking}
      zIndex={seleccionado ? 10 : reciente ? 2 : 1}
      opacity={falso ? 0.45 : 1}
    >
      <View style={styles.box} collapsable={false}>
        {reciente || seleccionado ? (
          <View
            style={[
              styles.halo,
              {
                backgroundColor: color + (seleccionado ? '45' : '30'),
                borderColor: color + (seleccionado ? 'E6' : '99'),
                borderWidth: seleccionado ? 2 : 1.5,
              },
            ]}
          />
        ) : null}
        <CategoryPlate tipo={tipo} size={PLATE} outline={outline} />
      </View>
    </Marker>
  );
}

export default React.memo(MapMarkerBase);

const styles = StyleSheet.create({
  box: { width: MARKER_BOX, height: MARKER_BOX, alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: MARKER_BOX,
    height: MARKER_BOX,
    borderRadius: MARKER_BOX / 2,
  },
});
