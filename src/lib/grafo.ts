/*
 * Índice de enlaces del jardín: nodos, aristas, backlinks y enlaces por plantar.
 *
 * Las aristas salen de dos fuentes:
 *   1. los campos reference() del frontmatter (personajes, lugares, relaciones...),
 *   2. los [[wikilinks]] del cuerpo, ignorando bloques de código.
 *
 * Es código puro: src/lib/jardin.ts le pasa las colecciones de Astro y
 * scripts/validar-enlaces.ts le pasa lo que lee del disco.
 */
import {
  aSlug,
  crearIndice,
  extraerWikilinks,
  quitarCodigo,
  resolver,
  rutaNota,
  type Indice,
  type NotaIndice,
} from './wikilinks.ts';

export interface NotaFuente {
  coleccion: string;
  id: string;
  data: Record<string, unknown>;
  body?: string;
  archivo?: string;
}

export interface Nodo {
  /** `coleccion/slug`, único en todo el jardín. */
  id: string;
  coleccion: string;
  slug: string;
  titulo: string;
  madurez: string;
  etiquetas: string[];
  resumen?: string;
  /** Ruta sin base path. */
  ruta: string;
}

export interface Arista {
  origen: string;
  destino: string;
  /** Campo del frontmatter (`personajes`, `relaciones`...) o `mencion` si es un wikilink. */
  campo: string;
  /** Detalle opcional, por ejemplo el tipo de relación (`mentor`). */
  detalle?: string;
}

export interface Pendiente {
  origen: string;
  destino: string;
  archivo?: string;
  /** Lo que se escribió en el enlace, con tildes y mayúsculas. */
  texto?: string;
}

export interface Grafo {
  nodos: Nodo[];
  aristas: Arista[];
  porPlantar: Pendiente[];
  ambiguos: (Pendiente & { candidatos: string[] })[];
  /** Referencias del frontmatter a notas que no existen (Astro ya falla en el build). */
  rotas: Pendiente[];
  entrantes: Map<string, Arista[]>;
  salientes: Map<string, Arista[]>;
  /** Índice de slugs y alias, para resolver enlaces sueltos (marcas de audio, por ejemplo). */
  indice: Indice;
}

/** Qué campos del frontmatter apuntan a qué colección, por tipo de nota. */
const CAMPOS: Record<string, { campo: string; coleccion: string; sub?: string; detalle?: string }[]> = {
  libros: [
    { campo: 'personajes', coleccion: 'personajes' },
    { campo: 'lugares', coleccion: 'lugares' },
    { campo: 'conceptos', coleccion: 'conceptos' },
    { campo: 'mapas', coleccion: 'mapas' },
    { campo: 'linea', coleccion: 'lineas' },
    { campo: 'audios', coleccion: 'audios' },
  ],
  personajes: [
    { campo: 'libros', coleccion: 'libros' },
    { campo: 'lugares', coleccion: 'lugares' },
    { campo: 'relaciones', coleccion: 'personajes', sub: 'con', detalle: 'tipo' },
  ],
  lugares: [{ campo: 'en_mapa', coleccion: 'mapas', sub: 'mapa' }],
  conceptos: [
    { campo: 'libros', coleccion: 'libros' },
    { campo: 'relacionados', coleccion: 'conceptos' },
  ],
  mapas: [
    { campo: 'pines', coleccion: 'lugares', sub: 'lugar' },
    { campo: 'rutas', coleccion: 'libros', sub: 'libro', detalle: 'titulo' },
  ],
  lineas: [
    { campo: 'eventos', coleccion: 'libros', sub: 'libro' },
    { campo: 'eventos', coleccion: 'personajes', sub: 'personajes' },
    { campo: 'eventos', coleccion: 'lugares', sub: 'lugar' },
  ],
  audios: [{ campo: 'libro', coleccion: 'libros' }],
};

/** Campos cuyo valor se resuelve como un wikilink (sin colección fija). */
const ENLACES_LIBRES: Record<string, { campo: string; sub: string; detalle?: string }[]> = {
  audios: [{ campo: 'marcas', sub: 'enlace', detalle: 'texto' }],
};

/** Una referencia puede llegar como slug (disco) o como { collection, id } (Astro). */
function idDe(ref: unknown): string | undefined {
  if (typeof ref === 'string') return ref;
  if (ref && typeof ref === 'object' && 'id' in ref) return String((ref as { id: unknown }).id);
  return undefined;
}

function comoLista(valor: unknown): unknown[] {
  if (valor == null) return [];
  return Array.isArray(valor) ? valor : [valor];
}

