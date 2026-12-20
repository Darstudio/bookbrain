/*
 * Forma de los datos que viajan al navegador: grafo.json completo
 * o el vecindario de una ficha. Las URLs ya llevan el base path.
 */
export interface NodoDatos {
  id: string;
  titulo: string;
  coleccion: string;
  madurez: string;
  etiquetas: string[];
  url: string;
  enlaces: number;
}

export interface EnlaceDatos {
  origen: string;
  destino: string;
  tipo: string;
  detalle?: string;
}

export interface DatosGrafo {
  nodos: NodoDatos[];
  enlaces: EnlaceDatos[];
  porPlantar?: { origen: string; destino: string }[];
}

export const TIPOS = [
  { coleccion: 'libros', nombre: 'Libros' },
  { coleccion: 'personajes', nombre: 'Personajes' },
  { coleccion: 'lugares', nombre: 'Lugares' },
  { coleccion: 'conceptos', nombre: 'Conceptos' },
  { coleccion: 'mapas', nombre: 'Mapas' },
  { coleccion: 'lineas', nombre: 'Líneas' },
  { coleccion: 'audios', nombre: 'Audios' },
] as const;

export const MADUREZ = [
  { valor: 'semilla', nombre: '🌱 Semilla' },
  { valor: 'brote', nombre: '🌿 Brote' },
  { valor: 'arbol', nombre: '🌳 Árbol' },
] as const;
