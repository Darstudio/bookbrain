# Bookbrain: propuesta de arquitectura del jardín digital literario

> Copia del documento original (20 de diciembre de 2026): https://claude.ai/artifact/DvHLPXhK5HKJLsS4mw88Bm

## Resumen

La recomendación es construir Bookbrain con **Astro 7** y colecciones de contenido en Markdown validadas con Zod, con islas interactivas en **Svelte 5** que solo cargan JavaScript donde hace falta, y desplegarlo en GitHub Pages con la acción oficial de Astro. Todo el conocimiento vive en archivos `.md`/`.mdx` y `.yaml` dentro del repositorio, y el grafo de conexiones y los backlinks se calculan en cada build.

Principios que guían el diseño:

- **Archivos como fuente de verdad.** Una nota es un archivo. Nada depende de una base de datos ni de un servicio externo.
- **Esquemas estrictos.** Si una ficha tiene un campo mal escrito o un enlace roto, el build falla y Claude Code lo corrige antes de publicar.
- **JavaScript a demanda.** Las páginas son HTML estático; mapas, grafo, línea de tiempo y audio se hidratan solo en las páginas que los usan.
- **Convenciones explícitas para Claude Code.** Un `CLAUDE.md` y unos comandos propios hacen que crear o enlazar una ficha sea una instrucción de una línea.

## Stack tecnológico

