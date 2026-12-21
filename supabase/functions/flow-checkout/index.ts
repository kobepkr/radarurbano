// Crea una orden de pago Premium en Flow y devuelve la URL para pagar.
import { admin, cors, json, urlFunciones, usuarioDe } from '../_shared/comun.ts';
import { credencialesFlow, flowPost, PRECIO_PREMIUM_CLP } from '../_shared/flow.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Usa POST' }, 405);

  const usuario = await usuarioDe(req);
  if (!usuario) return json({ error: 'Inicia sesión para continuar.' }, 401);
  if (!usuario.email) return json({ error: 'Tu cuenta no tiene un correo asociado.' }, 400);

  const flow = credencialesFlow();
  if (!flow) return json({ error: 'Los pagos todavía no están habilitados. Inténtalo más tarde.' }, 503);

  const orden = `RU-${crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`;
  const db = admin();
  const { error: e1 } = await db.from('pagos').insert({
    commerce_order: orden,
    usuario_id: usuario.id,
    monto: PRECIO_PREMIUM_CLP,
  });
  if (e1) {
    console.error('insert pagos', e1);
    return json({ error: 'No se pudo iniciar el pago. Inténtalo en unos minutos.' }, 500);
  }

  const respuesta = await flowPost('/payment/create', {
    apiKey: flow.apiKey,
    commerceOrder: orden,
    subject: 'Radar Urbano Premium (30 días)',
    currency: 'CLP',
    amount: String(PRECIO_PREMIUM_CLP),
    email: usuario.email,
    urlConfirmation: `${urlFunciones()}/flow-confirmar`,
    urlReturn: `${urlFunciones()}/flow-retorno`,
  }, flow.secreto).catch((e) => {
    console.error('Flow payment/create', e);
    return null;
  });

  if (!respuesta?.url || !respuesta?.token) {
    console.error('Flow payment/create sin url', respuesta);
    await db.from('pagos').update({ estado: 'anulado', detalle: respuesta }).eq('commerce_order', orden);
    return json({ error: 'No se pudo iniciar el pago. Inténtalo en unos minutos.' }, 502);
  }

  await db.from('pagos').update({ flow_token: respuesta.token }).eq('commerce_order', orden);
  return json({ url: `${respuesta.url}?token=${respuesta.token}` });
});
