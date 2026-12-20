/*
 * Lee las notas en prosa directamente desde src/content/, sin pasar por Astro.
 * Lo usan el plugin de wikilinks (que corre antes de que existan las colecciones)
 * y scripts/validar-enlaces.ts.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { COLECCIONES_NOTA, type ColeccionNota, type NotaIndice } from './wikilinks.ts';
import type { NotaFuente } from './grafo.ts';

const EXT = /\.(md|mdx)$/;

function archivos(dir: string): string[] {
  let entradas: string[];
  try {
    entradas = readdirSync(dir);
  } catch {
    return [];
  }
  return entradas.flatMap((nombre) => {
    if (nombre.startsWith('_') || nombre.startsWith('.')) return [];
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return EXT.test(nombre) ? [ruta] : [];
  });
}

function separar(fuente: string): { data: Record<string, unknown>; body: string } {
  const m = fuente.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: fuente };
  return { data: (parse(m[1]) as Record<string, unknown>) ?? {}, body: m[2] };
}

export function leerNotas(raiz = process.cwd()): NotaFuente[] {
  const notas: NotaFuente[] = [];
  for (const coleccion of COLECCIONES_NOTA) {
    const base = join(raiz, 'src/content', coleccion);
    for (const ruta of archivos(base)) {
      const { data, body } = separar(readFileSync(ruta, 'utf8'));
      const id = relative(base, ruta).replace(EXT, '').split('\\').join('/');
      notas.push({ coleccion, id, data, body, archivo: relative(raiz, ruta) });
    }
  }
  return notas;
}

export function aIndice(nota: NotaFuente): NotaIndice {
  const d = nota.data;
  return {
    coleccion: nota.coleccion as ColeccionNota,
    id: nota.id,
    titulo: String(d.titulo ?? nota.id),
    alias: Array.isArray(d.alias) ? d.alias.map(String) : [],
    resumen: typeof d.resumen === 'string' ? d.resumen : undefined,
  };
}

/** Firma barata (rutas y fechas de modificación) para saber si hay que releer. */
export function firmaContenido(raiz = process.cwd()): string {
  return COLECCIONES_NOTA.flatMap((c) =>
    archivos(join(raiz, 'src/content', c)).map((r) => `${r}:${statSync(r).mtimeMs}`),
  ).join('|');
}
