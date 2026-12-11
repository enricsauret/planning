-- Base de datos de Planning (Neon / Postgres).
-- Se puede ejecutar entero tantas veces como haga falta: no borra datos.

create extension if not exists pgcrypto;

-- Las 6 personas que entran: los padres (editan) y yayos y avis (consultan y dan el «Visto»)
create table if not exists people (
  id serial primary key,
  name text not null unique,
  role text not null check (role in ('padres', 'yayos', 'avis')),
  pin_hash text,                       -- PIN cifrado (nunca en claro)
  failed int not null default 0,       -- intentos fallidos seguidos
  locked_until timestamptz             -- bloqueo tras 5 fallos
);

-- Último «avisar para que mire el planning» que se le ha mandado (para no insistir seguido)
alter table people add column if not exists nudged_at timestamptz;

-- Sesiones abiertas (el móvil guarda el token en una cookie; aquí solo su huella)
create table if not exists sessions (
  token_hash text primary key,
  person_id int not null references people(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

-- Lo que van planificando los padres (borrador): un registro por día
create table if not exists days (
  day date primary key,
  who text check (who in ('yayos', 'avis', 'nosotros')),   -- null = sin asignar
  kids text not null default 'both' check (kids in ('both', 'alex', 'marc')),
  no_school boolean not null default false,                -- festivos y vacaciones: preparado, aún sin usar
  updated_at timestamptz not null default now()
);

-- Lo enviado a yayos y avis: una foto de la semana cada vez que se pulsa «Planificar y avisar»
create table if not exists weeks (
  week_start date primary key,         -- lunes
  version int not null default 0,
  published jsonb,                     -- {"2026-12-14": {"who": "yayos", "kids": "alex"}, ...}
  sent_at timestamptz
);

-- «Visto» de cada persona (vale para la versión enviada que vio)
create table if not exists seen (
  week_start date not null,
  person_id int not null references people(id) on delete cascade,
  version int not null,
  seen_at timestamptz not null default now(),
  primary key (week_start, person_id)
);

-- Móviles que reciben notificaciones
create table if not exists push_subs (
  endpoint text primary key,
  person_id int not null references people(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Para no repetir el aviso de las 12:00 el mismo día
create table if not exists daily_sent (
  day date primary key,
  sent_at timestamptz not null default now()
);

-- Poner o cambiar un PIN:  select set_pin('Ana', '1234');
create or replace function set_pin(p_name text, p_pin text) returns text language plpgsql as $$
begin
  if p_pin !~ '^[0-9]{4}$' then raise exception 'El PIN tiene que ser de 4 números'; end if;
  update people set pin_hash = crypt(p_pin, gen_salt('bf', 8)), failed = 0, locked_until = null where name = p_name;
  if not found then raise exception 'No existe nadie llamado %', p_name; end if;
  return 'PIN cambiado para ' || p_name;
end $$;

-- Comprueba un PIN (lo usa la web al entrar)
create or replace function check_pin(p_id int, p_pin text) returns boolean language sql stable as $$
  select coalesce((select pin_hash is not null and pin_hash = crypt(p_pin, pin_hash) from people where id = p_id), false);
$$;

-- Las personas (solo se crean si no existen)
insert into people (name, role) values
  ('Miguel', 'yayos'), ('Ana', 'yayos'),
  ('Enric', 'avis'), ('Dolors', 'avis')
on conflict (name) do nothing;
