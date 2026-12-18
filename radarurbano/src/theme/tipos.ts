import {
  Ambulance, Armchair, Axe, Banknote, BellRing, Bike, Bird, BrickWall, Bug, Building, Building2,
  BusFront, Cable, Car, CarFront, Cat, Cctv, CircleDashed, CloudLightning, CloudRainWind, Construction,
  Dog, Drill, DropletOff, Droplets, Eye, Fence, FireExtinguisher, Flame, FlameKindling, Flashlight,
  Footprints, Gauge, HandFist, HandHeart, Hammer, HeartCrack, HeartPulse, Hospital, House, IdCard,
  LifeBuoy, Lightbulb, LightbulbOff, LucideIcon, MapPin, Megaphone, Moon, Motorbike, Mountain,
  OctagonAlert, PawPrint, Rat, Recycle, Route, School, Shield, ShieldAlert, Signpost, SignalZero,
  Siren, Sofa, Speaker, Sprout, SquareParking, TentTree, TrafficCone, Tornado, Trash2, TreeDeciduous,
  Trees, TriangleAlert, Truck, Volume2, Waves, WifiOff, Wind, Wrench, Zap, ZapOff, AlarmSmoke, Crosshair,
  Camera,
} from 'lucide-react-native';
import { Categoria } from './tokens';

export type TipoInfo = { label: string; categoria: Categoria; Icon: LucideIcon };

