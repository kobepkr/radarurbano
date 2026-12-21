-- Los proyectos nuevos de Supabase no dan acceso automático a las tablas de public:
-- se otorga explícito. RLS sigue decidiendo qué filas ve cada uno, y nadie escribe desde la app.
grant usage on schema public to anon, authenticated, service_role;

grant select on public.tipos_reporte, public.reportes, public.comentarios to anon, authenticated;
grant select on public.perfiles, public.confirmaciones, public.marcas_falso, public.reacciones, public.pagos
  to authenticated;

-- Las Edge Functions (clave de servicio) registran pagos y administran cuentas.
grant select, insert, update, delete on all tables in schema public to service_role;
