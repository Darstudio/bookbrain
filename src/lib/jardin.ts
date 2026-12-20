/*
 * Puente entre las colecciones de Astro y el grafo. Se calcula una sola vez por build.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { construirGrafo, type Grafo, type Nodo } from './grafo.ts';
import { COLECCIONES_NOTA, type Coleccion, type ColeccionNota } from './wikilinks.ts';
import type { DatosGrafo } from './datos-grafo.ts';
import { url } from './url.ts';

export type EntradaNota = CollectionEntry<ColeccionNota>;
export type EntradaDatos = CollectionEntry<'mapas' | 'lineas' | 'audios'>;

let promesa:
  | Promise<{ grafo: Grafo; entradas: EntradaNota[]; datos: EntradaDatos[] }>
  | undefined;

export function jardin() {
  promesa ??= (async () => {
    const entradas = (await Promise.all(COLECCIONES_NOTA.map((c) => getCollection(c)))).flat();
    const datos: EntradaDatos[] = [
      ...(await getCollection('mapas')),
      ...(await getCollection('lineas')),
      ...(await getCollection('audios')),
    ];
    const grafo = construirGrafo(
      [...entradas, ...datos].map((e) => ({
        coleccion: e.collection,
        id: e.id,
        data: e.data as Record<string, unknown>,
        body: 'body' in e ? e.body : undefined,
        archivo: e.filePath,
      })),
    );
    return { grafo, entradas, datos };
  })();
  return promesa;
}

export function nodoPorId(grafo: Grafo, id: string): Nodo | undefined {
  return grafo.nodos.find((n) => n.id === id);
}

export const NOMBRES: Record<Coleccion, { plural: string; singular: string }> = {
  libros: { plural: 'Libros', singular: 'Libro' },
  personajes: { plural: 'Personajes', singular: 'Personaje' },
  lugares: { plural: 'Lugares', singular: 'Lugar' },
  conceptos: { plural: 'Conceptos', singular: 'Concepto' },
  mapas: { plural: 'Mapas', singular: 'Mapa' },
  lineas: { plural: 'Líneas de tiempo', singular: 'Línea' },
  audios: { plural: 'Audios', singular: 'Audio' },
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
  mapas: 'Mapas',
  linea: 'Línea de tiempo',
  en_mapa: 'En el mapa',
  pines: 'Lugares',
  rutas: 'Rutas',
  eventos: 'En la línea',
  libro: 'Libro',
  marcas: 'Marcas',
};

export const fecha = (f: Date) =>
  f.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** Convierte el grafo (o una parte) a la forma que viaja al navegador. */
export function aDatos(grafo: Grafo, incluir?: Set<string>): DatosGrafo {
  const dentro = (id: string) => !incluir || incluir.has(id);
  return {
    nodos: grafo.nodos
      .filter((n) => dentro(n.id))
      .map((n) => ({
        id: n.id,
        titulo: n.titulo,
        coleccion: n.coleccion,
        madurez: n.madurez,
        etiquetas: n.etiquetas,
        url: url(n.ruta),
        enlaces: (grafo.entrantes.get(n.id)?.length ?? 0) + (grafo.salientes.get(n.id)?.length ?? 0),
      })),
    enlaces: grafo.aristas
      .filter((a) => dentro(a.origen) && dentro(a.destino))
      .map((a) => ({
        origen: a.origen,
        destino: a.destino,
        tipo: a.campo,
        ...(a.detalle ? { detalle: a.detalle } : {}),
      })),
  };
}

/** La nota y sus vecinos directos, con los enlaces que hay entre ellos. */
export function vecindario(grafo: Grafo, id: string): DatosGrafo {
  const ids = new Set([id]);
  for (const a of grafo.entrantes.get(id) ?? []) ids.add(a.origen);
  for (const a of grafo.salientes.get(id) ?? []) ids.add(a.destino);
  return aDatos(grafo, ids);
}
