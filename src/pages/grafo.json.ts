/*
 * Endpoint estático con nodos y enlaces del jardín: /bookbrain/grafo.json.
 * Lo consume la isla Grafo en la página /grafo.
 */
import type { APIRoute } from 'astro';
import { aDatos, jardin } from '../lib/jardin';

export const GET: APIRoute = async () => {
  const { grafo } = await jardin();
  const cuerpo = {
    ...aDatos(grafo),
    porPlantar: grafo.porPlantar.map(({ origen, destino }) => ({ origen, destino })),
  };
  return new Response(JSON.stringify(cuerpo), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
