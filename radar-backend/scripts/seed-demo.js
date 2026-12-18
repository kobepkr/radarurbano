/**
 * Alertas de ejemplo para probar la app con datos.
 *
 * Inserta directo en la colección `reportes` (sin pasar por la API), así que NO envía
 * notificaciones push ni eventos en tiempo real: en la app hay que tocar "Actualizar".
 * Todas quedan marcadas (seedDemo: true + un autor ficticio fijo) para borrarlas después.
 *
 * Uso (PowerShell, desde radar-backend, después de `npm.cmd install`):
 *   $env:MONGO_URI = "<tu cadena de conexión>"
 *   node scripts/seed-demo.js --simular                       # muestra lo que haría, sin conectarse
 *   node scripts/seed-demo.js --lat -33.4378 --lng -70.6504   # inserta alrededor de ese punto
 *   node scripts/seed-demo.js --borrar                        # elimina todas las alertas de ejemplo
 *
 * Opciones: --lat, --lng (centro; por defecto Plaza de Armas, Santiago), --radio <km> (3),
 *           --cantidad <n> (todas las plantillas, 38), --dias <n> (días visibles, 7).
 * También lee MONGO_URI desde un archivo .env en radar-backend, si existe.
 */

const args = process.argv.slice(2);
const flag = name => args.includes(`--${name}`);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? Number(args[i + 1]) : def;
};

const SIMULAR = flag('simular');
const BORRAR = flag('borrar');
const CENTRO = { lat: opt('lat', -33.4378), lng: opt('lng', -70.6504) };
const RADIO_KM = opt('radio', 3);
const DIAS = opt('dias', 7);

// Autor ficticio fijo ("demo-seed" en hexadecimal) para identificar y borrar los datos de ejemplo.
const DEMO_ID_HEX = '64656d6f2d73656564000001';

// tipo, categoría (igual que categoriaMap del backend) y descripción (null = la automática de la app).
const PLANTILLAS = [
  ['choque', 'transito', 'Choque entre dos autos en la esquina. Hay una pista cortada, pasen con cuidado.'],
  ['embotellamiento', 'transito', 'Taco largo desde hace media hora, avanza muy lento hacia el centro.'],
  ['semaforoRoto', 'transito', 'Semáforo pegado en rojo en las cuatro direcciones.'],
  ['calleCortada', 'transito', null],
  ['obrasEnVia', 'transito', 'Trabajos en la calzada, queda una sola pista habilitada.'],
  ['controlCarabineros', 'transito', null],
  ['bache', 'transito', 'Hoyo grande en la pista derecha, ya reventó un neumático.'],
  ['calleInundada', 'transito', 'Se tapó un sumidero y el agua cubre media calzada.'],
  ['objetoPeligroso', 'transito', 'Hay un neumático botado en medio de la pista.'],
  ['manifestacion', 'transito', null],
  ['actitudSospechosa', 'seguridad', 'Dos personas revisando autos estacionados, uno por uno.'],
  ['asalto', 'seguridad', 'Asaltaron a una persona en el paradero; el tipo arrancó en bicicleta.'],
  ['carabinerosLugar', 'seguridad', null],
  ['zonaOscura', 'seguridad', 'Tres postes apagados seguidos, la cuadra queda completamente a oscuras.'],
  ['patrulla', 'seguridad', null],
  ['casaAbandonada', 'seguridad', 'Casa desocupada hace meses; de noche se ve gente entrando.'],
  ['camaraSeguridad', 'seguridad', null],
  ['incendio', 'emergencias', 'Sale mucho humo negro de una bodega. Ya llamaron a Bomberos.'],
  ['bomberosLugar', 'emergencias', null],
  ['personaHerida', 'emergencias', 'Ciclista en el suelo después de una caída, ya llamaron a la ambulancia.'],
  ['cortoCircuito', 'emergencias', 'Chispas en el transformador del poste; se cortó la luz en parte de la cuadra.'],
  ['alertaSeguridad', 'emergencias', null],
  ['accidenteGrave', 'emergencias', 'Auto volcado en la intersección. Hay ambulancia en el lugar.'],
  ['corteLuz', 'comunidad', 'Sin luz en todo el pasaje desde temprano.'],
  ['corteAgua', 'comunidad', 'Sin agua en la villa desde la mañana.'],
  ['arbolCaido', 'comunidad', 'Rama grande caída sobre la vereda, hay que bajar a la calle para pasar.'],
  ['cableCaido', 'comunidad', 'Cable colgando bajo, a la altura de la cabeza. No lo toquen.'],
  ['escombros', 'comunidad', null],
  ['perrosCallejeros', 'comunidad', 'Grupo de perros en la plaza persiguiendo a los ciclistas.'],
  ['veredaMala', 'comunidad', 'Vereda levantada por las raíces, peligrosa para adultos mayores y coches.'],
  ['mueblesAbandonados', 'comunidad', null],
  ['zonaEscolar', 'comunidad', null],
  ['perroPerdido', 'mascotas', 'Se perdió un quiltro café con collar rojo. Responde a "Rocky".'],
  ['gatoPerdido', 'mascotas', 'Gata negra con una mancha blanca en el pecho; salió anoche y no ha vuelto.'],
  ['transportePublico', 'servicios', 'El recorrido no está pasando, llevamos 40 minutos esperando en el paradero.'],
  ['internetCaido', 'servicios', 'Sin internet en todo el edificio desde la mañana.'],
  ['posteDanado', 'servicios', null],
  ['quemaBasura', 'ambiente', 'Están quemando basura en el sitio eriazo; el humo llega a las casas.'],
];

