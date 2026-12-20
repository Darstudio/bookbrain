<script lang="ts">
  /*
   * Reproductor con wavesurfer.js y marcas enlazadas a fichas.
   * Sin JavaScript (o antes de hidratar) queda el <audio controls> nativo y la lista de marcas.
   * La onda se dibuja con picos precalculados (`pnpm picos`): el navegador no decodifica el audio.
   */
  import { onMount } from 'svelte';
  import { observarTema, variable } from '../../lib/tema';

  interface Marca {
    t: number;
    texto: string;
    url?: string;
    titulo?: string;
  }
  interface Props {
    src: string;
    titulo: string;
    picos?: number[];
    duracion?: number;
    marcas?: Marca[];
  }

  let { src, titulo, picos, duracion, marcas = [] }: Props = $props();

  let audio: HTMLAudioElement;
  let onda: HTMLDivElement;
  let listo = $state(false);
  let sonando = $state(false);
  let actual = $state(0);
  let total = $state(duracion ?? 0);
  let velocidad = $state(1);
  let ws: import('wavesurfer.js').default | undefined;

  const VELOCIDADES = [0.75, 1, 1.25, 1.5];
  const reloj = (s: number) => {
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  };
  // Marca en curso: la última que ya empezó.
  const enCurso = $derived(marcas.reduce((i, m, j) => (m.t <= actual + 0.05 ? j : i), -1));

  function ir(t: number, reproducir = true) {
    if (ws) ws.setTime(t);
    else audio.currentTime = t;
    actual = t;
    if (reproducir) audio.play();
  }

  function teclas(e: KeyboardEvent) {
    const salto = e.shiftKey ? 15 : 5;
    const mapa: Record<string, number> = {
      ArrowLeft: actual - salto,
      ArrowDown: actual - salto,
      ArrowRight: actual + salto,
      ArrowUp: actual + salto,
      Home: 0,
      End: total,
    };
    if (e.key in mapa) {
      e.preventDefault();
      ir(Math.min(Math.max(mapa[e.key], 0), total), false);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      audio.paused ? audio.play() : audio.pause();
    }
  }

  onMount(() => {
    let dejarTema = () => {};
    let vivo = true;

    (async () => {
      const [{ default: WaveSurfer }, { default: Regions }] = await Promise.all([
        import('wavesurfer.js'),
        import('wavesurfer.js/dist/plugins/regions.esm.js'),
      ]);
      if (!vivo) return;
      const colores = () => ({
        waveColor: variable('--texto-suave'),
        progressColor: variable('--acento'),
        cursorColor: variable('--texto'),
      });
      const regiones = Regions.create();
      ws = WaveSurfer.create({
        container: onda,
        media: audio,
        peaks: picos ? [picos] : undefined,
        duration: duracion,
        height: 72,
        barWidth: 2,
        barGap: 1,
        barRadius: 2,
        normalize: true,
        dragToSeek: true,
        plugins: [regiones],
        ...colores(),
      });
      ws.on('ready', () => {
        total = ws!.getDuration() || total;
        for (const m of marcas) {
          // Solo la línea: los nombres de las marcas están en la lista de abajo.
          regiones.addRegion({
            start: m.t,
            color: variable('--c-audios'),
            drag: false,
            resize: false,
          });
        }
        listo = true;
      });
      ws.on('timeupdate', (t) => (actual = t));
      ws.on('play', () => (sonando = true));
      ws.on('pause', () => (sonando = false));
      ws.on('finish', () => (sonando = false));
      regiones.on('region-clicked', (r, e) => {
        e.stopPropagation();
        ir(r.start);
      });
      dejarTema = observarTema(() => ws?.setOptions(colores()));
    })();

    return () => {
      vivo = false;
      dejarTema();
      ws?.destroy();
    };
  });

  $effect(() => {
    if (audio) audio.playbackRate = velocidad;
  });
</script>

