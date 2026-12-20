/*
 * Endpoint estático con nodos y enlaces del jardín: /bookbrain/grafo.json.
 * Lo consumirá la isla de force-graph en la fase 3.
 */
import type { APIRoute } from 'astro';
import { jardin } from '../lib/jardin';
import { url } from '../lib/url';

export const GET: APIRoute = async () => {
  const { grafo } = await jardin();
  const cuerpo = {
    nodos: grafo.nodos.map((n) => ({
      id: n.id,
      titulo: n.titulo,
      coleccion: n.coleccion,
      madurez: n.madurez,
      etiquetas: n.etiquetas,
      url: url(n.ruta),
      enlaces: (grafo.entrantes.get(n.id)?.length ?? 0) + (grafo.salientes.get(n.id)?.length ?? 0),
    })),
    enlaces: grafo.aristas.map((a) => ({
      origen: a.origen,
      destino: a.destino,
      tipo: a.campo,
      ...(a.detalle ? { detalle: a.detalle } : {}),
    })),
    porPlantar: grafo.porPlantar.map(({ origen, destino }) => ({ origen, destino })),
  };
  return new Response(JSON.stringify(cuerpo, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