// Nombres ficticios.
const NOMBRES = [
  'Camila R.', 'Diego M.', 'Valentina S.', 'Matías G.', 'Fernanda P.', 'Benjamín T.',
  'Javiera L.', 'Tomás A.', 'Catalina V.', 'Sebastián C.', 'Antonia F.', 'Nicolás H.',
];

const COMENTARIOS = [
  'Confirmo, acabo de pasar y sigue igual.',
  'Gracias por avisar, me fui por otra calle.',
  '¿Alguien sabe si ya lo solucionaron?',
  'Sigue pasando, tengan cuidado.',
  'Recién lo vi, es justo en la esquina.',
  'Ya avisé a la municipalidad.',
  'Ahora está un poco más despejado.',
  'Lo mismo por mi cuadra.',
];

// Generador pseudoaleatorio con semilla, para que cada ejecución produzca los mismos datos.
let semilla = 20261218;
const azar = () => {
  semilla = (semilla * 1664525 + 1013904223) % 4294967296;
  return semilla / 4294967296;
};
const entre = (min, max) => Math.floor(min + azar() * (max - min + 1));
const elegir = lista => lista[Math.floor(azar() * lista.length)];

// Punto aleatorio uniforme dentro de un círculo de RADIO_KM alrededor del centro.
const puntoCercano = () => {
  const r = RADIO_KM * Math.sqrt(azar());
  const ang = azar() * 2 * Math.PI;
  const dLat = (r * Math.cos(ang)) / 111.32;
  const dLng = (r * Math.sin(ang)) / (111.32 * Math.cos((CENTRO.lat * Math.PI) / 180));
  return [Number((CENTRO.lng + dLng).toFixed(6)), Number((CENTRO.lat + dLat).toFixed(6))];
};