<div class="reproductor" class:listo>
  <!-- Respaldo sin JavaScript: el reproductor nativo. Se oculta cuando la onda está lista. -->
  <audio bind:this={audio} {src} preload="metadata" controls={!listo}></audio>

  <div class="controles" hidden={!listo}>
    <button type="button" class="play" onclick={() => (audio.paused ? audio.play() : audio.pause())}
      aria-label={sonando ? `Pausar ${titulo}` : `Reproducir ${titulo}`}>
      <span aria-hidden="true">{sonando ? '❚❚' : '▶'}</span>
    </button>
    <div
      class="onda"
      bind:this={onda}
      role="slider"
      tabindex="0"
      aria-label={`Posición en ${titulo}`}
      aria-valuemin={0}
      aria-valuemax={Math.round(total)}
      aria-valuenow={Math.round(actual)}
      aria-valuetext={`${reloj(actual)} de ${reloj(total)}`}
      onkeydown={teclas}
    ></div>
    <div class="pie">
      <span class="meta tiempo" aria-hidden="true">{reloj(actual)} / {reloj(total)}</span>
      <label class="meta">
        Velocidad
        <select bind:value={velocidad}>
          {#each VELOCIDADES as v}<option value={v}>{v}×</option>{/each}
        </select>
      </label>
    </div>
  </div>

  {#if marcas.length}
    <ol class="marcas" aria-label="Marcas">
      {#each marcas as m, i}
        <li class:actual={i === enCurso}>
          <button type="button" onclick={() => ir(m.t)} aria-current={i === enCurso ? 'true' : undefined}>
            <span class="t">{reloj(m.t)}</span>
            {m.texto}
          </button>
          {#if m.url}
            <a href={m.url} class="wikilink">{m.titulo}</a>
          {/if}
        </li>
      {/each}
    </ol>
  {/if}
</div>

<style>
  .reproductor {
    font-family: var(--fuente-ui);
    border: 1px solid var(--borde);
    border-radius: 0.5rem;
    background: var(--superficie);
    padding: 0.9rem 1rem;
  }
  audio {
    width: 100%;
  }
  .listo audio {
    display: none;
  }
  .controles:not([hidden]) {
    display: grid;
    grid-template-columns: auto 1fr;
    grid-template-areas: 'play onda' 'pie pie';
    gap: 0.5rem 0.75rem;
    align-items: center;
  }
  .play {
    grid-area: play;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 50%;
    border: 0;
    background: var(--acento);
    color: var(--superficie);
    font-size: 1rem;
    cursor: pointer;
  }
  .onda {
    grid-area: onda;
    min-width: 0;
    border-radius: 0.25rem;
    cursor: pointer;
  }
  .onda:focus-visible {
    outline: 2px solid var(--acento);
    outline-offset: 3px;
  }
  .pie {
    grid-area: pie;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }
  .tiempo {
    font-variant-numeric: tabular-nums;
  }
  select {
    font: inherit;
    margin-left: 0.3rem;
    padding: 0.15rem 0.3rem;
    border: 1px solid var(--borde);
    border-radius: 0.3rem;
    background: var(--superficie);
    color: var(--texto);
  }
  .marcas {
    list-style: none;
    padding: 0;
    margin: 0.75rem 0 0;
    border-top: 1px solid var(--borde);
  }
  .marcas li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 0.6rem;
    padding: 0.35rem 0;
  }
  .marcas button {
    background: none;
    border: 0;
    padding: 0.15rem 0;
    font: inherit;
    color: var(--texto);
    cursor: pointer;
    text-align: left;
  }
  .marcas button:hover {
    color: var(--acento);
  }
  .marcas .t {
    display: inline-block;
    min-width: 2.6rem;
    font-variant-numeric: tabular-nums;
    color: var(--texto-suave);
  }
  .marcas li.actual button {
    font-weight: 600;
    color: var(--acento);
  }
  .marcas a {
    font-size: 0.9rem;
  }
</style>
