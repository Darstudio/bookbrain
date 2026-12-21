/*
 * pnpm podar
 *
 * Revisión del jardín para decidir qué cuidar. No modifica archivos.
 *   - Notas sueltas: sin enlaces, o con uno solo.
 *   - Por plantar: wikilinks a notas que no existen, las más nombradas primero.
 *   - Libros que todavía esperan la reseña personal de Diego.
 */
import { leerNotas } from '../src/lib/disco.ts';
import { COLECCIONES_NOTA } from '../src/lib/wikilinks.ts';
import { construirGrafo, huerfanas } from '../src/lib/grafo.ts';


const notas = leerNotas();
const grafo = construirGrafo(notas);
const prosa = notas.filter((n) => (COLECCIONES_NOTA as readonly string[]).includes(n.coleccion));
const lugar = (n: { archivo?: string; coleccion: string; id: string }) => n.archivo ?? `${n.coleccion}/${n.id}`;

const conexiones = (id: string) => (grafo.entrantes.get(id)?.length ?? 0) + (grafo.salientes.get(id)?.length ?? 0);
const sueltas = huerfanas(grafo);
const casiSueltas = grafo.nodos.filter((n) => conexiones(n.id) === 1);
const pedidas = new Map<string, Set<string>>();
for (const p of grafo.porPlantar) pedidas.set(p.destino, (pedidas.get(p.destino) ?? new Set()).add(p.archivo ?? p.origen));
const porPlantar = [...pedidas].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]));

console.log(`Poda del jardín: ${prosa.length} notas en prosa, ${grafo.aristas.length} conexiones.`);


console.log('\n· Notas sin enlaces');
if (sueltas.length) for (const n of sueltas) console.log(`  ${n.id}`);
else console.log('  Ninguna.');

console.log('\n· Notas con una sola conexión');
if (casiSueltas.length) for (const n of casiSueltas) console.log(`  ${n.id}`);
else console.log('  Ninguna.');

// La reseña está pendiente si falta la sección o si solo dice *Pendiente.*
const reseña = /^## Reseña personal de Diego\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m;
const sinReseña = prosa.filter((n) => {
  if (n.coleccion !== 'libros') return false;
  const m = (n.body ?? '').match(reseña);
  return !m || /^\s*\*?pendiente\.?\*?\s*$/i.test(m[1]);
});
console.log('\n✎ Libros sin reseña personal de Diego');
if (sinReseña.length) for (const n of sinReseña) console.log(`  ${lugar(n)}`);
else console.log('  Ninguno.');

console.log('\n🌱 Por plantar (las más nombradas primero)');
if (porPlantar.length) for (const [slug, desde] of porPlantar) console.log(`  [[${slug}]] ×${desde.size} ← ${[...desde].join(', ')}`);
else console.log('  Nada.');
