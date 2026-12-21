-- URL de las Edge Functions de este proyecto: la usa el trigger que avisa por push al crear una alerta.
-- Si el proyecto cambia, actualizar esta fila (o agregar una migración nueva con la URL nueva).
insert into interno.ajustes (clave, valor)
values ('url_funciones', 'https://zqadymooqecakoexufch.supabase.co/functions/v1')
on conflict (clave) do update set valor = excluded.valor;
