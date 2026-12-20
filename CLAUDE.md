# Bookbrain

Jardín digital literario de Diego: fichas de libros, personajes, lugares, conceptos, mapas, líneas de tiempo y audios, enlazadas entre sí. Sitio estático con Astro 7 publicado en GitHub Pages en `https://darstudio.github.io/bookbrain/`.

**Idioma:** todo el contenido, los nombres de campos y los mensajes de commit van en español.

## Stack

- Astro 7 con `@astrojs/mdx` y `@astrojs/svelte` (Svelte 5, runes). TypeScript estricto. TypeScript va fijado en 6.x hasta que `@astrojs/check` y `@astrojs/svelte` acepten la 7.
- CSS propio con variables en `src/styles/global.css`. Sin framework de CSS.
- pnpm (fijado en `packageManager`; en esta máquina se ejecuta con `corepack pnpm`). Node 24.
- Los esquemas Zod de las siete colecciones están en `src/content.config.ts`.

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor local en `http://localhost:4321/bookbrain/` |
| `pnpm build` | Build estático en `dist/`. Falla si un frontmatter no cumple su esquema o si una `reference()` apunta a un slug que no existe |
| `pnpm check` | Revisa tipos y esquemas (`astro check`) |
| `pnpm preview` | Sirve el `dist/` ya construido |

Fase 2: `pnpm enlaces` (wikilinks rotos y notas huérfanas).

**Regla de cierre:** antes de cada commit se corren `pnpm check` y `pnpm build` (y `pnpm enlaces` cuando exista). No se hace commit si alguno falla.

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

Campos comunes a toda nota en prosa: `titulo`, `madurez`, `plantada`, `cuidada?`, `etiquetas`, `alias`, `resumen?` (máximo 280 caracteres).

Las relaciones se declaran en un solo lado. Por ejemplo, basta con que el libro liste `personajes: [kvothe]`; los backlinks (fase 2) se calculan en el build.

## Reglas

- **Slugs:** el slug es el nombre del archivo. Va en minúscula, con guiones y sin tildes ni eñes (`cien-anos-de-soledad.md`), y no se repite dentro de su colección. Las etiquetas siguen la misma regla.
- **Madurez:** `semilla` (idea o apunte rápido), `brote` (ya tiene estructura y algunos enlaces) o `arbol` (nota trabajada y estable). Una ficha nueva empieza como `semilla`, con `plantada` en la fecha de hoy. Cuando se revisa a fondo, se actualiza `cuidada`.
- **Wikilinks** (fase 2): `[[slug]]` o `[[slug|texto visible]]`. Si el slug existe en dos colecciones, se escribe `[[personajes/kvothe]]`. Un enlace a una nota que todavía no existe queda "por plantar".
- **Base path:** todo enlace interno, imagen o audio pasa por `url()` o `media()` de `src/lib/url.ts`. Nunca se escribe `href="/..."` a mano, porque el sitio vive en `/bookbrain`.
- **Archivos pesados:** van en `public/media/` (`portadas/`, `mapas/`, `audio/`) y se citan sin el prefijo `media/`. Música y mapas con derechos de autor se enlazan con `url`, no se suben.
- **`biblioteca/`:** guarda los libros digitales de Diego. Está en `.gitignore`. Nunca se hace commit ni se copia nada de esa carpeta a `src/` o `public/`. Se puede leer para tomar notas o citas.
- **JavaScript a demanda:** los componentes estáticos van en `src/components/astro/`. Las islas interactivas van en `src/components/islas/` (Svelte) y se hidratan solo en las páginas que las usan.

## Estilo de las notas

- Primera persona, tono personal y directo.
- Sin guion largo (—). Se usan comas, puntos o paréntesis.
- Las citas llevan página: > «Texto» (p. 123), y la edición se indica en `edicion_leida`.

## Despliegue

Cada push a `main` construye y publica el sitio con `.github/workflows/deploy.yml` (`withastro/action@v6` y `actions/deploy-pages@v5`). En el repo, Settings → Pages → Source está configurado en **GitHub Actions**.

El repo es `Darstudio/bookbrain`, en la cuenta **personal** de GitHub. Antes de hacer push o de cualquier operación con `gh`, revisa con `gh auth status` que la cuenta activa sea Darstudio y no la de Deltagram.

## Hoja de ruta

La arquitectura completa está en `ARQUITECTURA.md` (copia del documento original).

1. **Cimientos** (hecha): proyecto, esquemas, layout con tema claro y oscuro, despliegue y tres libros de prueba.
2. Jardín conectado: wikilinks, `src/lib/grafo.ts`, backlinks, páginas por etiqueta y comandos `/nueva-ficha` y `/registrar-lectura`.
3. Exploración: `/grafo` con force-graph y búsqueda con Pagefind.
4. Mapas y tiempo: MapLibre + OpenFreeMap, Leaflet `CRS.Simple` y líneas de tiempo.
5. Sonido y pulido: wavesurfer.js, página de inicio, accesibilidad, `/enlazar` y `/podar`.

Decisión pendiente para la fase 2: si los wikilinks se pintan con la función nativa de Sätteri (el procesador de Markdown de Astro 7) o con un plugin MDAST propio. Hay que confirmar si la opción nativa resuelve el `base` y los `alias`.
