// Utilidades compartidas por las Edge Functions de Radar Urbano.
import { createClient, type SupabaseClient, type User } from 'jsr:@supabase/supabase-js@2';

export const cors: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });

export const texto = (body: string, status = 200): Response =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

// Cliente con la clave de servicio: salta RLS, solo para uso dentro de las funciones.
export function admin(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const clave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY');
  if (!url || !clave) throw new Error('Faltan SUPABASE_URL o la clave de servicio');
  return createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Usuario dueño del token de la petición, o null si no hay sesión válida.
export async function usuarioDe(req: Request): Promise<User | null> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  const { data, error } = await admin().auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export const urlFunciones = (): string => `${Deno.env.get('SUPABASE_URL')}/functions/v1`;
