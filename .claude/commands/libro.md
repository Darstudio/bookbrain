---
description: Prepara un libro completo en el jardín (ficha, resumen, personajes, lugares, conceptos, línea y mapa) y lo deja listo para validar
argument-hint: "Título" [hasta el capítulo N | terminado]
---

Prepara en Bookbrain el libro: $ARGUMENTS

Diego no escribe nada en esta etapa: yo preparo todo, Diego valida y su reseña personal viene después. Sigue la sección "Cómo trabajamos" de `CLAUDE.md`.

## 1. Alcance

- Si el libro ya tiene ficha (búscala por slug, título o `alias`), actualízala en vez de crear otra.
- Si Diego no dijo hasta dónde va y el libro no está terminado, pregúntale una sola vez hasta qué capítulo cubrir, para no adelantarle nada. Si dice "terminado", cubre el libro completo.

## 2. Fuentes

- Si el libro está en `biblioteca/`, léelo de ahí: es la fuente principal y la única de la que salen citas con página. Nunca copies nada de esa carpeta a `src/` ni a `public/`.
- Si no está, usa lo que sabes del libro. No inventes citas ni números de página. Lo que no tengas seguro (un capítulo, una fecha, un parentesco) déjalo fuera o pregúntalo en la validación.

## 3. Lo que se prepara

Todo lo nuevo lleva `madurez: semilla` y `plantada` con la fecha de hoy. Para crear cada archivo usa `corepack pnpm nueva-ficha <tipo> "Título"`.

- **Libro:** autoría, año, `estado_lectura`, `edicion_leida` (si se conoce), etiquetas y un `resumen` de hasta 280 caracteres. En el cuerpo, una sección `## De qué trata` (2 a 4 párrafos) y, si aporta, `## Estructura` o `## Temas`. Al final, siempre `## Reseña personal de Diego` con `*Pendiente.*` (la plantilla ya la trae); si la ficha ya tenía una reseña escrita, no la toques. Lista sus `personajes`, `lugares` y `conceptos`.
- **Personajes:** los importantes hasta donde llega el alcance. Cada uno con un `resumen`, 1 o 2 párrafos y sus `relaciones` (declaradas en un solo lado).
- **Lugares:** marca si son reales; los reales llevan `coordenadas`.
- **Conceptos:** 2 a 4 temas del libro. Si un concepto ya existe en el jardín (por ejemplo `la-memoria`), enlázalo en vez de crear otro.
- **Línea de tiempo** narrativa (`linea-de-<algo>`) si la historia tiene una secuencia que vale la pena seguir. Pon capítulo solo cuando lo sepas con seguridad.
- **Mapa real** (`ruta-de-<algo>` o `mapa-de-<algo>`) si hay al menos 3 lugares reales. Los mapas ficticios necesitan una imagen propia o con licencia abierta: no los hagas si no la hay, y solo menciona que se podrían agregar.
- Lo que se nombra de pasada queda como `[[wikilink]]` por plantar, sin ficha.

## 4. Estilo

- Todo en tercera persona ("La novela sigue a…"), sin marcar quién lo preparó. Nada de opiniones ni valoraciones a nombre de Diego: eso va solo en su reseña.
- Sin guion largo (—). Español neutro.
- Sin spoilers más allá del alcance acordado.

## 5. Revisión y validación

1. Corre `corepack pnpm enlaces`, `corepack pnpm check` y `corepack pnpm build`, y corrige lo que falle.
2. Levanta `corepack pnpm preview` y dale a Diego los enlaces locales (`http://localhost:4321/bookbrain/...`) del libro y de lo nuevo.
3. Muéstrale una lista corta: fichas creadas, fichas que ya existían y se actualizaron, enlaces que quedaron por plantar, y cualquier dato del que no estés seguro.
4. Espera su validación. Si pide cambios, aplícalos y vuelve a mostrar.
5. Solo cuando diga que está bien: commit en español, push a `Darstudio/bookbrain` (revisa antes con `gh auth status` que la cuenta activa sea Darstudio) y verifica que el despliegue quedó publicado.
