/*
 * pnpm enlazar <slug | coleccion/slug>
 *
 * Busca en todas las notas en prosa las menciones de una nota (por su título o sus alias)
 * que todavía no son enlace, y propone el wikilink para cada una. No modifica archivos.
 * Ignora el frontmatter, el código, los [[wikilinks]] y los [enlaces](...) que ya existen.
 */
import { readFileSync } from 'node:fs';
import { aIndice, leerNotas } from '../src/lib/disco.ts';
import { crearIndice, mensajeAmbiguo, resolver } from '../src/lib/wikilinks.ts';

const pedido = process.argv[2];
if (!pedido) {
  console.error('Uso: pnpm enlazar <slug | coleccion/slug>');
  process.exit(1);
}

const notas = leerNotas();
const indice = crearIndice(notas.map(aIndice));
const r = resolver(pedido, indice);
if (r.tipo === 'por-plantar') {
  console.error(`No existe una nota "${pedido}".`);
  process.exit(1);
}
if (r.tipo === 'ambiguo') {
  console.error(mensajeAmbiguo(pedido, r.candidatos));
  process.exit(1);
}
const objetivo = r.nota;

// Variantes con y sin tilde: "Comala" encuentra "comala"; "Ursula" encuentra "Úrsula".
const VOCALES: Record<string, string> = { a: 'aáà', e: 'eéè', i: 'iíì', o: 'oóò', u: 'uúùü', n: 'nñ' };
function patron(termino: string): string {
  return [...termino.normalize('NFD').replace(/[̀-ͯ]/g, '')]
    .map((c) => {
      const base = c.toLowerCase();
      if (VOCALES[base]) return `[${VOCALES[base]}${VOCALES[base].toUpperCase()}]`;
      return c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    })
    .join('');
}
// Términos: título y alias de 4 letras o más, los largos primero ("Pedro Páramo" antes que "Pedro").
const terminos = [...new Set([objetivo.titulo, ...objetivo.alias])]
  .filter((t) => t.replace(/\s/g, '').length >= 4)
  .sort((a, b) => b.length - a.length);
const busqueda = new RegExp(`(?<![\\p{L}\\p{N}])(?:${terminos.map(patron).join('|')})(?![\\p{L}\\p{N}])`, 'giu');

/** Reemplaza por espacios lo que no se debe tocar, conservando posiciones y saltos de línea. */
function tapar(texto: string): string {
  const blanco = (m: string) => m.replace(/[^\n]/g, ' ');
  return texto
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, blanco)
    .replace(/`[^`\n]*`/g, blanco)
    .replace(/\[\[[^\]\n]*\]\]/g, blanco)
    .replace(/!?\[[^\]\n]*\]\([^)\n]*\)/g, blanco)
    .replace(/<[^>\n]+>/g, blanco)
    .replace(/^export\s.*$/gm, blanco)
    .replace(/^#{1,6}\s.*$/gm, blanco); // los títulos no se enlazan
}

// Forma del wikilink: la más corta que resuelve a la nota objetivo sin ambigüedad.
function sugerencia(texto: string): string {
  const directo = resolver(texto, indice);
  if (directo.tipo === 'ok' && directo.nota === objetivo) return `[[${texto}]]`;
  const porSlug = resolver(objetivo.id, indice);
  const destino = porSlug.tipo === 'ok' ? objetivo.id : `${objetivo.coleccion}/${objetivo.id}`;
  return `[[${destino}|${texto}]]`;
}

let total = 0;
for (const nota of notas) {
  if (!nota.body || !nota.archivo) continue;
  if (nota.coleccion === objetivo.coleccion && nota.id === objetivo.id) continue;
  const crudo = readFileSync(nota.archivo, 'utf8');
  const desde = crudo.lastIndexOf(nota.body);
  const lineaBase = crudo.slice(0, Math.max(desde, 0)).split('\n').length - 1;
  const lineas = nota.body.split('\n');
  const tapadas = tapar(nota.body).split('\n');
  tapadas.forEach((linea, i) => {
    for (const m of linea.matchAll(busqueda)) {
      const texto = lineas[i].slice(m.index!, m.index! + m[0].length);
      const ini = Math.max(0, m.index! - 30);
      const contexto = lineas[i].slice(ini, m.index! + m[0].length + 30).trim();
      console.log(`${nota.archivo}:${lineaBase + i + 1}  «…${contexto}…»`);
      console.log(`    ${texto}  →  ${sugerencia(texto)}`);
      total++;
    }
  });
}

const nombre = `${objetivo.coleccion}/${objetivo.id}`;
console.log(
  total
    ? `\n${total} mención(es) sin enlace a ${nombre} (${terminos.join(', ')}).`
    : `Sin menciones sueltas de ${nombre} (${terminos.join(', ') || 'sin términos de 4 letras o más'}).`,
);
