# Bookbrain

Bookbrain son las lecturas de Diego: fichas de libros, personajes, lugares, conceptos, mapas, líneas de tiempo y audios, enlazadas entre sí. Sitio estático con Astro 7 publicado en GitHub Pages en `https://darstudio.github.io/bookbrain/`.

**Idioma:** todo el contenido, los nombres de campos y los mensajes de commit van en español.

## Cómo trabajamos

Bookbrain es la herramienta de Diego para recordar sus lecturas, no un sitio para difundir. Importa que la arquitectura sirva para reunir reseñas, personajes, mapas e ideas, no la presentación pública.

No es un jardín digital: se descartaron la metáfora (semillas, plantar, podar), la madurez de las notas y los enlaces pendientes. `ARQUITECTURA.md` es la propuesta original y todavía la usa; para eso manda este archivo.

Diego no quiere manejar comandos. Dice qué libro agregar (y hasta dónde va, si lo está leyendo) y Claude se encarga de todo lo demás:

1. **Claude prepara** la ficha del libro con datos y resumen, los personajes, lugares y conceptos, los enlaces y, cuando aplique, la línea de tiempo y el mapa real. Así lo hace `/libro "Título"`, pero basta con que Diego lo pida con sus palabras ("agrega El nombre del viento", "voy por el capítulo 20 de…").
2. **Diego valida.** Claude le muestra los enlaces locales y una lista de lo que cambió y de lo que no tiene seguro. No se publica nada sin su visto bueno.
3. **Claude publica:** checks, commit, push y verificación del despliegue.
4. **La reseña de Diego viene después.** Cada libro termina con `## Reseña personal de Diego` y el texto `*Pendiente.*`; Diego la dicta o la escribe cuando quiera, y Claude solo la pasa en limpio.

El mantenimiento (`pnpm enlaces`, `pnpm revisar`, `pnpm enlazar`) lo corre Claude por su cuenta cuando hace falta; Diego no necesita recordarlo.

## Stack

- Astro 7 con `@astrojs/mdx` y `@astrojs/svelte` (Svelte 5, runes). TypeScript estricto. TypeScript va fijado en 6.x hasta que `@astrojs/check` y `@astrojs/svelte` acepten la 7.
- CSS propio con variables en `src/styles/global.css`. Sin framework de CSS.
- pnpm (fijado en `packageManager`; en esta máquina se ejecuta con `corepack pnpm`). Node 24.
- Los esquemas Zod de las siete colecciones están en `src/content.config.ts`.

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor local en `http://localhost:4321/bookbrain/` |
| `pnpm build` | Build estático en `dist/` y después el índice de Pagefind en `dist/pagefind/`. Falla si un frontmatter no cumple su esquema o si una `reference()` apunta a un slug que no existe |
| `pnpm check` | Revisa tipos y esquemas (`astro check`) |
| `pnpm preview` | Sirve el `dist/` ya construido (la búsqueda solo funciona aquí, no en `pnpm dev`) |
| `pnpm enlaces` | Falla con wikilinks ambiguos, wikilinks a notas que no existen o referencias rotas; reporta las notas sueltas |
| `pnpm nueva-ficha <libro\|personaje\|lugar\|concepto> "Título"` | Crea la ficha desde su plantilla, con fecha de hoy |
| `pnpm enlazar <slug>` | Lista menciones del título o alias de una nota que todavía no son enlace, con el wikilink sugerido. No edita |
| `pnpm revisar` | Notas sueltas o con una sola conexión y libros sin reseña personal. No edita |
| `pnpm picos [archivo]` | Precalcula la forma de onda de los audios de `public/media/audio/` (necesita ffmpeg) |

Comandos de Claude Code en `.claude/commands/`: `/libro` (el flujo completo de arriba), y `/enlazar` y `/revisar` para mantenimiento. Los dos últimos proponen y esperan confirmación antes de editar.

**Regla de cierre:** antes de cada commit se corren `pnpm enlaces`, `pnpm check` y `pnpm build`. No se hace commit si alguno falla.

