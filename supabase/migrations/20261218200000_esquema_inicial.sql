-- =============================================================================
-- Radar Urbano · esquema inicial en Supabase
--
-- Reemplaza el backend Express + MongoDB (radar-backend). Las reglas de negocio
-- viven en funciones de Postgres (RPC): los clientes leen con RLS y escriben
-- solo a través de esas funciones, nunca directo sobre las tablas.
--
-- Códigos de error propios (SQLSTATE), que la app traduce a mensajes:
--   RU400 dato inválido · RU401 sin sesión · RU403 sin permiso
--   RU404 no existe     · RU409 ya hecho   · RU429 límite alcanzado
-- =============================================================================

create extension if not exists postgis with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- Esquema privado: no lo expone la API.
create schema if not exists interno;
revoke all on schema interno from public;

create table interno.ajustes (
  clave text primary key,
  valor text not null
);

-- Radio en metros para avisar por push de una alerta nueva (el backend anterior usaba 50 km).
insert into interno.ajustes (clave, valor) values ('radio_aviso_m', '50000');

-- -----------------------------------------------------------------------------
-- Catálogo de tipos de alerta
-- -----------------------------------------------------------------------------
create table public.tipos_reporte (
  tipo text primary key,
  categoria text not null check (categoria in (
    'transito', 'seguridad', 'emergencias', 'comunidad', 'mascotas', 'ambiente', 'servicios', 'urbanismo'
  )),
  etiqueta text not null,
  horas_expiracion integer not null check (horas_expiracion > 0)
);

