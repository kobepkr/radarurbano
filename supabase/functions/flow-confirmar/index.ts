// Confirmación servidor a servidor de Flow (urlConfirmation).
// Flow solo envía el token: el estado real se consulta a Flow con firma, nunca se confía en el cuerpo.
import { admin, texto } from '../_shared/comun.ts';
import { credencialesFlow, flowGet, tokenDeFlow } from '../_shared/flow.ts';

Deno.serve(async (req) => {
  const flow = credencialesFlow();
  if (!flow) return texto('pagos no configurados', 503);

  const token = await tokenDeFlow(req);
  if (!token) return texto('token requerido', 400);

  const estado = await flowGet('/payment/getStatus', { apiKey: flow.apiKey, token }, flow.secreto).catch((e) => {
    console.error('Flow getStatus', e);
    return null;
  });
  if (!estado?.commerceOrder) {
    console.error('Flow getStatus sin orden', estado);
    return texto('no se pudo verificar el pago', 502);
  }

  const { data, error } = await admin().rpc('acreditar_pago', {
    p_orden: estado.commerceOrder,
    p_estado: Number(estado.status),
    p_monto: Number(estado.amount),
    p_detalle: estado,
  });
  if (error) {
    console.error('acreditar_pago', error);
    return texto('error al acreditar', 500);
  }
  if (!data?.ok) console.warn('Pago no acreditado', estado.commerceOrder, data);

  return texto('ok');
});
