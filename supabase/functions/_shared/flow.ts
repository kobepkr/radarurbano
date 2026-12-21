// Cliente mínimo de la API de Flow (https://www.flow.cl/docs/api.html).
// Secretos requeridos: FLOW_API_KEY, FLOW_SECRET_KEY. FLOW_SANDBOX=true usa el ambiente de pruebas.

export const PRECIO_PREMIUM_CLP = 2900;

export function credencialesFlow(): { apiKey: string; secreto: string } | null {
  const apiKey = Deno.env.get('FLOW_API_KEY');
  const secreto = Deno.env.get('FLOW_SECRET_KEY');
  return apiKey && secreto ? { apiKey, secreto } : null;
}

const baseFlow = () =>
  Deno.env.get('FLOW_SANDBOX') === 'true' ? 'https://sandbox.flow.cl/api' : 'https://www.flow.cl/api';

// Firma HMAC-SHA256 de los parámetros ordenados por nombre, concatenados como nombre+valor.
async function firmar(params: Record<string, string>, secreto: string): Promise<string> {
  const cadena = Object.keys(params).sort().map((k) => k + params[k]).join('');
  const clave = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const firma = await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(cadena));
  return [...new Uint8Array(firma)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function flowPost(ruta: string, params: Record<string, string>, secreto: string) {
  const cuerpo = new URLSearchParams({ ...params, s: await firmar(params, secreto) });
  const res = await fetch(`${baseFlow()}${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: cuerpo.toString(),
  });
  return await res.json();
}

export async function flowGet(ruta: string, params: Record<string, string>, secreto: string) {
  const query = new URLSearchParams({ ...params, s: await firmar(params, secreto) });
  const res = await fetch(`${baseFlow()}${ruta}?${query.toString()}`);
  return await res.json();
}

// Lee el token que Flow envía por POST (form-urlencoded) o en la URL.
export async function tokenDeFlow(req: Request): Promise<string | null> {
  const enUrl = new URL(req.url).searchParams.get('token');
  if (enUrl) return enUrl;
  if (req.method !== 'POST') return null;
  try {
    const form = await req.formData();
    return form.get('token')?.toString() ?? null;
  } catch {
    return null;
  }
}