-- Mismo catálogo que la app (src/theme/tipos.ts) y que el backend anterior (categoría y horas de vigencia).
insert into public.tipos_reporte (tipo, categoria, etiqueta, horas_expiracion) values
  ('accidente', 'transito', 'Accidente', 12),
  ('delito', 'seguridad', 'Delito', 24),
  ('trafico', 'transito', 'Tráfico', 8),
  ('clima', 'emergencias', 'Fenómeno climático', 12),
  ('incendio', 'emergencias', 'Incendio', 24),
  ('embotellamiento', 'transito', 'Embotellamiento', 8),
  ('choque', 'transito', 'Choque', 12),
  ('semaforoRoto', 'transito', 'Semáforo roto', 12),
  ('calleCortada', 'transito', 'Calle cortada', 12),
  ('objetoPeligroso', 'transito', 'Objeto peligroso', 8),
  ('controlCarabineros', 'transito', 'Control de Carabineros', 6),
  ('obrasEnVia', 'transito', 'Obras en la vía', 24),
  ('calleInundada', 'transito', 'Calle inundada', 8),
  ('manifestacion', 'transito', 'Manifestación', 12),
  ('emergenciaVehicular', 'transito', 'Emergencia vehicular', 6),
  ('actividadDeportiva', 'transito', 'Actividad deportiva', 8),
  ('reduccionCarril', 'transito', 'Reducción de carril', 8),
  ('carreraIlegal', 'transito', 'Carrera ilegal', 12),
  ('semaforoApagado', 'transito', 'Semáforo apagado', 12),
  ('barreraPeaje', 'transito', 'Barrera de peaje', 24),
  ('camionVolcado', 'transito', 'Camión volcado', 12),
  ('autoPanne', 'transito', 'Auto en panne', 8),
  ('gruaEnVia', 'transito', 'Grúa en la vía', 8),
  ('pasoSinLuz', 'transito', 'Paso sin luz', 12),
  ('motoEnVereda', 'transito', 'Moto en la vereda', 8),
  ('autoAltaVelocidad', 'transito', 'Auto a alta velocidad', 8),
  ('asalto', 'seguridad', 'Asalto', 24),
  ('actitudSospechosa', 'seguridad', 'Actitud sospechosa', 8),
  ('balacera', 'seguridad', 'Balacera', 48),
  ('carabinerosLugar', 'seguridad', 'Carabineros en el lugar', 6),
  ('patrulla', 'seguridad', 'Patrulla', 6),
  ('camaraSeguridad', 'seguridad', 'Cámara de seguridad', 48),
  ('zonaOscura', 'seguridad', 'Zona oscura', 24),
  ('casaAbandonada', 'seguridad', 'Casa abandonada', 72),
  ('alarmaVecinal', 'seguridad', 'Alarma vecinal', 8),
  ('intentoRobo', 'seguridad', 'Intento de robo', 12),
  ('personaMerodeando', 'seguridad', 'Persona merodeando', 8),
  ('autoRobado', 'seguridad', 'Auto robado', 24),
  ('camaraFalsa', 'seguridad', 'Cámara falsa', 72),
  ('carabineroBici', 'seguridad', 'Carabinero en bicicleta', 6),
  ('controlIdentidad', 'seguridad', 'Control de identidad', 8),
  ('ocupacionIlegal', 'seguridad', 'Ocupación ilegal', 72),
  ('gritosCalle', 'seguridad', 'Gritos en la calle', 8),
  ('inundacion', 'emergencias', 'Inundación', 12),
  ('accidenteGrave', 'emergencias', 'Accidente grave', 12),
  ('bomberosLugar', 'emergencias', 'Bomberos en el lugar', 8),
  ('personaHerida', 'emergencias', 'Persona herida', 8),
  ('rescate', 'emergencias', 'Rescate', 8),
  ('fenomenoClimatico', 'emergencias', 'Fenómeno climático severo', 12),
  ('cortoCircuito', 'emergencias', 'Cortocircuito', 8),
  ('derrumbe', 'emergencias', 'Derrumbe', 24),
  ('alertaSeguridad', 'emergencias', 'Alerta de seguridad', 8),
  ('ambulanciaLugar', 'emergencias', 'Ambulancia en el lugar', 8),
  ('rescateAcuatico', 'emergencias', 'Rescate acuático', 8),
  ('rescateAltura', 'emergencias', 'Rescate en altura', 8),
  ('fugaGas', 'emergencias', 'Fuga de gas', 8),
  ('derrumbeParcial', 'emergencias', 'Derrumbe parcial', 24),
  ('tornado', 'emergencias', 'Tornado', 12),
  ('incendioForestal', 'emergencias', 'Incendio forestal', 24),
  ('alarmaIncendio', 'emergencias', 'Alarma de incendio', 8),
  ('bache', 'transito', 'Bache', 96),
  ('corteLuz', 'comunidad', 'Corte de luz', 8),
  ('corteAgua', 'comunidad', 'Corte de agua', 12),
  ('escombros', 'comunidad', 'Escombros', 72),
  ('maleza', 'comunidad', 'Maleza', 72),
  ('perrosCallejeros', 'comunidad', 'Perros callejeros', 48),
  ('veredaMala', 'comunidad', 'Vereda en mal estado', 96),
  ('mueblesAbandonados', 'comunidad', 'Muebles abandonados', 72),
  ('autoAbandonado', 'comunidad', 'Auto abandonado', 72),
  ('arbolCaido', 'comunidad', 'Árbol caído', 48),
  ('cableCaido', 'comunidad', 'Cable caído', 48),
  ('zonaEscolar', 'comunidad', 'Zona escolar', 48),
  ('basuraIlegal', 'comunidad', 'Basura ilegal', 48),
  ('escombrosVereda', 'comunidad', 'Escombros en la vereda', 48),
  ('plagas', 'comunidad', 'Plagas', 24),
  ('perroAbandonado', 'comunidad', 'Perro abandonado', 48),
  ('gatoCallejero', 'comunidad', 'Gato callejero', 48),
  ('mosquitos', 'comunidad', 'Mosquitos', 24),
  ('ruidoConstruccion', 'comunidad', 'Ruido de construcción', 12),
  ('musicaAlta', 'comunidad', 'Música alta', 8),
  ('mueblesCalle', 'comunidad', 'Muebles en la calle', 48),
  ('senalCaida', 'comunidad', 'Señal caída', 48),
  ('perroPerdido', 'mascotas', 'Perro perdido', 72),
  ('gatoPerdido', 'mascotas', 'Gato perdido', 72),
  ('mascotaEncontrada', 'mascotas', 'Mascota encontrada', 48),
  ('mascotaAdopcion', 'mascotas', 'Mascota en adopción', 96),
  ('animalAtropellado', 'mascotas', 'Animal atropellado', 24),
  ('animalAgresivo', 'mascotas', 'Animal agresivo', 12),
  ('gatoHerido', 'mascotas', 'Gato herido', 24),
  ('aveHerida', 'mascotas', 'Ave herida', 24),
  ('perroEnCelo', 'mascotas', 'Perro en celo', 12),
  ('refugioAnimales', 'mascotas', 'Refugio de animales', 168),
  ('arbolDerribado', 'ambiente', 'Árbol derribado', 48),
  ('basuraParque', 'ambiente', 'Basura en parque', 48),
  ('quemaBasura', 'ambiente', 'Quema de basura', 12),
  ('aguaEstancada', 'ambiente', 'Agua estancada', 24),
  ('olorQuimico', 'ambiente', 'Olor químico', 12),
  ('talaIlegal', 'ambiente', 'Tala ilegal', 48),
  ('puntoReciclaje', 'ambiente', 'Punto de reciclaje', 168),
  ('arbolEnRiesgo', 'ambiente', 'Árbol en riesgo', 72),
  ('areaProtegida', 'ambiente', 'Área protegida', 96),
  ('internetCaido', 'servicios', 'Internet caído', 12),
  ('senalCelular', 'servicios', 'Sin señal celular', 12),
  ('centroSalud', 'servicios', 'Centro de salud', 24),
  ('colegio', 'servicios', 'Colegio', 24),
  ('transportePublico', 'servicios', 'Transporte público', 12),
  ('estacionamiento', 'servicios', 'Estacionamiento', 12),
  ('posteDanado', 'servicios', 'Poste dañado', 48),
  ('aguaPotable', 'servicios', 'Agua potable', 12),
  ('bancoCajero', 'servicios', 'Banco o cajero', 12),
  ('construccion', 'urbanismo', 'Construcción', 72),
  ('cierreCalle', 'urbanismo', 'Cierre de calle', 24),
  ('nuevoPavimento', 'urbanismo', 'Pavimento nuevo', 96),
  ('veredaNueva', 'urbanismo', 'Vereda nueva', 96),
  ('areaVerdeNueva', 'urbanismo', 'Área verde nueva', 168),
  ('ciclovia', 'urbanismo', 'Ciclovía', 72),
  ('edificioConstruccion', 'urbanismo', 'Edificio en construcción', 168);

-- -----------------------------------------------------------------------------
-- Perfiles (uno por usuario de auth.users)
-- -----------------------------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  telefono text unique,
  rol text not null default 'usuario' check (rol in ('usuario', 'admin')),
  premium_desde timestamptz,
  premium_hasta timestamptz,
  ubicacion extensions.geography(Point, 4326),
  ubicacion_en timestamptz,
  push_token text,
  notificaciones_activas boolean not null default true,
  creado_en timestamptz not null default now()
);

create index perfiles_ubicacion_idx on public.perfiles using gist (ubicacion);
create index perfiles_push_token_idx on public.perfiles (push_token) where push_token is not null;

