// API de estadísticas para clientes con API key (municipios, empresas).
// Uso: GET /functions/v1/estadisticas/<consulta>?desde=AAAA-MM-DD&hasta=AAAA-MM-DD&categoria=transito
// con el header x-api-key. Respuestas con el mismo formato que la API anterior.
import { admin, cors, json } from '../_shared/comun.ts';

const CONSULTAS = ['resumen', 'reportes-por-dia', 'por-categoria', 'por-region', 'por-horario', 'top-usuarios'];
const ESTADO_HTTP: Record<string, number> = { RU400: 400, RU401: 401, RU403: 403, RU404: 404, RU429: 429 };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'GET') return json({ error: 'Usa GET' }, 405);

  const url = new URL(req.url);
  const consulta = url.pathname.split('/').filter(Boolean).pop() ?? '';
  if (!CONSULTAS.includes(consulta)) {
    return json({ error: 'Consulta no encontrada', disponibles: CONSULTAS }, 404);
  }

  const clave = req.headers.get('x-api-key') ?? url.searchParams.get('api_key');
  if (!clave) return json({ error: 'Falta la API key. Envíala en el header x-api-key.' }, 401);

  const fecha = (nombre: string) => {
    const v = url.searchParams.get(nombre);
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  };

  const { data, error } = await admin().rpc('estadisticas_con_clave', {
    p_clave: clave,
    p_consulta: consulta,
    p_desde: fecha('desde'),
    p_hasta: fecha('hasta'),
    p_categoria: url.searchParams.get('categoria') || null,
  });

  if (error) {
    const status = ESTADO_HTTP[error.code ?? ''] ?? 500;
    if (status === 500) console.error('estadisticas_con_clave', error);
    return json({ error: status === 500 ? 'Error al obtener estadísticas' : error.message }, status);
  }
  return json(data);
});
