-- Padres y PIN de cada uno. Cambia lo que está entre <...> antes de ejecutarlo en Neon.
-- (Los nombres tienen que ser distintos entre sí: el avi ya se llama «Enric».)

insert into people (name, role) values
  ('<NOMBRE PAPÁ, p. ej. Enric (papá)>', 'padres'),
  ('<NOMBRE MAMÁ>', 'padres')
on conflict (name) do nothing;

-- PIN de 4 números para cada uno (distintos o iguales, como quieras)
select set_pin('Miguel', '<PIN>');
select set_pin('Ana', '<PIN>');
select set_pin('Enric', '<PIN>');
select set_pin('Dolors', '<PIN>');
select set_pin('<NOMBRE PAPÁ, p. ej. Enric (papá)>', '<PIN>');
select set_pin('<NOMBRE MAMÁ>', '<PIN>');
