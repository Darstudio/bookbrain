/*
 * pnpm nueva-ficha <libro|personaje|lugar|concepto> "Título"
 *
 * Crea la ficha desde su plantilla, con `agregada` en la fecha de hoy.
 * No sobrescribe: si el slug ya existe en la colección, se detiene.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { aSlug } from '../src/lib/wikilinks.ts';

const TIPOS: Record<string, string> = {
  libro: 'libros',
  personaje: 'personajes',
  lugar: 'lugares',
  concepto: 'conceptos',
};

const [tipo, ...resto] = process.argv.slice(2);
const titulo = resto.join(' ').trim();
const coleccion = TIPOS[tipo ?? ''];

if (!coleccion || !titulo) {
  console.error('Uso: pnpm nueva-ficha <libro|personaje|lugar|concepto> "Título"');
  process.exit(1);
}

const slug = aSlug(titulo).replace(/\//g, '-');
const destino = join('src/content', coleccion, `${slug}.md`);
if (existsSync(destino) || existsSync(destino.replace(/\.md$/, '.mdx'))) {
  console.error(`Ya existe ${destino}. Elige otro título o edita esa ficha.`);
  process.exit(1);
}

const hoy = new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local
const comillas = /[:#'"[\]{}]/.test(titulo) ? JSON.stringify(titulo) : titulo;
const ficha = readFileSync(join('plantillas', `${tipo}.md`), 'utf8')
  .replace(/^titulo:.*$/m, `titulo: ${comillas}`)
  .replace(/^agregada:.*$/m, `agregada: ${hoy}`);

writeFileSync(destino, ficha.endsWith('\n') ? ficha : `${ficha}\n`);
console.log(`Ficha creada: ${destino}`);
