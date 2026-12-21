# Backend de Radar Urbano en Supabase

Reemplaza al backend Express + MongoDB de `radar-backend/` (que corría en Render).

| Qué | Dónde |
| --- | --- |
| Tablas, permisos (RLS), reglas de negocio y estadísticas | `migrations/*.sql` |
| Avisos push, pagos con Flow, API de estadísticas, eliminar cuenta | `functions/*` (Edge Functions) |
| Auth (contraseñas, código de 6 dígitos, Google) y funciones públicas | `config.jsonc` y `templates/` |

La app habla directo con Supabase: lee alertas con RLS y escribe solo a través de funciones de Postgres
(`crear_reporte`, `confirmar_reporte`, `comentar`…). Nadie puede escribir las tablas directamente.

## Desplegar

Todo se corre desde la raíz del repo (`c:\pluz\radarurbano`). En PowerShell corporativo usa `npx.cmd`.

```powershell
npx.cmd --yes supabase@latest login                      # una vez por PC
npx.cmd supabase link --project-ref <REF>                 # REF: la parte de la URL del proyecto
npx.cmd supabase db push --remote                         # aplica migrations/ al proyecto enlazado
npx.cmd supabase functions deploy --use-api               # sube functions/
npx.cmd supabase config push                              # Auth: contraseñas, plantillas, Google
```

Después de crear el proyecto, la migración `*_url_funciones.sql` guarda la URL de las funciones para que la
base pueda llamar a `notificar-reporte` al publicarse una alerta.

### Secretos (los pone quien tenga las credenciales, nunca en el repo)

```powershell
npx.cmd supabase secrets set FLOW_API_KEY=... FLOW_SECRET_KEY=... FLOW_SANDBOX=false
```

Sin las claves de Flow, el botón de Premium responde "Los pagos todavía no están habilitados"; el resto
funciona igual. Flow recibe en cada orden las URLs de confirmación y retorno, así que no hay que
configurarlas en su panel.

Google: el inicio de sesión nativo solo necesita el *client ID* web (ya está en `config.jsonc`). Si
`config push` pide el secreto, defínelo antes en la terminal: `$env:SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET="..."`.

### Primer administrador

Regístrate en la app y luego, en el SQL Editor de Supabase:

```sql
update public.perfiles set rol = 'admin'
where id = (select id from auth.users where email = 'CORREO');
```

Con esa cuenta entras a los paneles de `radar-panel/` (análisis, API keys y regalar Premium).

## Correo

`enable_confirmations` está en `false`: al registrarse se entra de inmediato. El correo integrado de
Supabase solo envía a los miembros del equipo del proyecto y unos pocos por hora, así que con él los
usuarios reales no recibirían el código. Para pedir el código de 6 dígitos (y para que funcione
"¿Olvidaste tu contraseña?" con cualquier correo):

1. Verifica un dominio en Resend (u otro SMTP).
2. Agrega el bloque `auth.email.smtp` en `config.jsonc` con la clave como `env(...)`.
3. Cambia `enable_confirmations` a `true` y corre `config push`.

La app ya maneja los dos casos: si Supabase no entrega sesión al registrarse, pide el código.

## Reglas que conviene conocer

- Cuenta gratuita: 5 alertas por día (hora de Chile); Premium sin límite, con descripción propia y foto.
- Antispam: la misma alerta del mismo autor a menos de 200 m en 30 minutos se rechaza.
- 3 confirmaciones → confirmada. 3 marcas de falsa → falsa y oculta. Una por persona; no se confirma lo propio.
- Avisos push a quienes estén a menos de `radio_aviso_m` (50 km, tabla `interno.ajustes`).
- Premium dura 30 días desde cada pago (CLP 2.900) y se suma si se paga antes de vencer.

## API de estadísticas (clientes con API key)

```bash
curl -H "x-api-key: ru_..." https://<REF>.supabase.co/functions/v1/estadisticas/resumen
```

Consultas: `resumen`, `reportes-por-dia`, `por-categoria`, `por-region`, `por-horario`, `top-usuarios`.
Parámetros opcionales: `desde`, `hasta` (AAAA-MM-DD) y `categoria`. Las claves se crean en el panel admin.