-- -----------------------------------------------------------------------------
-- Reportes (alertas)
-- -----------------------------------------------------------------------------
create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  tipo text not null references public.tipos_reporte (tipo),
  categoria text not null,
  descripcion text check (char_length(descripcion) <= 200),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  ubicacion extensions.geography(Point, 4326) generated always as (
    extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography
  ) stored,
  estado text not null default 'no_confirmado' check (estado in ('no_confirmado', 'confirmado', 'falso')),
  confirmaciones integer not null default 0,
  reportes_falsos integer not null default 0,
  reaccion_like integer not null default 0,
  reaccion_urgente integer not null default 0,
  reaccion_peligro integer not null default 0,
  comentarios_count integer not null default 0,
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_por_nombre text not null default 'Anónimo',
  imagen_url text,
  expira_en timestamptz not null,
  archivado boolean not null default false,
  notificado_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index reportes_ubicacion_idx on public.reportes using gist (ubicacion);
create index reportes_autor_idx on public.reportes (creado_por, creado_en desc);
create index reportes_creado_idx on public.reportes (creado_en desc);

create table public.confirmaciones (
  reporte_id uuid not null references public.reportes (id) on delete cascade,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (reporte_id, usuario_id)
);

create table public.marcas_falso (
  reporte_id uuid not null references public.reportes (id) on delete cascade,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (reporte_id, usuario_id)
);

create table public.reacciones (
  reporte_id uuid not null references public.reportes (id) on delete cascade,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  tipo text not null check (tipo in ('like', 'urgente', 'peligro')),
  creado_en timestamptz not null default now(),
  primary key (reporte_id, usuario_id, tipo)
);

create table public.comentarios (
  id uuid primary key default gen_random_uuid(),
  reporte_id uuid not null references public.reportes (id) on delete cascade,
  usuario_id uuid references public.perfiles (id) on delete set null,
  nombre text not null,
  texto text not null check (char_length(texto) between 1 and 300),
  creado_en timestamptz not null default now()
);

create index comentarios_reporte_idx on public.comentarios (reporte_id, creado_en);

-- -----------------------------------------------------------------------------
-- Pagos (Flow) y API keys de estadísticas
-- -----------------------------------------------------------------------------
create table public.pagos (
  commerce_order text primary key,
  usuario_id uuid references public.perfiles (id) on delete set null,
  monto integer not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'pagado', 'rechazado', 'anulado')),
  flow_token text,
  detalle jsonb,
  creado_en timestamptz not null default now(),
  pagado_en timestamptz
);

-- Se guarda solo el hash SHA-256 de cada clave; la clave completa se muestra una vez al crearla.
create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  prefijo text not null,
  hash text not null unique,
  activo boolean not null default true,
  limite_requests integer not null default 10000 check (limite_requests > 0),
  requests_realizados integer not null default 0,
  creado_en timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- RLS: lectura pública de alertas y comentarios; lo personal solo para su dueño.
-- -----------------------------------------------------------------------------
alter table public.tipos_reporte enable row level security;
alter table public.perfiles enable row level security;
alter table public.reportes enable row level security;
alter table public.confirmaciones enable row level security;
alter table public.marcas_falso enable row level security;
alter table public.reacciones enable row level security;
alter table public.comentarios enable row level security;
alter table public.pagos enable row level security;
alter table public.api_keys enable row level security;

create policy "Tipos visibles para todos" on public.tipos_reporte for select to anon, authenticated using (true);
create policy "Alertas visibles para todos" on public.reportes for select to anon, authenticated using (true);
create policy "Comentarios visibles para todos" on public.comentarios for select to anon, authenticated using (true);
create policy "Cada uno ve su perfil" on public.perfiles for select to authenticated using (id = (select auth.uid()));
create policy "Cada uno ve sus confirmaciones" on public.confirmaciones for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada uno ve sus marcas" on public.marcas_falso for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada uno ve sus reacciones" on public.reacciones for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada uno ve sus pagos" on public.pagos for select to authenticated using (usuario_id = (select auth.uid()));

-- Nadie escribe directo desde la app: todo pasa por las funciones de abajo.
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Ayudas internas
-- -----------------------------------------------------------------------------

-- Medianoche de hoy en Chile, para el límite diario.
create function interno.inicio_del_dia() returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc('day', now() at time zone 'America/Santiago') at time zone 'America/Santiago';
$$;

create function interno.es_premium(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.premium_hasta > now() from public.perfiles p where p.id = p_uid), false);
$$;

create function interno.exigir_sesion() returns uuid
language plpgsql stable set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Inicia sesión para continuar.' using errcode = 'RU401';
  end if;
  return v_uid;
end $$;

create function interno.exigir_admin() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
begin
  if not exists (select 1 from public.perfiles p where p.id = v_uid and p.rol = 'admin') then
    raise exception 'Necesitas una cuenta de administrador.' using errcode = 'RU403';
  end if;
  return v_uid;
end $$;

-- Una alerta tal como la recibe la app (sin la geografía binaria).
create function interno.fila_reporte(r public.reportes) returns jsonb
language sql stable security definer set search_path = '' as $$
  select (to_jsonb(r) - 'ubicacion' - 'notificado_en')
    || jsonb_build_object('ya_confirmado', exists (
      select 1 from public.confirmaciones c where c.reporte_id = r.id and c.usuario_id = auth.uid()
    ));
$$;

create function interno.foto_valida(p_url text, p_uid uuid) returns boolean
language sql immutable set search_path = '' as $$
  select position('/storage/v1/object/public/reportes/' || p_uid::text || '/' in p_url) > 0;
$$;

-- Perfil automático al registrarse (correo o Google).
create function interno.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_nombre text;
  v_telefono text;
