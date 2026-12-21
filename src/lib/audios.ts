/*
 * Prepara en el build lo que necesita el reproductor: URL del audio,
 * picos precalculados (leídos de public/media/) y marcas con su ficha resuelta.
 */
import { readFileSync } from 'node:fs';
import type { CollectionEntry } from 'astro:content';
import { lecturas, nodoPorId } from './lecturas';
import { media, url } from './url';
import { resolver } from './wikilinks';

export async function datosDeAudio(audio: CollectionEntry<'audios'>) {
  const { grafo } = await lecturas();
  const d = audio.data;
  let picos: number[] | undefined;
  let duracion: number | undefined;
  if (d.picos) {
    try {
      const json = JSON.parse(readFileSync(`public/media/${d.picos}`, 'utf8'));
      picos = json.picos;
      duracion = json.duracion;
    } catch {
      // Sin picos, wavesurfer decodifica el audio en el navegador: más lento, pero funciona.
    }
  }
  const marcas = d.marcas.map((m) => {
    const r = m.enlace ? resolver(m.enlace, grafo.indice) : undefined;
    const n = r?.tipo === 'ok' ? nodoPorId(grafo, `${r.nota.coleccion}/${r.nota.id}`) : undefined;
    return { t: m.t, texto: m.texto, url: n && url(n.ruta), titulo: n?.titulo };
  });
  return { src: d.archivo ? media(d.archivo) : undefined, enlace: d.url, picos, duracion, marcas };
}
