import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Car, Hammer, House, PawPrint, Shield, Siren, Trees, Wrench, LucideIcon } from 'lucide-react-native';
import { categorias, Categoria, PlateShape } from '../../theme/tokens';
import { getTipo } from '../../theme/tipos';

const CATEGORY_ICON: Record<Categoria, LucideIcon> = {
  transito: Car,
  seguridad: Shield,
  emergencias: Siren,
  comunidad: House,
  mascotas: PawPrint,
  ambiente: Trees,
  servicios: Wrench,
  urbanismo: Hammer,
};

// Proporción del ícono dentro de cada forma (el rombo y el escudo tienen menos área útil).
const ICON_RATIO: Record<PlateShape, number> = { diamond: 0.4, shield: 0.42, circle: 0.5, square: 0.5 };

function Shape({ shape, fill, stroke, strokeWidth }: { shape: PlateShape; fill: string; stroke: string; strokeWidth: number }) {
  switch (shape) {
    case 'diamond':
      return <Path d="M12 1.8 L22.2 12 L12 22.2 L1.8 12 Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
    case 'shield':
      return (
        <Path
          d="M12 1.9 L20.5 5 V11.3 C20.5 16.4 16.9 20.5 12 22.1 C7.1 20.5 3.5 16.4 3.5 11.3 V5 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    case 'circle':
      return <Circle cx={12} cy={12} r={10.4} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
    default:
      return <Rect x={2.2} y={2.2} width={19.6} height={19.6} rx={5} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
  }
}

type Props = {
  tipo?: string;
  categoria?: Categoria;
  size?: number;
  outline?: string; // anillo exterior, para separar el marcador del mapa
  showIcon?: boolean;
};

// Señal de categoría: forma + color de la señalética vial, con el ícono del tipo de reporte.
export function CategoryPlate({ tipo, categoria, size = 36, outline, showIcon = true }: Props) {
  const info = tipo ? getTipo(tipo) : null;
  const catKey: Categoria = categoria ?? info?.categoria ?? 'comunidad';
  const cat = categorias[catKey];
  const Icon = info?.Icon ?? CATEGORY_ICON[catKey];
  const iconSize = Math.round(size * ICON_RATIO[cat.shape]);
  const lift = cat.shape === 'shield' ? -size * 0.03 : 0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute' }}>
        {outline ? <Shape shape={cat.shape} fill={outline} stroke={outline} strokeWidth={3.4} /> : null}
        <Shape shape={cat.shape} fill={cat.color} stroke={cat.color} strokeWidth={1.2} />
      </Svg>
      {showIcon ? (
        <View style={{ transform: [{ translateY: lift }] }}>
          <Icon size={iconSize} color={cat.on} strokeWidth={2.4} />
        </View>
      ) : null}
    </View>
  );
}