## Colecciones

| Colección | Carpeta | Formato | Plantilla |
|---|---|---|---|
| libros | `src/content/libros/` | `.md` / `.mdx` | `plantillas/libro.md` |
| personajes | `src/content/personajes/` | `.md` / `.mdx` | `plantillas/personaje.md` |
| lugares | `src/content/lugares/` | `.md` / `.mdx` | `plantillas/lugar.md` |
| conceptos | `src/content/conceptos/` | `.md` / `.mdx` | `plantillas/concepto.md` |
| mapas | `src/content/mapas/` | `.yaml` | `plantillas/mapa.yaml` |
| lineas | `src/content/lineas/` | `.yaml` | `plantillas/linea-tiempo.yaml` |
| audios | `src/content/audios/` | `.yaml` | `plantillas/audio.yaml` |

Campos comunes a toda nota en prosa: `titulo`, `agregada` (fecha en que se agregó), `revisada?`, `etiquetas`, `alias`, `resumen?` (máximo 280 caracteres).

Las relaciones se declaran en un solo lado. Por ejemplo, basta con que el libro liste `personajes: [kvothe]`; los backlinks se calculan en el build.

## Reglas

- **Slugs:** el slug es el nombre del archivo. Va en minúscula, con guiones y sin tildes ni eñes (`cien-anos-de-soledad.md`), y no se repite dentro de su colección. Las etiquetas siguen la misma regla.
- **Wikilinks:** `[[slug]]`, `[[slug|texto visible]]` o `[[Alias]]` (el título y los `alias` también resuelven). Primero se busca por slug y después por alias. Si hay dos coincidencias, el build falla y pide la forma explícita `[[personajes/kvothe]]` (pasa hoy con `pedro-paramo` y `don-quijote`, que son libro y personaje). Solo se enlaza a notas que existen: lo que no tiene ficha va como texto normal (un `[[...]]` a una nota inexistente es error en `pnpm enlaces`). Los `[[...]]` dentro de código no cuentan.
- **Base path:** todo enlace interno, imagen o audio pasa por `url()` o `media()` de `src/lib/url.ts`. Nunca se escribe `href="/..."` a mano, porque el sitio vive en `/bookbrain`.
- **Archivos pesados:** van en `public/media/` (`portadas/`, `mapas/`, `audio/`) y se citan sin el prefijo `media/`. Música y mapas con derechos de autor se enlazan con `url`, no se suben.
- **`biblioteca/`:** guarda los libros digitales de Diego, una carpeta por libro con el mismo slug de su ficha: `biblioteca/<slug-del-libro>/` con el PDF o EPUB y, si hay, `imagenes/` (mapas, fotos y otras referencias que Diego consultó). Está en `.gitignore`: nunca se hace commit ni se copia nada de esa carpeta a `src/` o `public/`. Se lee para tomar notas y citas.
- **JavaScript a demanda:** los componentes estáticos van en `src/components/astro/`. Las islas interactivas van en `src/components/islas/` (Svelte) y se hidratan solo en las páginas que las usan.

## Estilo de las notas

