/*
 * Lee las notas (prosa y YAML de mapas y líneas) directamente desde src/content/, sin pasar por Astro.
 * Lo usan el plugin de wikilinks (que corre antes de que existan las colecciones)
 * y scripts/validar-enlaces.ts.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { COLECCIONES, COLECCIONES_NOTA, type Coleccion, type NotaIndice } from './wikilinks.ts';
import type { NotaFuente } from './grafo.ts';

const EXT = /\.(md|mdx)$/;
const EXT_DATOS = /\.ya?ml$/;
const esNota = (c: string) => (COLECCIONES_NOTA as readonly string[]).includes(c);

function archivos(dir: string, ext = EXT): string[] {
  let entradas: string[];
  try {
    entradas = readdirSync(dir);
  } catch {
    return [];
  }
  return entradas.flatMap((nombre) => {
    if (nombre.startsWith('_') || nombre.startsWith('.')) return [];
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta, ext);
    return ext.test(nombre) ? [ruta] : [];
  });
}

function separar(fuente: string): { data: Record<string, unknown>; body: string } {
  const m = fuente.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: fuente };
  return { data: (parse(m[1]) as Record<string, unknown>) ?? {}, body: m[2] };
}

export function leerNotas(raiz = process.cwd()): NotaFuente[] {
  const notas: NotaFuente[] = [];
  for (const coleccion of COLECCIONES) {
    const base = join(raiz, 'src/content', coleccion);
    const ext = esNota(coleccion) ? EXT : EXT_DATOS;
    for (const ruta of archivos(base, ext)) {
      const fuente = readFileSync(ruta, 'utf8');
      const { data, body } = esNota(coleccion)
        ? separar(fuente)
        : { data: (parse(fuente) as Record<string, unknown>) ?? {}, body: '' };
      const id = relative(base, ruta).replace(ext, '').split('\\').join('/');
      notas.push({ coleccion, id, data, body, archivo: relative(raiz, ruta) });
    }
  }
  return notas;
}

export function aIndice(nota: NotaFuente): NotaIndice {
  const d = nota.data;
  return {
    coleccion: nota.coleccion as Coleccion,
    id: nota.id,
    titulo: String(d.titulo ?? nota.id),
    alias: Array.isArray(d.alias) ? d.alias.map(String) : [],
    resumen: typeof d.resumen === 'string' ? d.resumen : undefined,
  };
}

/** Firma barata (rutas y fechas de modificación) para saber si hay que releer. */
export function firmaContenido(raiz = process.cwd()): string {
  return COLECCIONES.flatMap((c) =>
    archivos(join(raiz, 'src/content', c), esNota(c) ? EXT : EXT_DATOS).map(
      (r) => `${r}:${statSync(r).mtimeMs}`,
    ),
  ).join('|');
}
