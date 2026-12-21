// Página a la que vuelve la persona después de pagar en Flow (urlReturn).
// Supabase sirve las Edge Functions como texto plano, así que el mensaje es texto simple.
import { texto } from '../_shared/comun.ts';
import { credencialesFlow, flowGet, tokenDeFlow } from '../_shared/flow.ts';

Deno.serve(async (req) => {
  const flow = credencialesFlow();
  const token = await tokenDeFlow(req);
  let status = 0;

  if (flow && token) {
    const estado = await flowGet('/payment/getStatus', { apiKey: flow.apiKey, token }, flow.secreto).catch(() => null);
    status = Number(estado?.status ?? 0);
  }

  if (status === 2) {
    return texto('Pago recibido. Vuelve a Radar Urbano: tu Premium ya está activo por 30 días.');
  }
  if (status === 3 || status === 4) {
    return texto('El pago no se completó y no se hizo ningún cobro. Vuelve a Radar Urbano para intentarlo de nuevo.');
  }
  return texto('Estamos confirmando tu pago con Flow. Vuelve a Radar Urbano; Premium se activa apenas Flow lo confirme.');
});
