/*
 * pnpm enlaces: revisa las notas sin construir el sitio.
 *
 * Falla (código 1) si hay wikilinks ambiguos o referencias del frontmatter a notas que no existen.
 * También falla con wikilinks a notas que no existen. Reporta, sin fallar, las notas sueltas.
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

if (grafo.sinFicha.length > 0) {
  errores += grafo.sinFicha.length;
  console.log('✗ Wikilinks a notas que no existen (crea la ficha o quita los corchetes):');
  for (const p of grafo.sinFicha) console.log(`  ${lugar(p)}: [[${p.destino}]]`);
  console.log();
}

const solas = huerfanas(grafo);
if (solas.length > 0) {
  console.log('· Notas sueltas (sin enlaces de entrada ni de salida):');
  for (const n of solas) console.log(`  ${n.id}`);
  console.log();
}

if (errores > 0) {
  console.log(`${errores} error(es). Corrígelos antes de hacer commit.`);
  process.exit(1);
}
console.log('✓ Sin enlaces rotos.');
