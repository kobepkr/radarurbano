// Elimina la cuenta de quien la pide: sus fotos, su perfil y su usuario.
// Sus alertas quedan publicadas sin autor, como cuando alguien se va de un grupo.
import { admin, cors, json, usuarioDe } from '../_shared/comun.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Usa POST' }, 405);

  const usuario = await usuarioDe(req);
  if (!usuario) return json({ error: 'Inicia sesión para continuar.' }, 401);

  const db = admin();

  // Fotos subidas por la persona (carpeta reportes/<id>/).
  const { data: fotos } = await db.storage.from('reportes').list(usuario.id, { limit: 1000 });
  if (fotos?.length) {
    const { error: eFotos } = await db.storage.from('reportes').remove(fotos.map((f) => `${usuario.id}/${f.name}`));
    if (eFotos) console.error('borrar fotos', eFotos);
  }

  const { error } = await db.auth.admin.deleteUser(usuario.id);
  if (error) {
    console.error('deleteUser', error);
    return json({ error: 'No se pudo eliminar la cuenta. Inténtalo de nuevo.' }, 500);
  }
  return json({ ok: true });
});
