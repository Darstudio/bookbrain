/*
 * Plugin MDAST de Sätteri que convierte [[...]] en enlaces.
 *
 * No se usa la opción nativa `features.wikilinks` de Sätteri: produce un <a href="slug">
 * relativo, sin base path, sin buscar en colecciones ni alias, e indistinguible de un
 * enlace normal. Este plugin lee los nodos de texto (los de código nunca llegan aquí),
 * resuelve cada destino contra el índice del jardín y pinta:
 *   - <a class="wikilink" href="/bookbrain/coleccion/slug/" title="resumen">
 *   - <span class="por-plantar"> si la nota todavía no existe
 *   - un error de build si el destino es ambiguo
 */
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';
import { defineMdastPlugin, type MdastPluginEntry } from 'satteri';
import { aIndice, firmaContenido, leerNotas } from './disco.ts';
import {
  aSlug,
  crearIndice,
  extraerWikilinks,
  mensajeAmbiguo,
  resolver,
  rutaNota,
  type Indice,
} from './wikilinks.ts';

let cache: { firma: string; indice: Indice } | undefined;

/** Relee el contenido solo si cambió algún archivo (importa en `pnpm dev`). */
function indiceActual(): Indice {
  const firma = firmaContenido();
  if (cache?.firma !== firma) {
    cache = { firma, indice: crearIndice(leerNotas().map(aIndice)) };
  }
  return cache.indice;
}

type Nodo = Record<string, unknown>;

export function wikilinks({ base }: { base: string }): MdastPluginEntry {
  const prefijo = base.replace(/\/$/, '');

  return (factory) => {
    if (!factory.source.includes('[[')) return null;
    const indice = indiceActual();
    const archivo = factory.fileURL
      ? relative(process.cwd(), fileURLToPath(factory.fileURL))
      : undefined;

    return defineMdastPlugin({
      name: 'bookbrain-wikilinks',
      text(node, ctx) {
        if (!node.value.includes('[[')) return;
        if (ctx.parent(node)?.type === 'link') return;
        const enlaces = extraerWikilinks(node.value);
        if (enlaces.length === 0) return;

        const partes: Nodo[] = [];
        let cursor = 0;
        for (const e of enlaces) {
          if (e.posicion > cursor) {
            partes.push({ type: 'text', value: node.value.slice(cursor, e.posicion) });
          }
          const r = resolver(e.destino, indice);
          if (r.tipo === 'ambiguo') {
            throw new Error(mensajeAmbiguo(e.destino, r.candidatos, archivo));
          }
          if (r.tipo === 'ok') {
            partes.push({
              type: 'link',
              url: prefijo + rutaNota(r.nota.coleccion, r.nota.id),
              title: null,
              data: {
                hProperties: {
                  className: ['wikilink', `wikilink-${r.nota.coleccion}`],
                  title: r.nota.resumen ?? r.nota.titulo,
                },
              },
              // Si se enlazó por slug se muestra el título; si fue por alias, lo que se escribió.
              children: [{ type: 'text', value: e.texto ?? (aSlug(e.destino).split('/').pop() === r.nota.id ? r.nota.titulo : e.destino) }],
            });
          } else {
            partes.push({
              type: 'emphasis',
              data: {
                hName: 'span',
                hProperties: { className: ['por-plantar'], title: `Por plantar: ${e.destino}` },
              },
              children: [
                { type: 'text', value: e.texto ?? e.destino },
                // Para lectores de pantalla: el estilo punteado y el brote no se oyen.
                {
                  type: 'emphasis',
                  data: {
                    hName: 'span',
                    hProperties: { className: ['visualmente-oculto'], dataPagefindIgnore: '' },
                  },
                  children: [{ type: 'text', value: ' (nota por plantar)' }],
                },
              ],
            });
          }
          cursor = e.posicion + e.crudo.length;
        }
        if (cursor < node.value.length) {
          partes.push({ type: 'text', value: node.value.slice(cursor) });
        }
        ctx.replaceNode(node, partes as never);
      },
    });
  };
}