export function construirGrafo(notas: NotaFuente[]): Grafo {
  const nodos: Nodo[] = notas.map((n) => ({
    id: `${n.coleccion}/${n.id}`,
    coleccion: n.coleccion,
    slug: n.id,
    titulo: String(n.data.titulo ?? n.id),
    // Mapas y líneas no tienen madurez.
    madurez: typeof n.data.madurez === 'string' ? n.data.madurez : '',
    etiquetas: comoLista(n.data.etiquetas).map(String),
    resumen: typeof n.data.resumen === 'string' ? n.data.resumen : undefined,
    ruta: rutaNota(n.coleccion, n.id),
  }));
  const existe = new Set(nodos.map((n) => n.id));
  const indice = crearIndice(
    notas.map((n, i) => ({
      coleccion: n.coleccion,
      id: n.id,
      titulo: nodos[i].titulo,
      alias: comoLista(n.data.alias).map(String),
    }) as NotaIndice),
  );

  const aristas: Arista[] = [];
  const porPlantar: Pendiente[] = [];
  const ambiguos: Grafo['ambiguos'] = [];
  const rotas: Pendiente[] = [];

  for (const nota of notas) {
    const origen = `${nota.coleccion}/${nota.id}`;

    const yaVistas = new Set<string>();
    for (const def of CAMPOS[nota.coleccion] ?? []) {
      for (const item of comoLista(nota.data[def.campo])) {
        // Con `sub` la referencia está dentro del objeto y puede ser una lista (eventos.personajes).
        const refs = def.sub ? comoLista((item as Record<string, unknown>)?.[def.sub]) : [item];
        for (const ref of refs) {
          const slug = idDe(ref);
          if (!slug) continue;
          const destino = `${def.coleccion}/${slug}`;
          if (!existe.has(destino)) {
            if (CAMPOS[def.coleccion]) rotas.push({ origen, destino, archivo: nota.archivo });
            continue;
          }
          // Una línea de tiempo nombra muchas veces al mismo personaje: una sola arista basta.
          const clave = `${def.campo}>${destino}`;
          if (yaVistas.has(clave)) continue;
          yaVistas.add(clave);
          const detalle = def.detalle
            ? String((item as Record<string, unknown>)?.[def.detalle] ?? '') || undefined
            : undefined;
          aristas.push({ origen, destino, campo: def.campo, detalle });
        }
      }
    }

    for (const def of ENLACES_LIBRES[nota.coleccion] ?? []) {
      for (const item of comoLista(nota.data[def.campo])) {
        const valor = (item as Record<string, unknown>)?.[def.sub];
        if (typeof valor !== 'string' || !valor.trim()) continue;
        const r = resolver(valor, indice);
        const detalle = def.detalle ? String((item as Record<string, unknown>)?.[def.detalle] ?? '') : undefined;
        if (r.tipo === 'ok') {
          const destino = `${r.nota.coleccion}/${r.nota.id}`;
          const clave = `${def.campo}>${destino}`;
          if (destino === origen || yaVistas.has(clave)) continue;
          yaVistas.add(clave);
          aristas.push({ origen, destino, campo: def.campo, detalle: detalle || undefined });
        } else if (r.tipo === 'por-plantar') {
          porPlantar.push({ origen, destino: aSlug(valor), archivo: nota.archivo, texto: valor });
        } else {
          ambiguos.push({
            origen,
            destino: valor,
            archivo: nota.archivo,
            candidatos: r.candidatos.map((c) => `${c.coleccion}/${c.id}`),
          });
        }
      }
    }

    const vistos = new Set<string>();
    for (const enlace of extraerWikilinks(quitarCodigo(nota.body ?? ''))) {
      const r = resolver(enlace.destino, indice);
      if (r.tipo === 'ok') {
        const destino = `${r.nota.coleccion}/${r.nota.id}`;
        if (destino === origen || vistos.has(destino)) continue;
        vistos.add(destino);
        aristas.push({ origen, destino, campo: 'mencion' });
      } else if (r.tipo === 'por-plantar') {
        porPlantar.push({ origen, destino: aSlug(enlace.destino), archivo: nota.archivo, texto: enlace.texto ?? enlace.destino });
      } else {
        ambiguos.push({
          origen,
          destino: enlace.destino,
          archivo: nota.archivo,
          candidatos: r.candidatos.map((c) => `${c.coleccion}/${c.id}`),
        });
      }
    }
  }

  const entrantes = new Map<string, Arista[]>();
  const salientes = new Map<string, Arista[]>();
  for (const a of aristas) {
    entrantes.set(a.destino, [...(entrantes.get(a.destino) ?? []), a]);
    salientes.set(a.origen, [...(salientes.get(a.origen) ?? []), a]);
  }

  return { nodos, aristas, porPlantar, ambiguos, rotas, entrantes, salientes, indice };
}

/** Notas sin ningún enlace, ni de entrada ni de salida. */
export function huerfanas(grafo: Grafo): Nodo[] {
  return grafo.nodos.filter((n) => !grafo.entrantes.has(n.id) && !grafo.salientes.has(n.id));
}
