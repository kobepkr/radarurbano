// Avisa por push a los vecinos cercanos cuando se publica una alerta.
// La invoca un trigger de la base (pg_net) justo después de cada alta en public.reportes.
// No requiere token: preparar_aviso solo responde una vez por alerta y solo en sus primeros 10 minutos.
import { admin, json } from '../_shared/comun.ts';

const EXPO_PUSH = 'https://exp.host/--/api/v2/push/send';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Usa POST' }, 405);

  let id: unknown;
  try {
    ({ id } = await req.json());
  } catch {
    // cuerpo inválido
  }
  if (typeof id !== 'string' || !UUID.test(id)) return json({ error: 'id inválido' }, 400);

  const db = admin();
  const { data: aviso, error } = await db.rpc('preparar_aviso', { p_id: id });
  if (error) {
    console.error('preparar_aviso', error);
    return json({ error: 'No se pudo preparar el aviso' }, 500);
  }
  if (!aviso) return json({ enviados: 0, motivo: 'ya avisada o fuera de plazo' });

  const tokens: string[] = aviso.tokens ?? [];
  const invalidos: string[] = [];
  let enviados = 0;

  // Expo acepta hasta 100 mensajes por petición.
  for (let i = 0; i < tokens.length; i += 100) {
    const lote = tokens.slice(i, i + 100);
    const mensajes = lote.map((to) => ({
      to,
      sound: 'default',
      priority: 'high',
      title: `🚨 ${aviso.etiqueta}`,
      body: 'Nueva alerta en tu zona. Toca para verla en el mapa.',
      data: { reporteId: aviso.id, tipo: aviso.tipo, lat: aviso.lat, lng: aviso.lng },
    }));
    try {
      const res = await fetch(EXPO_PUSH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(mensajes),
      });
      const salida = await res.json();
      (salida?.data ?? []).forEach((ticket: { status: string; details?: { error?: string } }, j: number) => {
        if (ticket.status === 'ok') enviados++;
        else if (ticket.details?.error === 'DeviceNotRegistered') invalidos.push(lote[j]);
      });
    } catch (e) {
      console.error('Expo push', e);
    }
  }

  // Tokens de teléfonos que desinstalaron la app: se limpian para no reintentar.
  if (invalidos.length) {
    const { error: e2 } = await db.rpc('quitar_push_tokens', { p_tokens: invalidos });
    if (e2) console.error('quitar_push_tokens', e2);
  }

  return json({ enviados, destinatarios: tokens.length });
});
