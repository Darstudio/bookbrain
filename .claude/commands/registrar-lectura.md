---
description: Convierte notas sueltas de lectura en fichas enlazadas
argument-hint: <libro> <notas de lo que leí>
---

Registra una sesión de lectura en Bookbrain a partir de estas notas: $ARGUMENTS

1. Identifica el libro. Búscalo en `src/content/libros/` por slug, título o `alias`. Si no existe, créalo con `corepack pnpm nueva-ficha libro "<Título>"`.
2. Actualiza la ficha del libro:
   - `estado_lectura` (`leyendo` al empezar, `leido` al terminar) y `lectura.inicio` / `lectura.fin`.
   - Agrega mis notas al cuerpo con mi estilo (primera persona, sin guion largo, citas con página: > «Texto» (p. 123)). Si cito, revisa que `edicion_leida` esté puesta.
3. Por cada personaje, lugar o concepto que aparezca en las notas:
   - Si ya tiene ficha (busca también por `alias`), complétala si hay algo nuevo.
   - Si no tiene y es importante, créala con `corepack pnpm nueva-ficha`. Si es una mención de paso, déjala como `[[wikilink]]` por plantar.
   - Agrega su slug a la lista correspondiente del libro (`personajes`, `lugares`, `conceptos`). No repitas la relación en el otro lado.
   - Las relaciones entre personajes van en `relaciones: [{ con: <slug>, tipo: mentor | rival | familia | ... }]` de uno solo de los dos.
4. Si una nota que ya revisaste a fondo cambia mucho, actualiza `cuidada` a la fecha de hoy y considera subir su madurez (`semilla` → `brote` → `arbol`).
5. Si algo del texto viene de `biblioteca/`, solo lee de ahí: nunca copies archivos de esa carpeta a `src/` ni a `public/`.
6. Corre `corepack pnpm enlaces`, `corepack pnpm check` y `corepack pnpm build`, y corrige lo que falle.
7. Termina con una lista corta: fichas creadas, fichas actualizadas y enlaces que quedaron por plantar. No hagas commit salvo que te lo pida.