- Todo va en tercera persona, sin firmar ni marcar quién lo preparó.
- La única primera persona es la de Diego, dentro de `## Reseña personal de Diego` (al final de cada libro). Claude no escribe opiniones ahí: solo deja `*Pendiente.*` o transcribe lo que Diego dicte.
- Sin guion largo (—). Se usan comas, puntos o paréntesis.
- Las citas llevan página: > «Texto» (p. 123), y la edición se indica en `edicion_leida`. Solo se cita con página lo que sale de `biblioteca/` o lo que Diego dicta; nunca se inventan citas.
- **Citas del libro:** cuando está la versión digital, cada libro lleva una sección `## Citas` con 15 a 25 pasajes, agrupados por capítulo (`### N. Título`) y con una línea en cursiva que diga quién habla y en qué momento. Cada pasaje es de uno o dos párrafos (hasta unas 170 palabras) y se extrae del texto con un script, no se transcribe a mano. El total no pasa de un 2 % del libro, porque el repositorio y el sitio son públicos.
- **Portada y retrato, por defecto:** con cada libro se busca en Wikimedia Commons la portada (mejor la de la primera edición) y una foto de la autora o el autor. Si hay alguna con licencia libre o de dominio público, se agrega sin preguntar, en los campos `portada` y `retrato` (`archivo`, `descripcion`, `credito`, `licencia`, `fuente`), en `public/media/portadas/` y `public/media/retratos/`, a unos 500 px. Siempre con su crédito. Si la autora o el autor ya tiene retrato, se reutiliza. Si no hay portada libre, se usa la de Wikipedia (en inglés suele estar, marcada como «uso legítimo»): se copia en la baja resolución en que viene (unos 250 px de ancho), con `credito` (editorial y año, «vía Wikipedia»), `licencia: uso legítimo, en baja resolución` y `fuente` con el enlace a su página. Diego lo decidió así. Si tampoco hay en Wikipedia, queda `portada_referencia` con un enlace a una página que la muestre. Las imágenes con derechos se guardan en `biblioteca/<slug>/imagenes/` y no se publican.
- Sin spoilers más allá de donde va Diego en la lectura.

## Despliegue

Cada push a `main` construye y publica el sitio con `.github/workflows/deploy.yml` (`withastro/action@v6` y `actions/deploy-pages@v5`). En el repo, Settings → Pages → Source está configurado en **GitHub Actions**.

El repo es `Darstudio/bookbrain`, en la cuenta **personal** de GitHub. Antes de hacer push o de cualquier operación con `gh`, revisa con `gh auth status` que la cuenta activa sea Darstudio y no la de Deltagram.

## Hoja de ruta

La arquitectura completa está en `ARQUITECTURA.md` (copia del documento original).

1. **Cimientos** (hecha): proyecto, esquemas, layout con tema claro y oscuro, despliegue y tres libros de prueba.
2. **Notas conectadas** (hecha): wikilinks, `src/lib/grafo.ts`, backlinks, `grafo.json`, páginas por colección y por etiqueta, vista previa con el `resumen` al pasar el cursor, `pnpm enlaces` y comandos `/nueva-ficha` y `/registrar-lectura` (después reemplazados por `/libro`).
3. **Exploración** (hecha): `/grafo` con force-graph sobre `grafo.json` (filtros por tipo, `?nota=<coleccion/slug>` para resaltar una nota), minigrafo "Vecindario" en cada ficha y `/buscar` con Pagefind (filtros por tipo y libro).
4. **Mapas y tiempo** (hecha): `/mapas/<slug>` con MapLibre + OpenFreeMap (reales) o Leaflet `CRS.Simple` (ficticios), minimapa en cada lugar real, y `/lineas/<slug>` narrativas e históricas.
5. **Sonido y pulido** (hecha): reproductor con wavesurfer.js y marcas enlazadas, página de inicio (leyendo ahora, agregado recientemente, explorar), revisión de accesibilidad con axe y comandos `/enlazar` y `/revisar` (antes `/podar`).

## Cómo funcionan los enlaces

- **Pintar wikilinks:** plugin MDAST propio para Sätteri (`src/lib/plugin-wikilinks.ts`, registrado en `astro.config.mjs`; MDX lo hereda). La opción nativa `features.wikilinks` de Sätteri se descartó porque genera `<a href="slug">` relativo, sin `base`, sin colecciones ni alias, e igual a un enlace normal.
- **Resolver:** `src/lib/wikilinks.ts` es código puro, compartido por el plugin, el grafo y los scripts. Por eso sus imports llevan extensión `.ts` (Node los ejecuta sin compilar).
- **Grafo y backlinks:** `src/lib/grafo.ts` (puro) arma nodos y aristas desde el frontmatter y desde los `[[...]]` del cuerpo. `src/lib/lecturas.ts` lo alimenta con `getCollection` una vez por build. `src/lib/disco.ts` lee las notas desde disco para el plugin y para `pnpm enlaces`.
- Para que un campo nuevo de `reference()` cuente en el grafo, se agrega también en `CAMPOS` de `src/lib/grafo.ts`.

