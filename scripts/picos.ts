/*
 * pnpm picos [archivo...]
 *
 * Precalcula la forma de onda de cada audio de public/media/audio/ (o de los archivos
 * que se le pasen) y la guarda al lado como <nombre>.json: { duracion, picos }.
 * Así wavesurfer dibuja la onda sin que el navegador decodifique el audio completo.
 * Necesita ffmpeg instalado. Solo rehace los .json que falten o sean más viejos que el audio.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const POR_SEGUNDO = 25; // picos por segundo de audio
const MUESTREO = 8000;
const DIR = 'public/media/audio';
const EXT = /\.(mp3|ogg|m4a|wav|opus)$/i;

const pedidos = process.argv.slice(2);
const archivos = pedidos.length
  ? pedidos
  : readdirSync(DIR).filter((f) => EXT.test(f)).map((f) => join(DIR, f));

if (spawnSync('ffmpeg', ['-version']).status !== 0) {
  console.error('pnpm picos necesita ffmpeg (brew install ffmpeg).');
  process.exit(1);
}

for (const archivo of archivos) {
  const salida = archivo.replace(EXT, '.json');
  if (!pedidos.length && existsSync(salida) && statSync(salida).mtimeMs >= statSync(archivo).mtimeMs) {
    console.log(`· ${salida} ya está al día`);
    continue;
  }
  const r = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', archivo, '-ac', '1', '-ar', String(MUESTREO), '-f', 'f32le', '-'],
    { maxBuffer: 1024 * 1024 * 512 },
  );
  if (r.status !== 0) {
    console.error(`✗ ${archivo}: ${r.stderr.toString().trim()}`);
    process.exitCode = 1;
    continue;
  }
  const muestras = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.byteLength / 4);
  const duracion = muestras.length / MUESTREO;
  const n = Math.max(1, Math.ceil(duracion * POR_SEGUNDO));
  const paso = muestras.length / n;
  const picos: number[] = [];
  for (let i = 0; i < n; i++) {
    let max = 0;
    for (let j = Math.floor(i * paso); j < Math.floor((i + 1) * paso); j++) {
      const v = Math.abs(muestras[j]);
      if (v > max) max = v;
    }
    picos.push(Math.round(max * 1000) / 1000);
  }
  writeFileSync(salida, JSON.stringify({ duracion: Math.round(duracion * 100) / 100, picos }));
  console.log(`✓ ${salida}: ${duracion.toFixed(1)} s, ${n} picos`);
}
