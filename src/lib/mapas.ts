/*
 * Prepara en el build los pines y rutas de un mapa:
 *   - pines del YAML (si un mapa real no trae lat/lng, se toman de la ficha del lugar),
 *   - más los lugares que se ubican a sí mismos con `en_mapa: { mapa, x, y }`.
 */
import type { CollectionEntry } from 'astro:content';
import type { PinMapa, RutaMapa } from './datos-mapa';
import { lecturas, nodoPorId } from './lecturas';
import { url } from './url';

export async function datosDeMapa(mapa: CollectionEntry<'mapas'>) {
  const { grafo, entradas } = await lecturas();
  const lugares = new Map(
    entradas
      .filter((e): e is CollectionEntry<'lugares'> => e.collection === 'lugares')
      .map((e) => [e.id, e]),
  );
  const pinDe = (id: string): Omit<PinMapa, 'x' | 'y' | 'lat' | 'lng'> | undefined => {
    const n = nodoPorId(grafo, `lugares/${id}`);
    return n && { titulo: n.titulo, url: url(n.ruta), resumen: n.resumen };
  };

  const pines: PinMapa[] = [];
  const yaEstan = new Set<string>();
  for (const p of mapa.data.pines) {
    const base = pinDe(p.lugar.id);
    if (!base) continue;
    const coords = lugares.get(p.lugar.id)?.data.coordenadas;
    pines.push({ ...base, x: p.x, y: p.y, lat: p.lat ?? coords?.lat, lng: p.lng ?? coords?.lng });
    yaEstan.add(p.lugar.id);
  }
  for (const [id, lugar] of lugares) {
    const en = lugar.data.en_mapa;
    if (en?.mapa.id !== mapa.id || yaEstan.has(id)) continue;
    const base = pinDe(id);
    if (base) pines.push({ ...base, x: en.x, y: en.y });
  }

  const rutas: RutaMapa[] = mapa.data.rutas.map((r) => {
    const libro = r.libro && nodoPorId(grafo, `libros/${r.libro.id}`);
    return {
      titulo: r.titulo,
      color: r.color,
      puntos: r.puntos,
      libro: libro ? { titulo: libro.titulo, url: url(libro.ruta) } : undefined,
    };
  });

  return { pines, rutas };
}
