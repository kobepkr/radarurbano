# Panel interno de Radar Urbano

Dos páginas estáticas para el equipo de Radar Urbano, conectadas directo a Supabase:

- `index.html`: análisis de alertas. Cifras del período, evolución diaria, alertas por categoría, por hora y por usuario, tasa de confirmación, centro aproximado por categoría y exportación a CSV.
- `admin.html`: API keys de la API de estadísticas (crear, activar o desactivar, reiniciar uso y eliminar) y regalar Premium a una cuenta.

No necesitan build ni npm: son HTML, CSS y JavaScript.

## 1. Completa `config.js`

Abre `config.js` y reemplaza los valores de ejemplo:

- `url`: la URL del proyecto, por ejemplo `https://abcd1234.supabase.co`.
- `key`: la clave publicable (`sb_publishable_…`) o la anon key.

Las encuentras en Supabase, en el botón **Connect** del proyecto o en **Project Settings → API Keys**. Esa clave es pública por diseño: los datos los protegen el inicio de sesión y los permisos de la base de datos. Nunca pongas ahí la clave secreta ni la `service_role`.

Si `config.js` sigue con los valores de ejemplo, el panel muestra estas instrucciones en vez de la pantalla de ingreso.

## 2. Da permiso de administrador a tu cuenta

Solo las cuentas con `rol = 'admin'` pueden usar el panel. Las demás ven un aviso y un botón para cerrar sesión.

1. Necesitas una cuenta con correo y contraseña. Puedes crearla desde la app o en Supabase, en **Authentication → Users → Add user** (marca **Auto Confirm User**). Si tu cuenta entra con Google, crea una aparte con correo y contraseña para el panel.
2. En Supabase, abre el **SQL Editor** y ejecuta esto una vez, con tu correo:

```sql
update public.perfiles set rol = 'admin' where id = (select id from auth.users where email = 'CORREO');
```

## 3. Ábrelo

- En tu computador: abre `index.html` con doble clic.
- En internet: sube la carpeta `radar-panel` tal cual a cualquier hosting estático (Vercel, Netlify, GitHub Pages). En Vercel: **Add New → Project**, importa el repositorio, elige `radar-panel` como **Root Directory** y deja el framework en **Other**, sin comando de build.

Entra con el correo y la contraseña de tu cuenta de administrador. La sesión queda guardada en ese navegador hasta que presiones **Cerrar sesión**.

## API de estadísticas para clientes

Las claves que creas en `admin.html` sirven para la API de estadísticas (Edge Function `estadisticas`). La clave completa se muestra una sola vez, al crearla; después solo se ve su comienzo.

```bash
curl -H "x-api-key: ru_xxx" https://TU-PROYECTO.supabase.co/functions/v1/estadisticas/resumen
```

Consultas: `resumen`, `reportes-por-dia`, `por-categoria`, `por-region`, `por-horario` y `top-usuarios`.

Filtros opcionales: `desde` y `hasta` (AAAA-MM-DD, hora de Chile, ambos días incluidos) y `categoria` (`transito`, `seguridad`, `emergencias`, `comunidad`, `mascotas`, `ambiente`, `servicios` o `urbanismo`).

```bash
curl -H "x-api-key: ru_xxx" "https://TU-PROYECTO.supabase.co/functions/v1/estadisticas/reportes-por-dia?desde=2026-12-01&hasta=2026-12-31&categoria=transito"
```

Cada consulta suma 1 al uso de la clave. Errores: 401 si falta la clave, 403 si no existe o está desactivada y 429 si llegó a su límite.
