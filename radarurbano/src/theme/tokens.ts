// Sistema de diseño de Radar Urbano.
// Idea: la señalética vial chilena. Cada categoría tiene la forma y el color de una señal
// (advertencia = rombo amarillo, emergencia = círculo rojo, seguridad = escudo azul,
// comunidad = cuadrado informativo). El color se reserva para significado: categorías y
// estado de confianza de una alerta. La interfaz base es neutra (asfalto de noche, papel de día).

export type Palette = {
  bg: string;        // fondo de pantallas
  surface: string;   // hojas, tarjetas, menús
  raised: string;    // campos, controles sobre surface
  line: string;      // divisores y bordes
  text: string;
  muted: string;     // texto secundario (contraste AA)
  faint: string;     // texto auxiliar, nunca información esencial
  primary: string;   // botón principal: invertido respecto del fondo
  onPrimary: string;
  scrim: string;     // velo detrás de hojas modales
  mapOutline: string;// borde de los marcadores sobre el mapa
};

export const palettes: { dark: Palette; light: Palette } = {
  dark: {
    bg: '#0E1620',
    surface: '#15202B',
    raised: '#1D2A37',
    line: '#2A3949',
    text: '#EEF2F6',
    muted: '#9AA8B6',
    faint: '#6B7C8D',
    primary: '#EEF2F6',
    onPrimary: '#0E1620',
    scrim: 'rgba(3, 7, 12, 0.62)',
    mapOutline: '#0E1620',
  },
  light: {
    bg: '#F1F3F5',
    surface: '#FFFFFF',
    raised: '#E9EDF1',
    line: '#D9DFE5',
    text: '#0E1620',
    muted: '#526172',
    faint: '#8696A6',
    primary: '#0E1620',
    onPrimary: '#FFFFFF',
    scrim: 'rgba(14, 22, 32, 0.42)',
    mapOutline: '#FFFFFF',
  },
};

// Estado de confianza de una alerta.
export const estadoColors = {
  confirmado: '#1FA971',
  falso: '#E5484D',
};

export const premiumColor = '#D6A21E';

export type Categoria =
  | 'transito'
  | 'seguridad'
  | 'emergencias'
  | 'comunidad'
  | 'mascotas'
  | 'ambiente'
  | 'servicios'
  | 'urbanismo';

export type PlateShape = 'diamond' | 'circle' | 'shield' | 'square';

export const categorias: Record<Categoria, { label: string; color: string; on: string; shape: PlateShape }> = {
  transito: { label: 'Tránsito', color: '#F2B200', on: '#1B1500', shape: 'diamond' },
  seguridad: { label: 'Seguridad', color: '#3561D8', on: '#FFFFFF', shape: 'shield' },
  emergencias: { label: 'Emergencias', color: '#E2383F', on: '#FFFFFF', shape: 'circle' },
  comunidad: { label: 'Comunidad', color: '#14899B', on: '#FFFFFF', shape: 'square' },
  mascotas: { label: 'Mascotas', color: '#B85C9E', on: '#FFFFFF', shape: 'square' },
  ambiente: { label: 'Medio ambiente', color: '#5E8C2F', on: '#FFFFFF', shape: 'square' },
  servicios: { label: 'Servicios', color: '#7357D6', on: '#FFFFFF', shape: 'square' },
  urbanismo: { label: 'Urbanismo', color: '#8B6B4A', on: '#FFFFFF', shape: 'square' },
};

// Overpass: tipografía derivada de Highway Gothic, la letra de la señalética vial.
export const fonts = {
  regular: 'Overpass_400Regular',
  semibold: 'Overpass_600SemiBold',
  bold: 'Overpass_700Bold',
  extrabold: 'Overpass_800ExtraBold',
};

// Escala tipográfica clásica (Bringhurst): 12 · 14 · 16 · 18 · 21 · 24 · 36.
export const type = {
  display: { fontFamily: fonts.extrabold, fontSize: 36, lineHeight: 42, letterSpacing: -0.6 },
  title1: { fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  title2: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.2 },
  title3: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
} as const;

export type TypeVariant = keyof typeof type;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 };

// Radios por jerarquía: hoja > mosaico > control > chip.
export const radius = { sheet: 22, tile: 16, control: 14, chip: 999 };