function generar(toId) {
  const ahora = Date.now();
  const cantidad = opt('cantidad', PLANTILLAS.length);
  const docs = [];

  for (let i = 0; i < cantidad; i++) {
    const [tipo, categoria, texto] = PLANTILLAS[i % PLANTILLAS.length];
    // Las primeras 6 son de los últimos 30 minutos (se ven con halo en el mapa); el resto, de las últimas 20 horas.
    const minutos = i < 6 ? entre(1, 28) : entre(35, 20 * 60);
    const creado = new Date(ahora - minutos * 60000);
    const confirmaciones = azar() < 0.45 ? entre(3, 12) : entre(0, 2);
    const reportesFalsos = azar() < 0.2 ? entre(1, 2) : 0; // con 3 el backend la archiva

    const comentarios = [];
    if (azar() < 0.35) {
      const n = entre(1, 3);
      for (let k = 0; k < n; k++) {
        comentarios.push({
          _id: toId(),
          usuarioId: toId(DEMO_ID_HEX),
          nombre: elegir(NOMBRES),
          texto: elegir(COMENTARIOS),
          createdAt: new Date(creado.getTime() + entre(1, Math.max(2, minutos - 1)) * 60000),
        });
      }
    }

    const descripcion = texto ?? `Reporte de ${tipo}`;
    if (descripcion.length > 200) throw new Error(`Descripción demasiado larga en ${tipo}`);

    docs.push({
      categoria,
      tipo,
      descripcion,
      ubicacion: { type: 'Point', coordinates: puntoCercano() },
      estado: confirmaciones >= 3 ? 'confirmado' : 'no_confirmado',
      confirmaciones,
      reportesFalsos,
      creadoPor: toId(DEMO_ID_HEX),
      creadoPorNombre: elegir(NOMBRES),
      imagenUrl: null,
      confirmadoPor: [],
      expiraEn: new Date(ahora + DIAS * 24 * 3600000),
      archivado: false,
      reacciones: {
        like: azar() < 0.5 ? entre(1, 9) : 0,
        urgente: azar() < 0.3 ? entre(1, 5) : 0,
        peligro: azar() < 0.25 ? entre(1, 4) : 0,
      },
      comentarios,
      seedDemo: true,
      createdAt: creado,
      updatedAt: creado,
      __v: 0,
    });
  }
  return docs;
}

async function main() {
  if (SIMULAR) {
    let n = 0;
    const docs = generar(hex => hex ?? `simulado-${++n}`);
    console.log(`Simulación: se insertarían ${docs.length} alertas alrededor de ${CENTRO.lat}, ${CENTRO.lng} (radio ${RADIO_KM} km), visibles ${DIAS} días.\n`);
    for (const d of docs) {
      const min = Math.round((Date.now() - d.createdAt.getTime()) / 60000);
      console.log(
        `${d.tipo.padEnd(20)} ${d.categoria.padEnd(12)} ${d.estado.padEnd(14)} ` +
        `hace ${String(min).padStart(4)} min  conf ${String(d.confirmaciones).padStart(2)}  falsos ${d.reportesFalsos}  coment ${d.comentarios.length}`
      );
    }
    return;
  }

  try { require('dotenv').config(); } catch { /* dotenv es opcional */ }
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('Falta MONGO_URI. Defínela antes de ejecutar:  $env:MONGO_URI = "<tu cadena de conexión>"');
    process.exit(1);
  }

  const mongoose = require('mongoose');
  await mongoose.connect(uri);
  const col = mongoose.connection.collection('reportes');
  const demoId = new mongoose.Types.ObjectId(DEMO_ID_HEX);
  const filtroDemo = { seedDemo: true, creadoPor: demoId };
  console.log(`Conectado a la base "${mongoose.connection.name}".`);

  try {
    if (BORRAR) {
      const r = await col.deleteMany(filtroDemo);
      console.log(`Listo: se eliminaron ${r.deletedCount} alertas de ejemplo.`);
      return;
    }

    const existentes = await col.countDocuments(filtroDemo);
    if (existentes > 0) {
      console.log(`Ya hay ${existentes} alertas de ejemplo. Bórralas primero con --borrar si quieres generarlas de nuevo.`);
      return;
    }

    const docs = generar(hex => new mongoose.Types.ObjectId(hex));
    const r = await col.insertMany(docs);
    console.log(
      `Listo: ${r.insertedCount} alertas de ejemplo alrededor de ${CENTRO.lat}, ${CENTRO.lng} (radio ${RADIO_KM} km), ` +
      `visibles por ${DIAS} días. En la app, toca "Actualizar alertas".`
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