begin
  v_nombre := coalesce(
    nullif(trim(v_meta ->> 'nombre'), ''),
    nullif(trim(v_meta ->> 'full_name'), ''),
    nullif(trim(v_meta ->> 'name'), ''),
    split_part(coalesce(new.email, 'vecino'), '@', 1)
  );
  v_telefono := nullif(regexp_replace(coalesce(v_meta ->> 'telefono', ''), '\s', '', 'g'), '');
  insert into public.perfiles (id, nombre, telefono) values (new.id, left(v_nombre, 80), v_telefono);
  return new;
end $$;

create trigger crear_perfil_al_registrarse
  after insert on auth.users
  for each row execute function interno.crear_perfil();

grant usage on schema interno to supabase_auth_admin;
grant execute on function interno.crear_perfil() to supabase_auth_admin;

-- Al eliminar una cuenta, sus alertas y comentarios quedan publicados como "Anónimo".
create function interno.anonimizar_autor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.reportes r set creado_por_nombre = 'Anónimo' where r.creado_por = old.id;
  update public.comentarios c set nombre = 'Anónimo' where c.usuario_id = old.id;
  return old;
end $$;

create trigger anonimizar_autor
  before delete on public.perfiles
  for each row execute function interno.anonimizar_autor();

-- Aviso push: al crear una alerta se llama a la función notificar-reporte.
create function interno.avisar_reporte_nuevo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_url text;
begin
  select a.valor into v_url from interno.ajustes a where a.clave = 'url_funciones';
  if v_url is not null then
    perform net.http_post(
      url := v_url || '/notificar-reporte',
      body := jsonb_build_object('id', new.id),
      headers := jsonb_build_object('Content-Type', 'application/json'),
      timeout_milliseconds := 5000
    );
  end if;
  return new;
end $$;

create trigger avisar_reporte_nuevo
  after insert on public.reportes
  for each row execute function interno.avisar_reporte_nuevo();

-- -----------------------------------------------------------------------------
-- Funciones de la app: alertas
-- -----------------------------------------------------------------------------

-- Alertas vigentes más cercanas (máx. 50), ordenadas por distancia.
create function public.reportes_cercanos(p_lat double precision, p_lng double precision, p_radio_km double precision default 5)
returns jsonb
language sql stable security definer set search_path = '' as $$
  with punto as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  ),
  cerca as (
    select r, extensions.st_distance(r.ubicacion, punto.g) as d
    from public.reportes r, punto
    where not r.archivado
      and r.expira_en > now()
      and extensions.st_dwithin(r.ubicacion, punto.g, least(greatest(coalesce(p_radio_km, 5), 0.1), 500) * 1000)
    order by r.ubicacion operator(extensions.<->) punto.g
    limit 50
  )
  select coalesce(jsonb_agg(interno.fila_reporte(cerca.r) order by cerca.d), '[]'::jsonb) from cerca;
$$;

