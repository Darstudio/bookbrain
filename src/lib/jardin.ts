/*
 * Puente entre las colecciones de Astro y el grafo. Se calcula una sola vez por build.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { construirGrafo, type Grafo, type Nodo } from './grafo.ts';
import { COLECCIONES_NOTA, type ColeccionNota } from './wikilinks.ts';

export type EntradaNota = CollectionEntry<ColeccionNota>;

let promesa: Promise<{ grafo: Grafo; entradas: EntradaNota[] }> | undefined;

export function jardin() {
  promesa ??= (async () => {
    const entradas = (await Promise.all(COLECCIONES_NOTA.map((c) => getCollection(c)))).flat();
    const grafo = construirGrafo(
      entradas.map((e) => ({
        coleccion: e.collection,
        id: e.id,
        data: e.data as Record<string, unknown>,
        body: e.body,
        archivo: e.filePath,
      })),
    );
    return { grafo, entradas };
  })();
  return promesa;
}

export function nodoPorId(grafo: Grafo, id: string): Nodo | undefined {
  return grafo.nodos.find((n) => n.id === id);
}

export const NOMBRES: Record<ColeccionNota, { plural: string; singular: string }> = {
  libros: { plural: 'Libros', singular: 'Libro' },
  personajes: { plural: 'Personajes', singular: 'Personaje' },
  lugares: { plural: 'Lugares', singular: 'Lugar' },
  conceptos: { plural: 'Conceptos', singular: 'Concepto' },
};

/** Etiqueta legible para un campo del frontmatter en la ficha que lo declara. */
export const CAMPOS_VISIBLES: Record<string, string> = {
  personajes: 'Personajes',
  lugares: 'Lugares',
  conceptos: 'Conceptos',
  libros: 'Libros',
  relaciones: 'Relaciones',
  relacionados: 'Conceptos relacionados',
  mencion: 'Menciones',
};

export const fecha = (f: Date) =>
  f.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
