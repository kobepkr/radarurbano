/* Radar Urbano · código común de los paneles internos:
   cliente de Supabase, inicio de sesión, permiso de administrador, RPC y avisos. */
(function () {
  'use strict';

  // Mismos colores que la app (src/theme/tokens.ts).
  const CATEGORIAS = {
    transito: { nombre: 'Tránsito', color: '#F2B200' },
    seguridad: { nombre: 'Seguridad', color: '#3561D8' },
    emergencias: { nombre: 'Emergencias', color: '#E2383F' },
    comunidad: { nombre: 'Comunidad', color: '#14899B' },
    mascotas: { nombre: 'Mascotas', color: '#B85C9E' },
    ambiente: { nombre: 'Medio ambiente', color: '#5E8C2F' },
    servicios: { nombre: 'Servicios', color: '#7357D6' },
    urbanismo: { nombre: 'Urbanismo', color: '#8B6B4A' },
  };

  const config = window.RADAR_CONFIG || {};
  const urlProyecto = String(config.url || '').trim().replace(/\/+$/, '');
  const clavePublica = String(config.key || '').trim();

  let cliente = null;
  let opciones = {};
  let dentro = false; // true cuando ya se verificó que la cuenta es admin

  const $ = (sel) => document.querySelector(sel);

  // ---------------------------------------------------------------- utilidades
  function esc(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  const formatoNumero = new Intl.NumberFormat('es-CL');
  const num = (n) => formatoNumero.format(Number(n) || 0);

  // Fecha y hora de un timestamp, en hora de Chile.
  function fecha(valor, conHora) {
    if (!valor) return '—';
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('es-CL', {
      timeZone: 'America/Santiago', day: 'numeric', month: 'short', year: 'numeric',
      ...(conHora ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  }

  // Un día 'AAAA-MM-DD' (sin hora). estilo: 'corto' (18 dic) o 'largo' (18 de diciembre de 2026).
  function dia(ymd, estilo) {
    const d = new Date(ymd + 'T00:00:00Z');
    if (Number.isNaN(d.getTime())) return String(ymd);
    const opts = estilo === 'corto'
      ? { day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'long', year: 'numeric' };
    return d.toLocaleDateString('es-CL', { timeZone: 'UTC', ...opts });
  }

  // Hoy en Chile, como 'AAAA-MM-DD'.
  const hoyChile = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());

  const esErrorDeRed = (m) => /failed to fetch|networkerror|load failed|fetch failed/i.test(m);

  // ---------------------------------------------------------------- avisos
  function zonaAvisos() {
    let zona = $('#avisos');
    if (!zona) {
      zona = document.createElement('div');
      zona.id = 'avisos';
      zona.className = 'avisos';
      zona.setAttribute('aria-live', 'polite');
      document.body.append(zona);
    }
    return zona;
  }

  // tipo: 'info' | 'ok' | 'error'
  function aviso(texto, tipo = 'info') {
    const el = document.createElement('div');
    el.className = `aviso aviso-${tipo}`;
    if (tipo === 'error') el.setAttribute('role', 'alert');
    el.innerHTML = `<p>${esc(texto)}</p>
      <button type="button" class="aviso-cerrar" aria-label="Cerrar aviso">×</button>`;
    el.querySelector('button').addEventListener('click', () => el.remove());
    zonaAvisos().append(el);
    setTimeout(() => el.remove(), tipo === 'error' ? 12000 : 6000);
  }

  // ---------------------------------------------------------------- RPC
  function mensajeRpc(nombre, error) {
    const m = String(error.message || '');
    if (/^RU\d{3}$/.test(error.code || '')) return m; // ya viene en español
    if (esErrorDeRed(m)) return 'No pudimos conectar con Supabase. Revisa tu conexión a internet e intenta de nuevo.';
    if (error.code === 'PGRST202') {
      return `La función ${nombre} no existe en tu proyecto Supabase. Aplica las migraciones (supabase db push) y recarga la página.`;
    }
    if (error.code === '42501') return 'Tu cuenta no tiene permiso para hacer esto.';
    if (error.code === '22003') return 'Uno de los números es demasiado grande. Usa un valor menor.';
    if (/invalid api key/i.test(m)) return 'Supabase rechazó la clave de config.js. Revisa que sea la clave publicable de este proyecto.';
    return m || 'Ocurrió un error inesperado. Intenta de nuevo.';
  }

  async function rpc(nombre, args) {
    if (!cliente) throw new Error('El panel aún no está conectado a Supabase.');
    const { data, error } = await cliente.rpc(nombre, args);
    if (error) {
      const e = new Error(mensajeRpc(nombre, error));
      e.code = error.code;
      if (error.code === 'RU401' && dentro) salir();
      throw e;
    }
    return data;
  }

  // ---------------------------------------------------------------- vistas de acceso
  function puerta(html) {
    const el = $('#puerta');
    el.innerHTML = html;
    el.hidden = false;
    $('#contenido').hidden = true;
    $('#usuario').hidden = true;
  }

  function configPendiente() {
    return !urlProyecto || !clavePublica
      || urlProyecto.includes('TU-PROYECTO') || clavePublica === 'TU_CLAVE_PUBLICA'
      || !/^https?:\/\/[^/\s]+$/.test(urlProyecto);
  }

  function vistaConfig() {
    const causa = window.RADAR_CONFIG
      ? 'El archivo <code>config.js</code> todavía tiene los valores de ejemplo o la URL no es válida.'
      : 'No encontramos el archivo <code>config.js</code> en la misma carpeta que esta página.';
    puerta(`
      <section class="tarjeta puerta-tarjeta puerta-ancha" aria-labelledby="titulo-puerta">
        <h1 id="titulo-puerta">Falta configurar el panel</h1>
        <p>${causa}</p>
        <ol class="pasos">
          <li>En Supabase, abre tu proyecto y presiona <strong>Connect</strong> (o ve a <strong>Project Settings → API Keys</strong>).</li>
          <li>Copia la URL del proyecto, por ejemplo <code>https://abcd1234.supabase.co</code>, y la clave publicable (<code>sb_publishable_…</code>) o la anon key.</li>
          <li>Pégalas en <code>config.js</code>, en <code>url</code> y <code>key</code>, y guarda el archivo.</li>
          <li>Recarga esta página.</li>
        </ol>
        <p class="nota">Esa clave es pública por diseño: los datos los protegen el inicio de sesión y que solo las cuentas de administrador pueden usar el panel. Nunca pongas ahí la clave secreta ni la service_role.</p>
      </section>`);
  }

  function vistaMensaje(titulo, detalle, { reintentar = false, cerrarSesion = true } = {}) {
    puerta(`
      <section class="tarjeta puerta-tarjeta" aria-labelledby="titulo-puerta">
        <h1 id="titulo-puerta">${esc(titulo)}</h1>
        <p>${detalle}</p>
        <div class="acciones-fila">
          ${reintentar ? '<button type="button" class="boton boton-primario" data-accion="reintentar">Reintentar</button>' : ''}
          ${cerrarSesion ? '<button type="button" class="boton" data-accion="salir">Cerrar sesión</button>' : ''}
        </div>
      </section>`);
    $('#puerta [data-accion="reintentar"]')?.addEventListener('click', verificar);
    $('#puerta [data-accion="salir"]')?.addEventListener('click', salir);
    $('#titulo-puerta').setAttribute('tabindex', '-1');
    $('#titulo-puerta').focus();
  }

  function mensajeAuth(error) {
    const m = String(error?.message || '');
    if (/invalid login credentials/i.test(m)) return 'El correo o la contraseña no coinciden. Revísalos e intenta de nuevo.';
    if (/email not confirmed/i.test(m)) return 'Tu correo aún no está confirmado. Abre el enlace que te llegó al registrarte y vuelve a intentarlo.';
    if (esErrorDeRed(m)) return 'No pudimos conectar con Supabase. Revisa tu conexión a internet y la URL de config.js.';
    if (/invalid api key|no api key/i.test(m)) return 'Supabase rechazó la clave de config.js. Revisa que sea la clave publicable de este proyecto.';
    if (error?.status === 429) return 'Hubo demasiados intentos seguidos. Espera un minuto y vuelve a intentarlo.';
    return `No pudimos iniciar sesión (${m || 'error desconocido'}). Intenta de nuevo.`;
  }

  function vistaLogin(mensaje) {
    puerta(`
      <section class="tarjeta puerta-tarjeta" aria-labelledby="titulo-puerta">
        <div>
          <h1 id="titulo-puerta">Entra al panel</h1>
          <p class="apoyo">Usa tu cuenta de Radar Urbano con permiso de administrador.</p>
        </div>
        <form id="form-login" class="formulario" novalidate>
          <div class="campo">
            <label for="login-email">Correo</label>
            <input id="login-email" name="email" type="email" autocomplete="username" required>
          </div>
          <div class="campo">
            <label for="login-clave">Contraseña</label>
            <input id="login-clave" name="clave" type="password" autocomplete="current-password" required>
          </div>
          <p class="error-form" id="login-error" role="alert"></p>
          <button class="boton boton-primario" type="submit">Entrar</button>
        </form>
      </section>`);

    const form = $('#form-login');
    const error = $('#login-error');
    const boton = form.querySelector('button[type="submit"]');
    error.textContent = mensaje || '';
    form.email.focus();

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const email = form.email.value.trim();
      const password = form.clave.value;
      if (!email || !password) {
        error.textContent = 'Escribe tu correo y tu contraseña.';
        (email ? form.clave : form.email).focus();
        return;
      }
      error.textContent = '';
      boton.disabled = true;
      boton.textContent = 'Entrando…';
      let resultado;
      try {
        resultado = await cliente.auth.signInWithPassword({ email, password });
      } catch (e) {
        resultado = { error: e };
      }
      if (resultado.error) {
        boton.disabled = false;
        boton.textContent = 'Entrar';
        error.textContent = mensajeAuth(resultado.error);
        return;
      }
      await verificar();
    });
  }

  // ---------------------------------------------------------------- sesión
  async function verificar() {
    puerta('<p class="apoyo" role="status">Verificando tu cuenta…</p>');
    let perfil;
    try {
      perfil = await rpc('mi_perfil');
    } catch (e) {
      if (e.code === 'RU401') {
        await cliente.auth.signOut({ scope: 'local' }).catch(() => {});
        return vistaLogin('Tu sesión terminó. Vuelve a entrar.');
      }
      return vistaMensaje('No pudimos verificar tu cuenta', esc(e.message), { reintentar: true });
    }

    if (!perfil) {
      return vistaMensaje('Esta cuenta no tiene perfil',
        'Tu cuenta existe, pero no encontramos su perfil en la base de datos. Pide a quien administra Radar Urbano que lo revise, o entra con otra cuenta.');
    }
    if (perfil.rol !== 'admin') {
      return vistaMensaje('Esta cuenta no tiene acceso',
        `Entraste como <strong>${esc(perfil.email || perfil.nombre)}</strong>, pero solo las cuentas de administrador pueden usar este panel. Pide a quien administra Radar Urbano que te dé ese permiso, o entra con otra cuenta.`);
    }

    dentro = true;
    $('#usuario-nombre').textContent = perfil.email || perfil.nombre || '';
    $('#puerta').hidden = true;
    $('#puerta').innerHTML = '';
    $('#contenido').hidden = false;
    $('#usuario').hidden = false;
    try {
      await opciones.alEntrar?.(perfil);
    } catch (e) {
      aviso(e.message, 'error');
    }
  }

  // Al cerrar sesión se recarga la página: así no queda ningún dato en pantalla.
  function alCerrarSesion() {
    if (dentro) location.reload();
    else if (!$('#form-login')) vistaLogin();
  }

  async function salir() {
    try {
      await cliente?.auth.signOut({ scope: 'local' });
    } catch (_) { /* la sesión local se borra igual */ }
    alCerrarSesion();
  }

  async function iniciar(opts) {
    opciones = opts || {};
    zonaAvisos();
    $('#boton-salir')?.addEventListener('click', salir);

    if (configPendiente()) return vistaConfig();
    if (!window.supabase?.createClient) {
      return vistaMensaje('No se pudo cargar Supabase',
        'La librería de Supabase no se descargó. Revisa tu conexión a internet y recarga la página.',
        { cerrarSesion: false });
    }

    cliente = window.supabase.createClient(urlProyecto, clavePublica, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
    // Cubre también el cierre de sesión hecho en otra pestaña.
    cliente.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_OUT') setTimeout(alCerrarSesion, 0);
    });

    const { data } = await cliente.auth.getSession();
    if (data?.session) await verificar();
    else vistaLogin();
  }

  window.Panel = {
    iniciar, rpc, salir, aviso, esc, num, fecha, dia, hoyChile, CATEGORIAS,
    url: urlProyecto,
  };
})();