create function public.crear_reporte(
  p_tipo text,
  p_lat double precision,
  p_lng double precision,
  p_descripcion text default null,
  p_imagen_url text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
  v_tipo public.tipos_reporte;
  v_perfil public.perfiles;
  v_premium boolean;
  v_punto extensions.geography;
  v_hoy integer;
  v_desc text := nullif(trim(p_descripcion), '');
  v_reporte public.reportes;
begin
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'La ubicación de la alerta no es válida.' using errcode = 'RU400';
  end if;

  select * into v_tipo from public.tipos_reporte t where t.tipo = p_tipo;
  if not found then
    raise exception 'Ese tipo de alerta no existe.' using errcode = 'RU400';
  end if;

  select * into v_perfil from public.perfiles p where p.id = v_uid;
  if not found then
    raise exception 'No encontramos tu perfil. Cierra sesión y vuelve a entrar.' using errcode = 'RU404';
  end if;

  v_premium := coalesce(v_perfil.premium_hasta > now(), false);
  v_punto := extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography;

  -- Anti-spam: misma alerta del mismo autor a menos de 200 m en los últimos 30 minutos.
  if exists (
    select 1 from public.reportes r
    where r.creado_por = v_uid
      and r.tipo = p_tipo
      and r.creado_en > now() - interval '30 minutes'
      and extensions.st_dwithin(r.ubicacion, v_punto, 200)
  ) then
    raise exception 'Ya reportaste esta alerta en esta zona hace poco. Espera 30 minutos.' using errcode = 'RU429';
  end if;

  -- Cuentas gratuitas: 5 alertas por día (hora de Chile).
  if not v_premium then
    select count(*) into v_hoy from public.reportes r
    where r.creado_por = v_uid and r.creado_en >= interno.inicio_del_dia();
    if v_hoy >= 5 then
      raise exception 'Llegaste al límite de 5 alertas de hoy. Con Premium no tienes límite.' using errcode = 'RU429';
    end if;
  end if;

  -- La descripción propia es de Premium; el texto automático ("Reporte de …") no se guarda.
  if v_desc is not null and (not v_premium or v_desc ~* '^Reporte de ') then
    v_desc := null;
  end if;
  if char_length(v_desc) > 200 then
    raise exception 'La descripción puede tener hasta 200 caracteres.' using errcode = 'RU400';
  end if;

  if p_imagen_url is not null then
    if not v_premium then
      raise exception 'Adjuntar fotos es parte de Premium.' using errcode = 'RU403';
    end if;
    if not interno.foto_valida(p_imagen_url, v_uid) then
      raise exception 'La foto no es válida.' using errcode = 'RU400';
    end if;
  end if;

  insert into public.reportes (tipo, categoria, descripcion, lat, lng, creado_por, creado_por_nombre, imagen_url, expira_en)
  values (
    p_tipo, v_tipo.categoria, v_desc, p_lat, p_lng, v_uid, v_perfil.nombre, p_imagen_url,
    now() + make_interval(hours => v_tipo.horas_expiracion)
  )
  returning * into v_reporte;

  return interno.fila_reporte(v_reporte);
end $$;

create function public.confirmar_reporte(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
  v_rep public.reportes;
begin
  select * into v_rep from public.reportes r where r.id = p_id for update;
  if not found or v_rep.archivado then
    raise exception 'Esta alerta ya no está disponible.' using errcode = 'RU404';
  end if;
  if v_rep.creado_por = v_uid then
    raise exception 'No puedes confirmar tu propia alerta.' using errcode = 'RU403';
  end if;

  insert into public.confirmaciones (reporte_id, usuario_id) values (p_id, v_uid) on conflict do nothing;
  if not found then
    raise exception 'Ya confirmaste esta alerta.' using errcode = 'RU409';
  end if;

  update public.reportes r set
    confirmaciones = r.confirmaciones + 1,
    estado = case when r.estado = 'no_confirmado' and r.confirmaciones + 1 >= 3 then 'confirmado' else r.estado end,
    actualizado_en = now()
  where r.id = p_id
  returning * into v_rep;

  return interno.fila_reporte(v_rep);
end $$;

create function public.reportar_falso(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
  v_rep public.reportes;
begin
  select * into v_rep from public.reportes r where r.id = p_id for update;
  if not found or v_rep.archivado then
    raise exception 'Esta alerta ya no está disponible.' using errcode = 'RU404';
  end if;
  if v_rep.creado_por = v_uid then
    raise exception 'Si tu alerta ya no aplica, elimínala.' using errcode = 'RU403';
  end if;

  insert into public.marcas_falso (reporte_id, usuario_id) values (p_id, v_uid) on conflict do nothing;
  if not found then
    raise exception 'Ya marcaste esta alerta como falsa.' using errcode = 'RU409';
  end if;

  -- Con 3 marcas la alerta se considera falsa y deja de mostrarse.
  update public.reportes r set
    reportes_falsos = r.reportes_falsos + 1,
    estado = case when r.reportes_falsos + 1 >= 3 then 'falso' else r.estado end,
    archivado = r.archivado or r.reportes_falsos + 1 >= 3,
    actualizado_en = now()
  where r.id = p_id
  returning * into v_rep;

  return interno.fila_reporte(v_rep);
end $$;

-- Reacción por persona y tipo; tocar de nuevo la quita.
create function public.reaccionar(p_id uuid, p_tipo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
  v_delta integer;
  v_rep public.reportes;
begin
  if p_tipo not in ('like', 'urgente', 'peligro') then
    raise exception 'Esa reacción no existe.' using errcode = 'RU400';
  end if;
  perform 1 from public.reportes r where r.id = p_id and not r.archivado for update;
  if not found then
    raise exception 'Esta alerta ya no está disponible.' using errcode = 'RU404';
  end if;

  delete from public.reacciones x where x.reporte_id = p_id and x.usuario_id = v_uid and x.tipo = p_tipo;
  if found then
    v_delta := -1;
  else
    insert into public.reacciones (reporte_id, usuario_id, tipo) values (p_id, v_uid, p_tipo);
    v_delta := 1;
  end if;

  update public.reportes r set
    reaccion_like = r.reaccion_like + case when p_tipo = 'like' then v_delta else 0 end,
    reaccion_urgente = r.reaccion_urgente + case when p_tipo = 'urgente' then v_delta else 0 end,
    reaccion_peligro = r.reaccion_peligro + case when p_tipo = 'peligro' then v_delta else 0 end,
    actualizado_en = now()
  where r.id = p_id
  returning * into v_rep;

  return jsonb_build_object(
    'activa', v_delta = 1,
    'reacciones', jsonb_build_object('like', v_rep.reaccion_like, 'urgente', v_rep.reaccion_urgente, 'peligro', v_rep.reaccion_peligro)
  );
end $$;

create function public.comentar(p_id uuid, p_texto text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
  v_texto text := trim(p_texto);
  v_nombre text;
  v_com public.comentarios;
begin
  if v_texto is null or v_texto = '' then
    raise exception 'El comentario no puede estar vacío.' using errcode = 'RU400';
  end if;
  if char_length(v_texto) > 300 then
    raise exception 'El comentario puede tener hasta 300 caracteres.' using errcode = 'RU400';
  end if;
  perform 1 from public.reportes r where r.id = p_id and not r.archivado;
  if not found then
    raise exception 'Esta alerta ya no está disponible.' using errcode = 'RU404';
  end if;

  select p.nombre into v_nombre from public.perfiles p where p.id = v_uid;
  insert into public.comentarios (reporte_id, usuario_id, nombre, texto)
  values (p_id, v_uid, coalesce(v_nombre, 'Vecino'), v_texto)
  returning * into v_com;

  update public.reportes r set comentarios_count = r.comentarios_count + 1, actualizado_en = now() where r.id = p_id;

  return to_jsonb(v_com);
end $$;

create function public.editar_reporte(p_id uuid, p_descripcion text default null, p_imagen_url text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
  v_desc text := nullif(trim(p_descripcion), '');
  v_rep public.reportes;
begin
  select * into v_rep from public.reportes r where r.id = p_id for update;
  if not found then
    raise exception 'Esta alerta ya no existe.' using errcode = 'RU404';
  end if;
  if v_rep.creado_por is distinct from v_uid then
    raise exception 'Solo quien creó la alerta puede editarla.' using errcode = 'RU403';
  end if;
  if char_length(v_desc) > 200 then
    raise exception 'La descripción puede tener hasta 200 caracteres.' using errcode = 'RU400';
  end if;
  if p_imagen_url is not null then
    if not interno.es_premium(v_uid) then
      raise exception 'Adjuntar fotos es parte de Premium.' using errcode = 'RU403';
    end if;
    if not interno.foto_valida(p_imagen_url, v_uid) then
      raise exception 'La foto no es válida.' using errcode = 'RU400';
    end if;
  end if;

  update public.reportes r set
    descripcion = coalesce(v_desc, r.descripcion),
    imagen_url = coalesce(p_imagen_url, r.imagen_url),
    actualizado_en = now()
  where r.id = p_id
  returning * into v_rep;

  return interno.fila_reporte(v_rep);
end $$;

-- Eliminar = archivar (deja de verse, pero cuenta en las estadísticas del autor).
create function public.eliminar_reporte(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
  v_rep public.reportes;
begin
  select * into v_rep from public.reportes r where r.id = p_id for update;
  if not found then
    raise exception 'Esta alerta ya no existe.' using errcode = 'RU404';
  end if;
  if v_rep.creado_por is distinct from v_uid then
    raise exception 'Solo quien creó la alerta puede eliminarla.' using errcode = 'RU403';
  end if;

  update public.reportes r set archivado = true, actualizado_en = now() where r.id = p_id returning * into v_rep;
  return interno.fila_reporte(v_rep);
end $$;

create function public.mis_reportes() returns jsonb
language sql stable security definer set search_path = '' as $$
  with mios as (
    select r from public.reportes r
    where r.creado_por = interno.exigir_sesion()
    order by r.creado_en desc
    limit 1000
  )
  select coalesce(jsonb_agg(interno.fila_reporte(mios.r) order by (mios.r).creado_en desc), '[]'::jsonb) from mios;
$$;

-- -----------------------------------------------------------------------------
-- Funciones de la app: cuenta
-- -----------------------------------------------------------------------------
create function public.mi_perfil() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id,
    'nombre', p.nombre,
    'email', u.email,
    'telefono', p.telefono,
    'rol', p.rol,
    'premium', coalesce(p.premium_hasta > now(), false),
    'premiumHasta', p.premium_hasta,
    'notificacionesActivas', p.notificaciones_activas
  )
  from public.perfiles p
  join auth.users u on u.id = p.id
  where p.id = interno.exigir_sesion();
$$;

create function public.limite_reportes() returns jsonb
language sql stable security definer set search_path = '' as $$
  with yo as (select interno.exigir_sesion() as uid),
  datos as (
    select
      interno.es_premium(yo.uid) as premium,
      (select p.premium_hasta from public.perfiles p where p.id = yo.uid) as hasta,
      (select count(*)::integer from public.reportes r where r.creado_por = yo.uid and r.creado_en >= interno.inicio_del_dia()) as hoy
    from yo
  )
  select jsonb_build_object(
    'es_premium', datos.premium,
    'premiumHasta', datos.hasta,
    'limite', 5,
    'reportes_hoy', datos.hoy,
    'restantes', case when datos.premium then -1 else greatest(0, 5 - datos.hoy) end
  )
  from datos;
$$;

create function public.actualizar_ubicacion(p_lat double precision, p_lng double precision) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
begin
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Ubicación no válida.' using errcode = 'RU400';
  end if;
  update public.perfiles p set
    ubicacion = extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    ubicacion_en = now()
  where p.id = v_uid;
end $$;

create function public.guardar_push_token(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
  v_token text := nullif(trim(p_token), '');
begin
  -- Un teléfono recibe avisos de una sola cuenta: la última que inició sesión en él.
  if v_token is not null then
    update public.perfiles p set push_token = null where p.push_token = v_token and p.id <> v_uid;
  end if;
  update public.perfiles p set push_token = v_token where p.id = v_uid;
end $$;

create function public.configurar_notificaciones(p_activas boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := interno.exigir_sesion();
begin
  update public.perfiles p set notificaciones_activas = coalesce(p_activas, true) where p.id = v_uid;
  return coalesce(p_activas, true);
end $$;

-- Para avisar antes de registrar si el teléfono ya está en uso.
create function public.telefono_registrado(p_telefono text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfiles p
    where p.telefono = nullif(regexp_replace(coalesce(p_telefono, ''), '\s', '', 'g'), '')
  );
$$;

-- -----------------------------------------------------------------------------
-- Funciones de servicio (solo Edge Functions con la clave de servicio)
-- -----------------------------------------------------------------------------

-- Marca la alerta como avisada (una sola vez) y devuelve a quién avisar.
create function public.preparar_aviso(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_rep public.reportes;
  v_radio double precision;
  v_etiqueta text;
  v_tokens jsonb;
begin
  update public.reportes r set notificado_en = now()
  where r.id = p_id and r.notificado_en is null and r.creado_en > now() - interval '10 minutes'
  returning * into v_rep;
  if not found then
    return null;
  end if;

  v_radio := coalesce((select a.valor::double precision from interno.ajustes a where a.clave = 'radio_aviso_m'), 50000);
  select t.etiqueta into v_etiqueta from public.tipos_reporte t where t.tipo = v_rep.tipo;

  select coalesce(jsonb_agg(distinct p.push_token), '[]'::jsonb) into v_tokens
  from public.perfiles p
  where p.push_token is not null
    and p.notificaciones_activas
    and p.id is distinct from v_rep.creado_por
    and p.ubicacion is not null
    and extensions.st_dwithin(p.ubicacion, v_rep.ubicacion, v_radio);

  return jsonb_build_object(
    'id', v_rep.id, 'tipo', v_rep.tipo, 'etiqueta', coalesce(v_etiqueta, v_rep.tipo),
    'lat', v_rep.lat, 'lng', v_rep.lng, 'tokens', v_tokens
  );
end $$;

create function public.quitar_push_tokens(p_tokens text[]) returns void
language sql security definer set search_path = '' as $$
  update public.perfiles p set push_token = null where p.push_token = any (p_tokens);
$$;

-- Acredita un pago de Flow una sola vez: status 2 = pagado, 3 = rechazado, 4 = anulado.
create function public.acreditar_pago(p_orden text, p_estado integer, p_monto numeric, p_detalle jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_pago public.pagos;
begin
  select * into v_pago from public.pagos g where g.commerce_order = p_orden for update;
  if not found then
    return jsonb_build_object('ok', false, 'motivo', 'orden desconocida');
  end if;
  if v_pago.estado <> 'pendiente' then
    return jsonb_build_object('ok', true, 'motivo', 'ya procesada', 'estado', v_pago.estado);
  end if;

  if p_estado = 2 then
    if p_monto is distinct from v_pago.monto then
      update public.pagos g set detalle = p_detalle where g.commerce_order = p_orden;
      return jsonb_build_object('ok', false, 'motivo', 'monto distinto');
    end if;
    update public.pagos g set estado = 'pagado', pagado_en = now(), detalle = p_detalle where g.commerce_order = p_orden;
    update public.perfiles p set
      premium_desde = case when p.premium_hasta is null or p.premium_hasta < now() then now() else p.premium_desde end,
      premium_hasta = greatest(coalesce(p.premium_hasta, now()), now()) + interval '30 days'
    where p.id = v_pago.usuario_id;
    return jsonb_build_object('ok', true, 'estado', 'pagado');
  elsif p_estado in (3, 4) then
    update public.pagos g set
      estado = case when p_estado = 3 then 'rechazado' else 'anulado' end,
      detalle = p_detalle
    where g.commerce_order = p_orden;
    return jsonb_build_object('ok', true, 'estado', case when p_estado = 3 then 'rechazado' else 'anulado' end);
  end if;

  return jsonb_build_object('ok', true, 'estado', 'pendiente');
end $$;

-- -----------------------------------------------------------------------------
-- Estadísticas (panel de análisis y API de pago con clave)
-- -----------------------------------------------------------------------------

-- Base: todas las alertas salvo las que su autor eliminó (las falsas sí cuentan).
create function interno.base_estadisticas(p_desde date, p_hasta date, p_categoria text)
returns setof public.reportes
language sql stable set search_path = '' as $$
  select * from public.reportes r
  where (r.estado = 'falso' or not r.archivado)
    and (p_categoria is null or r.categoria = p_categoria)
    and (p_desde is null or r.creado_en >= p_desde::timestamp at time zone 'America/Santiago')
    and (p_hasta is null or r.creado_en < (p_hasta + 1)::timestamp at time zone 'America/Santiago');
$$;

-- Mismas consultas y formato ({ _id, total, … }) que la API anterior.
create function interno.estadisticas(p_consulta text, p_desde date, p_hasta date, p_categoria text) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v jsonb;
begin
  if p_consulta = 'resumen' then
    select jsonb_build_object(
      'total', count(*),
      'confirmados', count(*) filter (where b.estado = 'confirmado'),
      'falsos', count(*) filter (where b.estado = 'falso'),
      'pendientes', count(*) filter (where b.estado = 'no_confirmado'),
      'hoy', count(*) filter (where b.creado_en >= interno.inicio_del_dia())
    ) into v
    from interno.base_estadisticas(p_desde, p_hasta, p_categoria) b;
    return v;
  elsif p_consulta = 'reportes-por-dia' then
    select jsonb_agg(jsonb_build_object('_id', x.dia, 'total', x.total, 'confirmados', x.confirmados, 'falsos', x.falsos) order by x.dia) into v
    from (
      select to_char(b.creado_en at time zone 'America/Santiago', 'YYYY-MM-DD') as dia,
        count(*) as total,
        count(*) filter (where b.estado = 'confirmado') as confirmados,
        count(*) filter (where b.estado = 'falso') as falsos
      from interno.base_estadisticas(p_desde, p_hasta, p_categoria) b
      group by 1
    ) x;
  elsif p_consulta = 'por-categoria' then
    select jsonb_agg(jsonb_build_object('_id', x.categoria, 'total', x.total) order by x.total desc) into v
    from (
      select b.categoria, count(*) as total
      from interno.base_estadisticas(p_desde, p_hasta, p_categoria) b
      group by 1
    ) x;
  elsif p_consulta = 'por-region' then
    select jsonb_agg(jsonb_build_object('_id', x.categoria, 'total', x.total, 'lat', x.lat, 'lng', x.lng) order by x.total desc) into v
    from (
      select b.categoria, count(*) as total, avg(b.lat) as lat, avg(b.lng) as lng
      from interno.base_estadisticas(p_desde, p_hasta, p_categoria) b
      group by 1
    ) x;
  elsif p_consulta = 'por-horario' then
    select jsonb_agg(jsonb_build_object('_id', x.hora, 'total', x.total) order by x.hora) into v
    from (
      select extract(hour from b.creado_en at time zone 'America/Santiago')::integer as hora, count(*) as total
      from interno.base_estadisticas(p_desde, p_hasta, p_categoria) b
      group by 1
    ) x;
  elsif p_consulta = 'top-usuarios' then
    select jsonb_agg(jsonb_build_object('_id', x.nombre, 'total', x.total) order by x.total desc) into v
    from (
      select b.creado_por_nombre as nombre, count(*) as total
      from interno.base_estadisticas(p_desde, p_hasta, p_categoria) b
      group by 1
      order by 2 desc
      limit 20
    ) x;
  else
    raise exception 'Consulta no encontrada.' using errcode = 'RU404';
  end if;

  return coalesce(v, '[]'::jsonb);
end $$;

create function public.estadisticas_admin(
  p_consulta text, p_desde date default null, p_hasta date default null, p_categoria text default null
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform interno.exigir_admin();
  return interno.estadisticas(p_consulta, p_desde, p_hasta, nullif(p_categoria, ''));
end $$;

-- Para la Edge Function estadisticas: valida la clave, cuenta el uso y responde.
create function public.estadisticas_con_clave(
  p_clave text, p_consulta text, p_desde date default null, p_hasta date default null, p_categoria text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_key public.api_keys;
begin
  select * into v_key from public.api_keys k
  where k.hash = encode(extensions.digest(coalesce(p_clave, ''), 'sha256'), 'hex')
  for update;
  if not found or not v_key.activo then
    raise exception 'API key inválida o desactivada.' using errcode = 'RU403';
  end if;
  if v_key.requests_realizados >= v_key.limite_requests then
    raise exception 'Esta API key llegó a su límite de consultas.' using errcode = 'RU429';
  end if;

  update public.api_keys k set requests_realizados = k.requests_realizados + 1 where k.id = v_key.id;
  return interno.estadisticas(p_consulta, p_desde, p_hasta, nullif(p_categoria, ''));
end $$;

-- -----------------------------------------------------------------------------
-- Funciones del panel de administración
-- -----------------------------------------------------------------------------
create function public.admin_listar_api_keys() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform interno.exigir_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', k.id, 'nombre', k.nombre, 'prefijo', k.prefijo, 'activo', k.activo,
      'limite_requests', k.limite_requests, 'requests_realizados', k.requests_realizados, 'creado_en', k.creado_en
    ) order by k.creado_en desc)
    from public.api_keys k
  ), '[]'::jsonb);
end $$;

create function public.admin_crear_api_key(p_nombre text, p_limite integer default 10000) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clave text := 'ru_' || encode(extensions.gen_random_bytes(24), 'hex');
  v_key public.api_keys;
begin
  perform interno.exigir_admin();
  if nullif(trim(p_nombre), '') is null then
    raise exception 'Escribe el nombre del cliente.' using errcode = 'RU400';
  end if;
  insert into public.api_keys (nombre, prefijo, hash, limite_requests)
  values (trim(p_nombre), left(v_clave, 11), encode(extensions.digest(v_clave, 'sha256'), 'hex'), greatest(coalesce(p_limite, 10000), 1))
  returning * into v_key;
  -- La clave completa se devuelve solo esta vez.
  return jsonb_build_object('id', v_key.id, 'nombre', v_key.nombre, 'clave', v_clave);
end $$;

create function public.admin_cambiar_api_key(p_id uuid, p_activo boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform interno.exigir_admin();
  update public.api_keys k set activo = p_activo where k.id = p_id;
end $$;

create function public.admin_reiniciar_api_key(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform interno.exigir_admin();
  update public.api_keys k set requests_realizados = 0 where k.id = p_id;
end $$;

create function public.admin_eliminar_api_key(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform interno.exigir_admin();
  delete from public.api_keys k where k.id = p_id;
end $$;

-- Para regalar o probar Premium sin pasar por Flow.
create function public.admin_dar_premium(p_email text, p_dias integer default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid;
  v_hasta timestamptz;
begin
  perform interno.exigir_admin();
  select u.id into v_uid from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_uid is null then
    raise exception 'No hay una cuenta con ese correo.' using errcode = 'RU404';
  end if;
  update public.perfiles p set
    premium_desde = case when p.premium_hasta is null or p.premium_hasta < now() then now() else p.premium_desde end,
    premium_hasta = greatest(coalesce(p.premium_hasta, now()), now()) + make_interval(days => greatest(coalesce(p_dias, 30), 1))
  where p.id = v_uid
  returning p.premium_hasta into v_hasta;
  return jsonb_build_object('email', p_email, 'premiumHasta', v_hasta);
end $$;

-- -----------------------------------------------------------------------------
-- Permisos de ejecución
-- -----------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema interno from public, anon, authenticated;

grant execute on function public.reportes_cercanos(double precision, double precision, double precision) to anon, authenticated;
grant execute on function public.telefono_registrado(text) to anon, authenticated;

grant execute on function
  public.crear_reporte(text, double precision, double precision, text, text),
  public.confirmar_reporte(uuid),
  public.reportar_falso(uuid),
  public.reaccionar(uuid, text),
  public.comentar(uuid, text),
  public.editar_reporte(uuid, text, text),
  public.eliminar_reporte(uuid),
  public.mis_reportes(),
  public.mi_perfil(),
  public.limite_reportes(),
  public.actualizar_ubicacion(double precision, double precision),
  public.guardar_push_token(text),
  public.configurar_notificaciones(boolean),
  public.estadisticas_admin(text, date, date, text),
  public.admin_listar_api_keys(),
  public.admin_crear_api_key(text, integer),
  public.admin_cambiar_api_key(uuid, boolean),
  public.admin_reiniciar_api_key(uuid),
  public.admin_eliminar_api_key(uuid),
  public.admin_dar_premium(text, integer)
to authenticated;

grant execute on function
  public.preparar_aviso(uuid),
  public.quitar_push_tokens(text[]),
  public.acreditar_pago(text, integer, numeric, jsonb),
  public.estadisticas_con_clave(text, text, date, date, text)
to service_role;

-- -----------------------------------------------------------------------------
-- Fotos (Storage): lectura pública; suben solo cuentas Premium, a su carpeta.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reportes', 'reportes', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create function public.soy_premium() returns boolean
language sql stable security definer set search_path = '' as $$
  select interno.es_premium(auth.uid());
$$;
revoke execute on function public.soy_premium() from public, anon;
grant execute on function public.soy_premium() to authenticated;

create policy "Premium sube fotos a su carpeta" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'reportes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.soy_premium())
  );

-- -----------------------------------------------------------------------------
-- Tiempo real: la app escucha altas y cambios de alertas.
-- -----------------------------------------------------------------------------
alter publication supabase_realtime add table public.reportes;
