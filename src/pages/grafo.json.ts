/*
 * Endpoint estático con nodos y enlaces de Bookbrain: /bookbrain/grafo.json.
 * Lo consume la isla Grafo en la página /grafo.
 */
import type { APIRoute } from 'astro';
import { aDatos, lecturas } from '../lib/lecturas';

export const GET: APIRoute = async () => {
  const { grafo } = await lecturas();
  return new Response(JSON.stringify(aDatos(grafo)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
