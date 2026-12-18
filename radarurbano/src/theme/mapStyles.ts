// Estilos de Google Maps: mapa base apagado para que las señales de incidentes sean lo que resalta.
// Se ocultan los puntos de interés comerciales; se mantienen calles, parques, agua y transporte.

export const mapStyleDark = [
  { elementType: 'geometry', stylers: [{ color: '#121C27' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7D8FA1' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#121C27' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#2A3949' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#B4C2CF' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ visibility: 'on' }, { color: '#15281F' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1F2D3B' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#121C27' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#8A9BAB' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2B3C4E' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#B4C2CF' }] },
  { featureType: 'transit', stylers: [{ visibility: 'simplified' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#1A2734' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0A121A' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3D4F61' }] },
];

export const mapStyleLight = [
  { elementType: 'geometry', stylers: [{ color: '#EEF1F4' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#5F6E7D' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#EEF1F4' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#3C4A58' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ visibility: 'on' }, { color: '#DCE8DF' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#6F7D8B' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#DDE3EA' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#C9D1DA' }] },
  { featureType: 'transit', stylers: [{ visibility: 'simplified' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#CDDAE5' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#8496A8' }] },
];