## Mapas y líneas de tiempo

- Mapas y líneas también son nodos del grafo, tienen página y se pueden enlazar con `[[slug]]`. Por eso sus slugs no deben repetir el de un lugar o libro (`mapa-de-macondo`, `linea-de-macondo`).
- **Mapa real** (`MapaReal.svelte`): MapLibre con teselas de OpenFreeMap, sin clave. Estilo `positron` en claro y `dark` en oscuro, con nombres en español cuando la tesela los trae. Las rutas son `[lat, lng]`. El worker de MapLibre se importa con `?url` y se pasa a `setWorkerUrl`, porque Vite no lo copia solo.
- **Mapa ficticio** (`MapaFicticio.svelte`): Leaflet 1.9 con `CRS.Simple` sobre una imagen de `public/media/mapas/`. Pines y rutas en píxeles `[x, y]` desde la esquina superior izquierda. Solo imágenes propias o con licencia abierta.
- Los pines salen del YAML del mapa y de los lugares con `en_mapa`. Los arma `src/lib/mapas.ts`.
- El CSS de MapLibre y Leaflet se carga al montar el mapa (`?url` + `src/lib/css.ts`), no en todas las páginas.
- **Líneas de tiempo** (`LineaTiempo.astro`): HTML estático, sin JavaScript. El eje narrativo ordena por `orden`; el histórico, por `fecha`, y marca cuánto tiempo pasa entre eventos. Se descartó vis-timeline: pesa mucho para pocas fechas y es difícil de hacer accesible.

## Audio

- Cada audio es un YAML en `src/content/audios/` (plantilla `plantillas/audio.yaml`) con su archivo en `public/media/audio/`. Después de agregar o cambiar un audio se corre `pnpm picos` y se comitea el `.json` junto al audio.
- Las notas de voz propias se suben. La música con derechos de autor va con `url` y no se sube: la página muestra un enlace y no el reproductor.
- `marcas[].enlace` se resuelve como un wikilink (slug, alias o `coleccion/slug`) y aparece en el grafo y en los backlinks.
- La isla `Audio.svelte` usa el `<audio>` nativo como respaldo y, cuando wavesurfer está listo, muestra su propio botón, una onda que se maneja con teclado (rol `slider`; flechas, Inicio y Fin) y la lista de marcas. Los audios de un libro también se muestran en su ficha.

## Accesibilidad

- Se revisa con axe-core (WCAG 2.1 AA y buenas prácticas) en las páginas principales y en los dos temas. Tiene que quedar sin problemas.
- Los colores de texto tienen al menos 4,5:1 de contraste. Si se cambia un color en `global.css`, se vuelve a medir.
- Los encabezados no saltan niveles. Las islas con lienzo (grafo y mapas) tienen al lado su versión en HTML (lista de notas o de lugares).
- Los emojis son decorativos (`aria-hidden` o `content: '…' / ''`).
- El botón de tema es JavaScript propio, sin Svelte: las páginas sin islas no cargan JavaScript.

## Grafo visual y búsqueda

- **Isla `Grafo.svelte`:** importa force-graph y d3-force dentro de `onMount`, así no corre en el servidor y solo se descarga donde hay grafo. En `/grafo` lee `grafo.json` (`client:load`); en las fichas recibe el vecindario ya calculado en el build (`client:visible`).
- **Colores por tipo:** variables `--c-libros`, `--c-personajes`, `--c-lugares` y `--c-conceptos` en `global.css`, con versión clara y oscura. El grafo las relee al cambiar de tema.
- **Pagefind** indexa solo lo que está dentro de `data-pagefind-body` (el `<article>` de cada ficha): título, alias, resumen y texto. La cabecera (fechas, etiquetas, relaciones) lleva `data-pagefind-ignore` para que los extractos no se llenen de ruido. Los filtros `tipo` y `libro` se declaran en `src/pages/[coleccion]/[slug].astro`.
