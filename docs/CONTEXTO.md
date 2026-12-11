# Planning — contexto

## Qué es
Webapp (PWA) para que los padres planifiquen cada semana quién va a buscar a los niños:
**Àlex** (cole) y **Marc** (guarde). Los recogen los **yayos** (Miguel y Ana) o **els avis** (Enric y Dolors),
o los padres («nosotros»). Cada día va una sola pareja (o ninguna), que recoge a los dos o solo a uno;
al otro lo recogen los padres. Todos usan Android.

## Quién hace qué
- **Padres**: editan la semana (borrador). Al pulsar **«Planificar y avisar»** se envía la semana y se notifica a los 4.
  Si luego cambian algo, vuelve a salir el botón y se avisa otra vez. Ven «Lo han visto X de 4».
- **Yayos y avis** (cada uno con su PIN): ven lo de hoy, su semana y pulsan **«Visto, cuenta conmigo»** (por persona).
  Si no pueden, avisan por privado (fuera de la app).
- Aviso diario a las **12:00** (lunes a viernes) solo a la pareja que recoge ese día.

## Pantallas
- Cabecera: flechas de semana pegadas a la fecha y, fuera de la semana actual, botón «Esta semana» (sábado y domingo se abre la siguiente).
- Campana flotante «Avisos activados / desactivados» abajo a la derecha (como en la app del ascensor); no hay menú. «Salir» al final.
- Pestaña «Instalar» que asoma arriba en el móvil si la web aún no está instalada como app.

## Cómo está montado
- Front: Preact + TypeScript, empaquetado con esbuild (`build.mjs`) en `dist/`. Tipografía Plus Jakarta Sans.
- Servidor: funciones de Vercel en `api/` (`auth`, `plan`, `push`, `daily`), base de datos **Neon** (`DATABASE_URL`).
- Entrar: eliges quién eres y escribes un PIN de 4 números (cifrado con bcrypt en la base de datos). 5 fallos → 15 min bloqueado.
  La sesión va en una cookie HttpOnly de un año.
- Notificaciones: Web Push (VAPID). El aviso de las 12:00 lo lanza el cron de Vercel a las 10 y 11 UTC; en el plan
  gratuito puede llegar en cualquier minuto de esa hora, por eso llega entre las 12:00 y las 12:59.
- Variables en Vercel: `DATABASE_URL`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`.

## Preparado para más adelante
- Festivos y vacaciones: columna `days.no_school` (aún sin usar en pantalla).

## Pendiente
- Nombre definitivo de la app.
