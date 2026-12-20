/*
 * pnpm enlaces: revisa el jardín sin construir el sitio.
 *
 * Falla (código 1) si hay wikilinks ambiguos o referencias del frontmatter a notas que no existen.
 * Reporta, sin fallar, los wikilinks por plantar y las notas huérfanas.
 */
import { leerNotas } from '../src/lib/disco.ts';
import { construirGrafo, huerfanas } from '../src/lib/grafo.ts';

const grafo = construirGrafo(leerNotas());
const lugar = (p: { origen: string; archivo?: string }) => p.archivo ?? p.origen;
let errores = 0;

console.log(
  `Bookbrain: ${grafo.nodos.length} notas, ${grafo.aristas.length} conexiones.\n`,
);

if (grafo.ambiguos.length > 0) {
  errores += grafo.ambiguos.length;
  console.log('✗ Wikilinks ambiguos (usa la forma coleccion/slug):');
  for (const a of grafo.ambiguos) {
    console.log(`  ${lugar(a)}: [[${a.destino}]] → ${a.candidatos.map((c) => `[[${c}]]`).join(' o ')}`);
  }
  console.log();
}

if (grafo.rotas.length > 0) {
  errores += grafo.rotas.length;
  console.log('✗ Referencias del frontmatter a notas que no existen:');
  for (const r of grafo.rotas) console.log(`  ${lugar(r)}: ${r.destino}`);
  console.log();
}

if (grafo.porPlantar.length > 0) {
  console.log('🌱 Por plantar (wikilinks a notas que todavía no existen):');
  const porDestino = new Map<string, string[]>();
  for (const p of grafo.porPlantar) {
    porDestino.set(p.destino, [...(porDestino.get(p.destino) ?? []), lugar(p)]);
  }
  for (const [destino, origenes] of [...porDestino].sort()) {
    console.log(`  [[${destino}]] ← ${[...new Set(origenes)].join(', ')}`);
  }
  console.log();
}

const solas = huerfanas(grafo);
if (solas.length > 0) {
  console.log('· Notas huérfanas (sin enlaces de entrada ni de salida):');
  for (const n of solas) console.log(`  ${n.id}`);
  console.log();
}

if (errores > 0) {
  console.log(`${errores} error(es). Corrígelos antes de hacer commit.`);
  process.exit(1);
}
console.log('✓ Sin enlaces rotos.');
