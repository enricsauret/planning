# Notas para trabajar en Planning (para Claude)

Webapp familiar para planificar quién va a buscar a Àlex y a Marc cada día (lunes a viernes).
Contexto completo: `docs/CONTEXTO.md`.

- Hablar siempre en **castellano**, también en los mensajes intermedios.
- **Publicar directo** (git push) si no hay dudas. Parar solo ante algo irreversible o con opciones razonables distintas.
  Juntar trabajo antes de subir (cada subida es un despliegue del plan gratuito de Vercel).
- Autor de los commits: `Enric Sauret <enricsauret@users.noreply.github.com>` (Vercel Hobby no despliega con otro autor).
  Mensajes de commit en castellano.
- Base de datos en **Neon** (no Supabase). Esquema en `db/schema.sql` (se puede ejecutar entero las veces que haga falta,
  no borra datos). Si cambia, recordar a Enric que lo pegue entero en el SQL Editor de Neon.
- Por cada cambio, solo `npm run build`. **No pasar pruebas por iniciativa propia.**
- Estructura (MVVM ligero): `src/features/<pantalla>/` con `*.vm.ts` (lógica) y `*.view.tsx` (solo pinta);
  lo común en `src/core/` (api, fechas, familia, avisos) y `src/ui/`. Servidor en `api/` (funciones de Vercel;
  `api/_lib.js` es lo común y no es una función). Máximo 12 funciones en el plan gratuito: agrupar por `?a=`.
- Colores: avis verde, yayos naranja, «nosotros» gris. Sin horas ni lugares de recogida (ya se saben).
- Avisos: al pulsar «Planificar y avisar» (semana nueva o cambios) a los 4; y a las 12:00 solo a la pareja que recoge.