Astro 7 es la opción que mejor equilibra contenido en Markdown, esquemas tipados e interactividad moderna sin pesar en las páginas de lectura. Astro 7 salió el 22 de junio de 2026 con Vite 8 y un compilador en Rust ([anuncio oficial](https://astro.build/blog/astro-7/)).

| Opción | A favor | En contra | Veredicto |
|---|---|---|---|
| **Astro 7 + islas Svelte** | Colecciones con esquema Zod y `reference()` entre fichas, MDX para meter componentes en una nota, islas que hidratan solo lo interactivo, despliegue oficial a GitHub Pages | Hay que programar backlinks y grafo (unas 150 líneas) | Recomendado |
| [Quartz](https://github.com/jackyzha0/quartz) | Jardín digital listo con backlinks, grafo y búsqueda | Pensado para notas sueltas al estilo Obsidian; tipos de ficha, mapas y líneas de tiempo quedan fuera de su modelo y toca forzarlo | Bueno para notas, corto para fichas tipadas |
| Eleventy | Muy ligero y flexible | Sin esquemas ni islas de serie; toda la interactividad se arma a mano | Más trabajo para el mismo resultado |
| Hugo | Builds instantáneos | Plantillas en Go y poca integración con componentes JS modernos | Incómodo para mapas y audio interactivos |

Piezas del stack recomendado:

- **Framework:** Astro 7 con `@astrojs/mdx` y `@astrojs/svelte`.
- **Lenguaje:** TypeScript en modo estricto.
- **Estilos:** CSS propio con variables (tema claro y oscuro); sin framework de CSS para mantenerlo liviano.
- **Gestor de paquetes:** pnpm, con el lockfile en el repo (la acción de Astro lo usa para detectar el gestor).
- **Node:** 24, que es la versión por defecto de la acción de despliegue.

## Estructura de carpetas

El contenido vive en `src/content/`, con una carpeta por tipo de nota, y los archivos pesados (imágenes de mapas, audio) en `public/media/`.

```
bookbrain/
├── CLAUDE.md                  # convenciones y comandos para Claude Code
├── .claude/commands/          # comandos propios: /nueva-ficha, /enlazar, /revisar
├── .github/workflows/deploy.yml
├── astro.config.mjs           # site, base, integraciones
├── package.json  pnpm-lock.yaml
├── plantillas/                # plantillas de frontmatter por tipo
│   ├── libro.md  personaje.md  lugar.md  concepto.md
│   ├── mapa.yaml  linea-tiempo.yaml
├── public/
│   └── media/
│       ├── portadas/          # portada-<slug>.webp
│       ├── mapas/             # imágenes de mapas ficticios
│       └── audio/             # .mp3 / .ogg + .json de picos (wavesurfer)
├── scripts/
│   ├── nueva-ficha.ts         # crea una ficha desde su plantilla
│   └── validar-enlaces.ts     # reporta wikilinks rotos y notas huérfanas
└── src/
    ├── content.config.ts      # esquemas Zod de todas las colecciones
    ├── content/
    │   ├── libros/            # el-nombre-del-viento.md
    │   ├── personajes/        # kvothe.md
    │   ├── lugares/           # la-universidad.md
    │   ├── conceptos/         # la-memoria.md
    │   ├── mapas/             # temerant.yaml
    │   ├── lineas/            # cronica-del-asesino-de-reyes.yaml
    │   └── audios/            # banda-sonora-x.yaml (metadatos)
    ├── lib/
    │   ├── grafo.ts           # índice de enlaces, backlinks y datos del grafo
    │   └── wikilinks.ts       # resuelve [[...]] a URL con base path
    ├── components/
    │   ├── astro/             # estáticos: Backlinks, Madurez, FichaMeta
    │   └── islas/             # Svelte: Grafo, MapaReal, MapaFicticio, LineaTiempo, Audio, Buscador
    ├── layouts/               # Base, Nota
    ├── pages/
    │   ├── index.astro        # entrada del jardín: recientes, en crecimiento
    │   ├── libros/[slug].astro  (igual para personajes, lugares, conceptos, mapas, lineas)
    │   ├── grafo.astro        # grafo completo
    │   ├── etiquetas/[tag].astro
    │   └── grafo.json.ts      # endpoint estático con nodos y enlaces
    └── styles/
```

Se usan slugs en minúscula con guiones y sin tildes. El slug es el nombre del archivo y debe ser único dentro de su colección.

## Modelado de datos

Hay siete colecciones. Cuatro son notas en prosa (libros, personajes, lugares, conceptos) y tres son datos estructurados en YAML (mapas, líneas de tiempo, audios). Cada colección tiene su esquema Zod en `src/content.config.ts`, y las relaciones entre fichas usan `reference()` de Astro, que falla en el build si el destino no existe.

### Campos comunes a toda nota

| Campo | Tipo | Uso |
|---|---|---|
| `titulo` | texto | Nombre visible |
| `madurez` | `semilla` \| `brote` \| `arbol` | Estado de la nota |
| `plantada` | fecha | Cuándo se creó |
| `cuidada` | fecha | Última revisión de fondo |
| `etiquetas` | lista de texto | Temas libres |
| `alias` | lista de texto | Otros nombres para resolver wikilinks |
| `resumen` | texto corto | Tarjetas, búsqueda y vista previa al pasar el cursor |

La madurez se lee así. Una **semilla** es una idea o un apunte rápido. Un **brote** ya tiene estructura y algunos enlaces. Un **árbol** es una nota trabajada que se considera estable.

### Ficha de libro (`libros/*.md`)

```yaml
titulo: El nombre del viento
autoria: [Patrick Rothfuss]
anio: 2007
edicion_leida: Plaza & Janés, 2009
estado_lectura: leido        # pendiente | leyendo | leido | abandonado
lectura: { inicio: 2026-11-02, fin: 2026-12-10 }
valoracion: 4                 # 1 a 5, opcional
portada: portada-el-nombre-del-viento.webp
saga: { nombre: Crónica del asesino de reyes, orden: 1 }
personajes: [kvothe, denna]   # reference('personajes')
lugares: [la-universidad]     # reference('lugares')
conceptos: [la-memoria]
mapas: [temerant]
linea: cronica-del-asesino-de-reyes
audios: [banda-sonora-temerant]
madurez: brote
plantada: 2026-11-02
etiquetas: [fantasia, narrador-no-fiable]
```

### Personaje, lugar y concepto

- **Personaje** añade `libros` (en qué libros aparece), `relaciones` como lista de `{ con: <personaje>, tipo: mentor | rival | familia | ... }` y `lugares`.
- **Lugar** añade `real: true|false`. Si es real lleva `coordenadas: { lat, lng }`. Si es ficticio lleva `en_mapa: { mapa: <slug>, x, y }` en píxeles de la imagen.
- **Concepto** añade `libros` y `relacionados` (otros conceptos).

No hace falta declarar la relación en los dos lados. Basta con que el libro liste a Kvothe para que la ficha de Kvothe muestre ese libro como backlink.

### Mapa (`mapas/*.yaml`)

```yaml
titulo: Temerant
tipo: ficticio               # real | ficticio
imagen: mapas/temerant.webp  # solo ficticio
dimensiones: { ancho: 4096, alto: 3072 }
centro: { lat: 4.60, lng: -74.08 }  # solo real
zoom: 6
pines:
  - { lugar: la-universidad, x: 1820, y: 940 }   # real usa lat/lng
rutas:
  - titulo: Viaje a Tarbean
    color: "#38aefe"
    puntos: [[1820, 940], [2100, 1310], [2390, 1500]]
    libro: el-nombre-del-viento
```

Los pines apuntan a fichas de lugar, así que al hacer clic se abre la ficha y el mapa aparece también como backlink del lugar.

### Línea de tiempo (`lineas/*.yaml`)

```yaml
titulo: Crónica del asesino de reyes
eje: narrativo                # narrativo | historico
eventos:
  - orden: 10                 # orden en la historia; deja huecos de 10 para insertar
    titulo: La caravana es atacada
    fecha: null               # ISO si el eje es historico
    fecha_texto: "Invierno, año 1 de la historia"
    capitulo: 15
    libro: el-nombre-del-viento
    personajes: [kvothe]
    lugar: null
    nota: Una frase de contexto
```

El eje `narrativo` ordena por `orden` y sirve para calendarios inventados. El eje `historico` ordena por fecha real.

### Audio (`audios/*.yaml`)

```yaml
titulo: Banda sonora para Temerant
tipo: banda-sonora           # banda-sonora | nota-de-voz
archivo: audio/temerant.mp3
picos: audio/temerant.json   # forma de onda precalculada, opcional
libro: el-nombre-del-viento
marcas:
  - { t: 42, texto: Tema de Kvothe, enlace: kvothe }
```

### Enlaces entre notas

- En la prosa se escribe `[[kvothe]]` o `[[kvothe|el pelirrojo]]` para cambiar el texto visible.
- El resolvedor busca el slug en todas las colecciones y en los `alias`. Si hay dos coincidencias, el build falla y pide la forma explícita `[[personajes/kvothe]]`.
- Un enlace a una nota que aún no existe se muestra como enlace "por plantar" y aparece en el reporte de `validar-enlaces`. Así el jardín crece desde los huecos.

### Cómo se generan los backlinks

`src/lib/grafo.ts` corre una sola vez por build. Lee todas las colecciones con `getCollection`, saca las aristas de dos fuentes (los campos `reference()` del frontmatter y los `[[...]]` del cuerpo, ignorando bloques de código) y arma un índice `destino → [origen, tipo de relación]`. De ese índice salen tres cosas: el panel de backlinks de cada ficha, la página `/grafo` y el archivo estático `grafo.json`.

Calcular los backlinks desde el contenido, y no dentro del procesador de Markdown, evita depender de cómo Astro 7 procesa la prosa. Astro 7 usa por defecto Sätteri, un procesador en Rust que trae wikilinks nativos pero no ejecuta plugins de remark ([InfoQ](https://infoq.com/news/2026/08/astro-satteri-rust)). Para pintar los wikilinks como enlaces se usa la función nativa de Sätteri o un plugin MDAST propio; la elección se confirma en la fase 1.

## Librerías por funcionalidad

Todas son de código abierto, funcionan sin servidor y tuvieron versiones nuevas en 2026. Cada una vive dentro de una isla Svelte y solo se descarga en la página que la usa.

| Funcionalidad | Librería | Versión vista | Por qué | Alternativa |
|---|---|---|---|---|
| Grafo de conexiones | [force-graph](https://app.unpkg.com/force-graph@1.49.6/files/README.md) | 1.52.1 | Canvas sobre d3-force, API de pocas líneas (`graphData`, `onNodeClick`), suficiente para miles de nodos | [sigma.js](https://www.sigmajs.org/) 4.1.2 con graphology si el grafo pasa de unos 5.000 nodos (usa WebGL) |
| Mapas reales | [MapLibre GL JS](https://maplibre.org/news/2026-09-02-maplibre-newsletter-august-2026/) + [OpenFreeMap](https://openfreemap.org) | 6.6.0 | Mapas vectoriales; OpenFreeMap es gratis, sin clave ni registro y sin límite de vistas | Leaflet con teselas raster de OSM |
| Mapas ficticios | [Leaflet](https://leafletjs.com/) con `CRS.Simple` | 1.9.x estable (2.0 en beta 6, diciembre de 2026) | Pone una imagen como mapa con coordenadas en píxeles, pines, rutas (`polyline`) y zoom | OpenSeadragon si las imágenes son enormes y necesitan teselas |
| Líneas de tiempo | Componente Svelte propio para el eje narrativo y [vis-timeline](https://releasealert.dev/github/visjs/vis-timeline) para el histórico | 8.6.2 (19 dic 2026) | El orden de una trama no siempre tiene fechas reales; vis-timeline aporta zoom y arrastre cuando sí las hay | Usar solo el componente propio |
| Audio | [wavesurfer.js](https://www.github.com/katspaugh/wavesurfer.js/releases) | 8.0.5 | Forma de onda, marcas con el plugin Regions para enlazar un minuto a una ficha | Etiqueta `<audio>` nativa con controles propios |
| Búsqueda | [Pagefind](https://simple-repository.app.cern.ch/project/pagefind) | 1.6.0 (1 nov 2026) | Indexa el HTML ya generado y descarga solo los fragmentos del índice que necesita cada búsqueda | Fuse.js sobre un JSON si se quiere búsqueda difusa por títulos |

Detalles a tener en cuenta:

- **Leaflet 1.9 por ahora.** La 2.0 cambia la API a clases ES y sigue en beta; se migra cuando salga estable.
- **Dos librerías de mapa.** Es más liviano que forzar una sola: MapLibre trae estilos vectoriales listos para el mundo real y Leaflet hace muy bien el caso de una imagen plana.
- **Pagefind en el build.** Se ejecuta después de `astro build` sobre `dist/`, y con atributos `data-pagefind-filter` se puede filtrar por tipo de nota, madurez o libro.
- **Audio con picos precalculados.** Generar el `.json` de la forma de onda una vez evita que el navegador decodifique el archivo completo.

## Despliegue y flujo con Claude Code

Cada `git push` a `main` construye y publica el sitio con GitHub Actions, siguiendo la [guía oficial de Astro para GitHub Pages](https://docs.astro.build/en/guides/deploy/github).

### Despliegue en GitHub Pages

1. En `astro.config.mjs` va `site: 'https://<usuario>.github.io'` y `base: '/bookbrain'`. Si el repo se llama `<usuario>.github.io`, `base` se omite y el sitio queda en la raíz.
2. Todos los enlaces internos pasan por un helper que antepone `import.meta.env.BASE_URL`, incluidos los wikilinks, los pines de los mapas y las rutas de audio. Es el error más común al publicar en un subdirectorio.
3. El flujo `.github/workflows/deploy.yml` usa `actions/checkout@v7`, `withastro/action@v6` (Node 24 por defecto) y `actions/deploy-pages@v5`, con permisos `pages: write` e `id-token: write`.
4. El comando de build es `astro build && pagefind --site dist`, pasado a la acción con `build-cmd`.
5. En el repositorio, Settings → Pages → Source se pone en **GitHub Actions**.

GitHub Pages admite hasta 1 GB por sitio publicado y un ancho de banda orientativo de 100 GB al mes ([límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). Si el audio crece mucho, los archivos pesados pueden ir en un release de GitHub o en otro almacenamiento y la ficha solo guarda la URL. Con una cuenta gratuita, el repositorio tiene que ser público para usar Pages; un repo privado requiere GitHub Pro.

### CLAUDE.md del proyecto

El `CLAUDE.md` es el manual que Claude Code lee en cada sesión. Debería contener:

- Qué es Bookbrain en dos líneas y el idioma del contenido (español).
- La tabla de colecciones con su carpeta y su plantilla.
- Las reglas de slug, de wikilinks y de madurez.
- Los comandos: `pnpm dev`, `pnpm build`, `pnpm check` (tipos y esquemas) y `pnpm enlaces` (enlaces rotos y notas huérfanas).
- Una regla de cierre: antes de cada commit se corre `pnpm check` y `pnpm enlaces`.
- El estilo de escritura de las notas (primera persona, sin guion largo, citas con página).

### Comandos propios en `.claude/commands/`

| Comando | Qué hace |
|---|---|
| `/nueva-ficha libro "Título"` | Crea la ficha desde la plantilla con madurez `semilla` y fecha de hoy |
| `/registrar-lectura` | A partir de notas sueltas que se le dictan, crea o actualiza el libro, sus personajes, lugares y conceptos, y los enlaza |
| `/enlazar <slug>` | Busca menciones sin enlace a esa nota en todo el jardín y propone convertirlas en wikilinks |
| `/podar` | Lista semillas viejas, notas sin enlaces y wikilinks por plantar para revisarlas |
| `/publicar` | Corre las validaciones, hace commit con un mensaje descriptivo y push |

Con esto el ciclo diario queda en una conversación en la terminal, por ejemplo "terminé el capítulo 12, aparece un personaje nuevo que viaja de X a Y", y Claude Code actualiza fichas, mapa y línea de tiempo en el mismo cambio.

## Hoja de ruta

Cinco fases, cada una publicable por sí sola. La fase 1 ya deja un jardín navegable; lo demás se suma sin rehacer nada.

1. **Cimientos.** Proyecto Astro 7 con TypeScript, MDX y Svelte, esquemas de las siete colecciones, layout base con tema claro y oscuro, despliegue a GitHub Pages con base path y `CLAUDE.md`. Se cierra con tres libros de prueba publicados.
2. **Jardín conectado.** Resolvedor de wikilinks, `grafo.ts` con backlinks, etiquetas de madurez, páginas por etiqueta, vista previa al pasar el cursor, `validar-enlaces` y los comandos `/nueva-ficha` y `/registrar-lectura`.
3. **Exploración.** Página `/grafo` con force-graph (filtros por tipo y madurez), minigrafo local en cada ficha y búsqueda con Pagefind.
4. **Mapas y tiempo.** Isla de mapa real con MapLibre y OpenFreeMap, isla de mapa ficticio con Leaflet `CRS.Simple`, pines y rutas enlazados a fichas, y línea de tiempo narrativa e histórica.
5. **Sonido y pulido.** Reproductor con wavesurfer.js y marcas enlazadas, notas de voz, página de inicio con "recién plantado" y "en crecimiento", revisión de accesibilidad y rendimiento, y comandos `/enlazar` y `/podar`.

## Decisiones abiertas

- **Repositorio público o privado.** Con cuenta gratuita, Pages solo funciona desde un repo público, así que las notas en bruto también quedarían visibles en GitHub. Con GitHub Pro el repo puede ser privado y solo el sitio es público.
- **Dirección del sitio.** `usuario.github.io/bookbrain` (repo con cualquier nombre y `base`) o `usuario.github.io` (repo con ese nombre, sin `base`). Un dominio propio se puede añadir después.
- **Derechos de mapas y música.** El sitio es público. Los mapas de los libros y las bandas sonoras comerciales tienen derechos de autor, así que conviene usar mapas dibujados por ti o con licencia abierta, y enlazar o incrustar la música (por ejemplo desde YouTube o Spotify) en lugar de subir el archivo. Las notas de voz propias sí se alojan en el repo.
- **Wikilinks en Astro 7.** Falta confirmar en la fase 1 si la función nativa de Sätteri permite resolver los enlaces con el `base` y los alias, o si hace falta un plugin MDAST propio.