// Catálogo único de tipos de reporte: nombre visible, categoría (misma que usa el filtro) e ícono.
export const TIPOS: Record<string, TipoInfo> = {
  // Tránsito
  embotellamiento: { label: 'Embotellamiento', categoria: 'transito', Icon: CarFront },
  choque: { label: 'Choque', categoria: 'transito', Icon: Car },
  semaforoRoto: { label: 'Semáforo roto', categoria: 'transito', Icon: Signpost },
  calleCortada: { label: 'Calle cortada', categoria: 'transito', Icon: Construction },
  accidente: { label: 'Accidente', categoria: 'transito', Icon: Car },
  trafico: { label: 'Tráfico', categoria: 'transito', Icon: CarFront },
  objetoPeligroso: { label: 'Objeto peligroso', categoria: 'transito', Icon: TriangleAlert },
  controlCarabineros: { label: 'Control de Carabineros', categoria: 'transito', Icon: Shield },
  obrasEnVia: { label: 'Obras en la vía', categoria: 'transito', Icon: TrafficCone },
  calleInundada: { label: 'Calle inundada', categoria: 'transito', Icon: Waves },
  manifestacion: { label: 'Manifestación', categoria: 'transito', Icon: Megaphone },
  emergenciaVehicular: { label: 'Emergencia vehicular', categoria: 'transito', Icon: OctagonAlert },
  actividadDeportiva: { label: 'Actividad deportiva', categoria: 'transito', Icon: Bike },
  bache: { label: 'Bache', categoria: 'transito', Icon: CircleDashed },
  reduccionCarril: { label: 'Reducción de carril', categoria: 'transito', Icon: Route },
  carreraIlegal: { label: 'Carrera ilegal', categoria: 'transito', Icon: Gauge },
  semaforoApagado: { label: 'Semáforo apagado', categoria: 'transito', Icon: LightbulbOff },
  barreraPeaje: { label: 'Barrera de peaje', categoria: 'transito', Icon: Fence },
  camionVolcado: { label: 'Camión volcado', categoria: 'transito', Icon: Truck },
  autoPanne: { label: 'Auto en panne', categoria: 'transito', Icon: Wrench },
  gruaEnVia: { label: 'Grúa en la vía', categoria: 'transito', Icon: Truck },
  pasoSinLuz: { label: 'Paso sin luz', categoria: 'transito', Icon: LightbulbOff },
  motoEnVereda: { label: 'Moto en la vereda', categoria: 'transito', Icon: Motorbike },
  autoAltaVelocidad: { label: 'Auto a alta velocidad', categoria: 'transito', Icon: Gauge },

  // Seguridad
  asalto: { label: 'Asalto', categoria: 'seguridad', Icon: HandFist },
  actitudSospechosa: { label: 'Actitud sospechosa', categoria: 'seguridad', Icon: Eye },
  balacera: { label: 'Balacera', categoria: 'seguridad', Icon: Crosshair },
  delito: { label: 'Delito', categoria: 'seguridad', Icon: ShieldAlert },
  carabinerosLugar: { label: 'Carabineros en el lugar', categoria: 'seguridad', Icon: Shield },
  patrulla: { label: 'Patrulla', categoria: 'seguridad', Icon: Siren },
  camaraSeguridad: { label: 'Cámara de seguridad', categoria: 'seguridad', Icon: Cctv },
  zonaOscura: { label: 'Zona oscura', categoria: 'seguridad', Icon: Moon },
  casaAbandonada: { label: 'Casa abandonada', categoria: 'seguridad', Icon: House },
  alarmaVecinal: { label: 'Alarma vecinal', categoria: 'seguridad', Icon: BellRing },
  intentoRobo: { label: 'Intento de robo', categoria: 'seguridad', Icon: ShieldAlert },
  personaMerodeando: { label: 'Persona merodeando', categoria: 'seguridad', Icon: Flashlight },
  autoRobado: { label: 'Auto robado', categoria: 'seguridad', Icon: CarFront },
  camaraFalsa: { label: 'Cámara falsa', categoria: 'seguridad', Icon: Camera },
  carabineroBici: { label: 'Carabinero en bicicleta', categoria: 'seguridad', Icon: Bike },
  controlIdentidad: { label: 'Control de identidad', categoria: 'seguridad', Icon: IdCard },
  ocupacionIlegal: { label: 'Ocupación ilegal', categoria: 'seguridad', Icon: Building2 },
  gritosCalle: { label: 'Gritos en la calle', categoria: 'seguridad', Icon: Volume2 },

  // Emergencias
  incendio: { label: 'Incendio', categoria: 'emergencias', Icon: Flame },
  inundacion: { label: 'Inundación', categoria: 'emergencias', Icon: Waves },
  clima: { label: 'Fenómeno climático', categoria: 'emergencias', Icon: CloudLightning },
  accidenteGrave: { label: 'Accidente grave', categoria: 'emergencias', Icon: Ambulance },
  bomberosLugar: { label: 'Bomberos en el lugar', categoria: 'emergencias', Icon: FireExtinguisher },
  personaHerida: { label: 'Persona herida', categoria: 'emergencias', Icon: HeartPulse },
  rescate: { label: 'Rescate', categoria: 'emergencias', Icon: LifeBuoy },
  fenomenoClimatico: { label: 'Fenómeno climático severo', categoria: 'emergencias', Icon: CloudRainWind },
  cortoCircuito: { label: 'Cortocircuito', categoria: 'emergencias', Icon: Zap },
  derrumbe: { label: 'Derrumbe', categoria: 'emergencias', Icon: Mountain },
  alertaSeguridad: { label: 'Alerta de seguridad', categoria: 'emergencias', Icon: Siren },
  ambulanciaLugar: { label: 'Ambulancia en el lugar', categoria: 'emergencias', Icon: Ambulance },
  rescateAcuatico: { label: 'Rescate acuático', categoria: 'emergencias', Icon: LifeBuoy },
  rescateAltura: { label: 'Rescate en altura', categoria: 'emergencias', Icon: Building },
  fugaGas: { label: 'Fuga de gas', categoria: 'emergencias', Icon: Wind },
  derrumbeParcial: { label: 'Derrumbe parcial', categoria: 'emergencias', Icon: BrickWall },
  tornado: { label: 'Tornado', categoria: 'emergencias', Icon: Tornado },
  incendioForestal: { label: 'Incendio forestal', categoria: 'emergencias', Icon: FlameKindling },
  alarmaIncendio: { label: 'Alarma de incendio', categoria: 'emergencias', Icon: AlarmSmoke },

  // Comunidad
  corteLuz: { label: 'Corte de luz', categoria: 'comunidad', Icon: ZapOff },
  corteAgua: { label: 'Corte de agua', categoria: 'comunidad', Icon: DropletOff },
  escombros: { label: 'Escombros', categoria: 'comunidad', Icon: BrickWall },
  maleza: { label: 'Maleza', categoria: 'comunidad', Icon: Sprout },
  perrosCallejeros: { label: 'Perros callejeros', categoria: 'comunidad', Icon: Dog },
  veredaMala: { label: 'Vereda en mal estado', categoria: 'comunidad', Icon: Footprints },
  mueblesAbandonados: { label: 'Muebles abandonados', categoria: 'comunidad', Icon: Sofa },
  autoAbandonado: { label: 'Auto abandonado', categoria: 'comunidad', Icon: Car },
  arbolCaido: { label: 'Árbol caído', categoria: 'comunidad', Icon: TreeDeciduous },
  cableCaido: { label: 'Cable caído', categoria: 'comunidad', Icon: Cable },
  zonaEscolar: { label: 'Zona escolar', categoria: 'comunidad', Icon: School },
  basuraIlegal: { label: 'Basura ilegal', categoria: 'comunidad', Icon: Trash2 },
  escombrosVereda: { label: 'Escombros en la vereda', categoria: 'comunidad', Icon: BrickWall },
  plagas: { label: 'Plagas', categoria: 'comunidad', Icon: Rat },
  perroAbandonado: { label: 'Perro abandonado', categoria: 'comunidad', Icon: Dog },
  gatoCallejero: { label: 'Gato callejero', categoria: 'comunidad', Icon: Cat },
  mosquitos: { label: 'Mosquitos', categoria: 'comunidad', Icon: Bug },
  ruidoConstruccion: { label: 'Ruido de construcción', categoria: 'comunidad', Icon: Drill },
  musicaAlta: { label: 'Música alta', categoria: 'comunidad', Icon: Speaker },
  mueblesCalle: { label: 'Muebles en la calle', categoria: 'comunidad', Icon: Armchair },
  senalCaida: { label: 'Señal caída', categoria: 'comunidad', Icon: Signpost },

  // Mascotas (premium)
  perroPerdido: { label: 'Perro perdido', categoria: 'mascotas', Icon: Dog },
  gatoPerdido: { label: 'Gato perdido', categoria: 'mascotas', Icon: Cat },
  mascotaEncontrada: { label: 'Mascota encontrada', categoria: 'mascotas', Icon: PawPrint },
  mascotaAdopcion: { label: 'Mascota en adopción', categoria: 'mascotas', Icon: HandHeart },
  animalAtropellado: { label: 'Animal atropellado', categoria: 'mascotas', Icon: HeartCrack },
  animalAgresivo: { label: 'Animal agresivo', categoria: 'mascotas', Icon: TriangleAlert },
  gatoHerido: { label: 'Gato herido', categoria: 'mascotas', Icon: Cat },
  aveHerida: { label: 'Ave herida', categoria: 'mascotas', Icon: Bird },
  perroEnCelo: { label: 'Perro en celo', categoria: 'mascotas', Icon: Dog },
  refugioAnimales: { label: 'Refugio de animales', categoria: 'mascotas', Icon: House },

  // Medio ambiente (premium)
  arbolDerribado: { label: 'Árbol derribado', categoria: 'ambiente', Icon: TreeDeciduous },
  basuraParque: { label: 'Basura en parque', categoria: 'ambiente', Icon: Trash2 },
  quemaBasura: { label: 'Quema de basura', categoria: 'ambiente', Icon: Flame },
  aguaEstancada: { label: 'Agua estancada', categoria: 'ambiente', Icon: Droplets },
  olorQuimico: { label: 'Olor químico', categoria: 'ambiente', Icon: Wind },
  talaIlegal: { label: 'Tala ilegal', categoria: 'ambiente', Icon: Axe },
  puntoReciclaje: { label: 'Punto de reciclaje', categoria: 'ambiente', Icon: Recycle },
  arbolEnRiesgo: { label: 'Árbol en riesgo', categoria: 'ambiente', Icon: Trees },
  areaProtegida: { label: 'Área protegida', categoria: 'ambiente', Icon: TentTree },

  // Servicios (premium)
  internetCaido: { label: 'Internet caído', categoria: 'servicios', Icon: WifiOff },
  senalCelular: { label: 'Sin señal celular', categoria: 'servicios', Icon: SignalZero },
  centroSalud: { label: 'Centro de salud', categoria: 'servicios', Icon: Hospital },
  colegio: { label: 'Colegio', categoria: 'servicios', Icon: School },
  transportePublico: { label: 'Transporte público', categoria: 'servicios', Icon: BusFront },
  estacionamiento: { label: 'Estacionamiento', categoria: 'servicios', Icon: SquareParking },
  posteDanado: { label: 'Poste dañado', categoria: 'servicios', Icon: Lightbulb },
  aguaPotable: { label: 'Agua potable', categoria: 'servicios', Icon: Droplets },
  bancoCajero: { label: 'Banco o cajero', categoria: 'servicios', Icon: Banknote },

  // Urbanismo
  construccion: { label: 'Construcción', categoria: 'urbanismo', Icon: Hammer },
  cierreCalle: { label: 'Cierre de calle', categoria: 'urbanismo', Icon: Construction },
  nuevoPavimento: { label: 'Pavimento nuevo', categoria: 'urbanismo', Icon: Route },
  veredaNueva: { label: 'Vereda nueva', categoria: 'urbanismo', Icon: Footprints },
  areaVerdeNueva: { label: 'Área verde nueva', categoria: 'urbanismo', Icon: Trees },
  ciclovia: { label: 'Ciclovía', categoria: 'urbanismo', Icon: Bike },
  edificioConstruccion: { label: 'Edificio en construcción', categoria: 'urbanismo', Icon: Building2 },
};

