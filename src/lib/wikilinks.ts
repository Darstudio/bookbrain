/*
 * Resolvedor de wikilinks: [[slug]], [[slug|texto visible]] y [[coleccion/slug]].
 *
 * Es código puro (sin astro:content) para que lo usen tres consumidores:
 * el plugin MDAST que pinta los enlaces, src/lib/grafo.ts y scripts/validar-enlaces.ts.
 * Por eso los imports internos llevan la extensión .ts: Node los ejecuta directamente.
 */

export const COLECCIONES_NOTA = ['libros', 'personajes', 'lugares', 'conceptos'] as const;
export type ColeccionNota = (typeof COLECCIONES_NOTA)[number];
/** Colecciones en YAML que también tienen página y se pueden enlazar. */
export const COLECCIONES_DATOS = ['mapas', 'lineas', 'audios'] as const;
export const COLECCIONES = [...COLECCIONES_NOTA, ...COLECCIONES_DATOS] as const;
export type Coleccion = (typeof COLECCIONES)[number];

export interface NotaIndice {
  coleccion: Coleccion;
  id: string;
  titulo: string;
  alias: string[];
  resumen?: string;
}

export interface Wikilink {
  /** Texto completo, con corchetes. */
  crudo: string;
  /** Lo que va antes del |, sin espacios sobrantes. */
  destino: string;
  /** Lo que va después del |, si lo hay. */
  texto?: string;
  posicion: number;
}

export type Resolucion =
  | { tipo: 'ok'; nota: NotaIndice }
  | { tipo: 'por-plantar' }
  | { tipo: 'ambiguo'; candidatos: NotaIndice[] };

export interface Indice {
  porId: Map<string, NotaIndice[]>;
  porAlias: Map<string, NotaIndice[]>;
}

const PATRON = /\[\[([^[\]|\n]+?)(?:\|([^[\]\n]+?))?\]\]/g;

/** Pasa cualquier texto a la forma de slug: minúscula, sin tildes ni eñes, con guiones. */
export function aSlug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9/]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function extraerWikilinks(texto: string): Wikilink[] {
  const enlaces: Wikilink[] = [];
  for (const m of texto.matchAll(PATRON)) {
    enlaces.push({
      crudo: m[0],
      destino: m[1].trim(),
      texto: m[2]?.trim() || undefined,
      posicion: m.index ?? 0,
    });
  }
  return enlaces;
}

/** Quita bloques de código y código en línea, para no contar [[...]] que son ejemplos. */
export function quitarCodigo(md: string): string {
  return md
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
}

function agregar(mapa: Map<string, NotaIndice[]>, clave: string, nota: NotaIndice) {
  const lista = mapa.get(clave) ?? [];
  if (!lista.includes(nota)) lista.push(nota);
  mapa.set(clave, lista);
}

/**
 * El título cuenta como alias implícito, así [[Pedro Páramo]] también resuelve.
 * Los alias se comparan ya pasados a slug.
 */
export function crearIndice(notas: NotaIndice[]): Indice {
  const porId = new Map<string, NotaIndice[]>();
  const porAlias = new Map<string, NotaIndice[]>();
  for (const nota of notas) {
    agregar(porId, nota.id, nota);
    for (const a of [nota.titulo, ...nota.alias]) {
      const clave = aSlug(a);
      if (clave) agregar(porAlias, clave, nota);
    }
  }
  return { porId, porAlias };
}

/**
 * Busca primero por slug exacto y, si no hay, por alias.
 * Con `coleccion/slug` solo mira esa colección.
 * Dos coincidencias en el mismo nivel dan `ambiguo` (el build falla y pide la forma explícita).
 */
export function resolver(destino: string, indice: Indice): Resolucion {
  let clave = aSlug(destino);
  let coleccion: string | undefined;
  const barra = clave.indexOf('/');
  if (barra > 0) {
    coleccion = clave.slice(0, barra);
    clave = clave.slice(barra + 1);
  }
  const filtrar = (lista: NotaIndice[] = []) =>
    coleccion ? lista.filter((n) => n.coleccion === coleccion) : lista;

  for (const lista of [filtrar(indice.porId.get(clave)), filtrar(indice.porAlias.get(clave))]) {
    if (lista.length === 1) return { tipo: 'ok', nota: lista[0] };
    if (lista.length > 1) return { tipo: 'ambiguo', candidatos: lista };
  }
  return { tipo: 'por-plantar' };
}

/** Ruta de una nota sin el base path. Pásala por url() antes de pintarla. */
export function rutaNota(coleccion: string, id: string): string {
  return `/${coleccion}/${id}/`;
}

export function mensajeAmbiguo(destino: string, candidatos: NotaIndice[], archivo?: string): string {
  const formas = candidatos.map((c) => `[[${c.coleccion}/${c.id}]]`).join(' o ');
  return `Wikilink ambiguo [[${destino}]]${archivo ? ` en ${archivo}` : ''}: escribe ${formas}.`;
}