export const getTipo = (tipo: string): TipoInfo =>
  TIPOS[tipo] || { label: tipo || 'Reporte', categoria: 'comunidad', Icon: MapPin };

// Grupos del menú "Nuevo reporte", en el mismo orden que la app tenía.
export const GRUPOS_REPORTE: { key: string; label: string; categoria: Categoria; premium?: boolean; tipos: string[] }[] = [
  {
    key: 'transito', label: 'Tránsito', categoria: 'transito',
    tipos: ['embotellamiento', 'choque', 'semaforoRoto', 'calleCortada', 'objetoPeligroso', 'controlCarabineros',
      'obrasEnVia', 'calleInundada', 'manifestacion', 'emergenciaVehicular', 'actividadDeportiva', 'bache'],
  },
  {
    key: 'seguridad', label: 'Seguridad', categoria: 'seguridad',
    tipos: ['asalto', 'actitudSospechosa', 'balacera', 'carabinerosLugar', 'patrulla', 'camaraSeguridad', 'zonaOscura', 'casaAbandonada'],
  },
  {
    key: 'emergencias', label: 'Emergencias', categoria: 'emergencias',
    tipos: ['incendio', 'inundacion', 'accidenteGrave', 'bomberosLugar', 'personaHerida', 'rescate',
      'fenomenoClimatico', 'cortoCircuito', 'derrumbe', 'alertaSeguridad'],
  },
  {
    key: 'comunidad', label: 'Comunidad', categoria: 'comunidad',
    tipos: ['corteLuz', 'corteAgua', 'escombros', 'maleza', 'perrosCallejeros', 'veredaMala', 'mueblesAbandonados',
      'autoAbandonado', 'arbolCaido', 'cableCaido', 'zonaEscolar'],
  },
  { key: 'mascotas', label: 'Mascotas', categoria: 'mascotas', premium: true, tipos: ['perroPerdido', 'gatoPerdido', 'animalAgresivo'] },
  { key: 'ambiente', label: 'Medio ambiente', categoria: 'ambiente', premium: true, tipos: ['fugaGas', 'incendioForestal', 'talaIlegal'] },
  { key: 'servicios', label: 'Servicios', categoria: 'servicios', premium: true, tipos: ['internetCaido', 'posteDanado', 'transportePublico'] },
];

// Filtros del listado (chips). Los tres últimos solo para premium, como antes.
export const FILTROS_CATEGORIA: { key: string; label: string; premium?: boolean }[] = [
  { key: 'todos', label: 'Todo' },
  { key: 'transito', label: 'Tránsito' },
  { key: 'seguridad', label: 'Seguridad' },
  { key: 'emergencias', label: 'Emergencias' },
  { key: 'comunidad', label: 'Comunidad' },
  { key: 'mascotas', label: 'Mascotas', premium: true },
  { key: 'ambiente', label: 'Ambiente', premium: true },
  { key: 'servicios', label: 'Servicios', premium: true },
];
