<script lang="ts">
  /*
   * Grafo de notas con force-graph (canvas sobre d3-force).
   *   - Página /grafo: <Grafo fuente={url('/grafo.json')} filtros client:load />
   *   - Minigrafo de una ficha: <Grafo datos={vecindario} centro="personajes/x" client:visible />
   * force-graph se importa dentro de onMount, así no corre en el servidor
   * y solo se descarga en las páginas que tienen grafo.
   */
  import { onMount } from 'svelte';
  import { MADUREZ, TIPOS, type DatosGrafo, type NodoDatos } from '../../lib/datos-grafo';
  import { observarTema, variable } from '../../lib/tema';

  interface Props {
    fuente?: string;
    datos?: DatosGrafo;
    centro?: string;
    filtros?: boolean;
    alto?: string;
    etiqueta?: string;
  }

  let {
    fuente,
    datos,
    centro,
    filtros = false,
    alto = '70vh',
    etiqueta = 'Grafo de notas',
  }: Props = $props();

  type Nodo = NodoDatos & { x?: number; y?: number };
  type Enlace = { source: string | Nodo; target: string | Nodo; tipo: string };

  let contenedor: HTMLDivElement;
  let estado = $state<'cargando' | 'listo' | 'error'>('cargando');
  let total = $state({ nodos: 0, enlaces: 0 });
  let visibles = $state({ nodos: 0, enlaces: 0 });
  let tiposActivos = $state<Record<string, boolean>>(
    Object.fromEntries(TIPOS.map((t) => [t.coleccion, true])),
  );
  let madurezActiva = $state<Record<string, boolean>>(
    Object.fromEntries(MADUREZ.map((m) => [m.valor, true])),
  );
  let resaltado = $state<string | undefined>(undefined);

  // Estado no reactivo del lienzo.
  let grafo: any;
  let colores: Record<string, string> = {};
  let vecinos = new Map<string, Set<string>>();
  let enfocar = centro;

  const idDe = (x: string | Nodo) => (typeof x === 'string' ? x : x.id);
  const radio = (n: Nodo) => 3 + Math.sqrt(n.enlaces) * 1.8;
  const nodoVisible = (n: Nodo) => tiposActivos[n.coleccion] !== false && madurezActiva[n.madurez] !== false;

  function leerColores() {
    colores = {
      texto: variable('--texto'),
      suave: variable('--texto-suave'),
      borde: variable('--borde'),
      acento: variable('--acento'),
      fondo: variable('--superficie'), // el lienzo se pinta sobre --superficie
    };
    for (const t of TIPOS) colores[t.coleccion] = variable(`--c-${t.coleccion}`);
  }

  function destacado(id: string) {
    const foco = resaltado ?? enfocar;
    if (!foco) return false;
    return id === foco || !!vecinos.get(foco)?.has(id);
  }

  function dibujar(n: Nodo, ctx: CanvasRenderingContext2D, escala: number) {
    const r = radio(n);
    const foco = resaltado ?? enfocar;
    const apagado = foco !== undefined && !destacado(n.id);
    ctx.globalAlpha = apagado ? 0.25 : 1;
    ctx.beginPath();
    ctx.arc(n.x ?? 0, n.y ?? 0, r, 0, 2 * Math.PI);
    ctx.fillStyle = colores[n.coleccion] ?? colores.acento;
    ctx.fill();
    if (n.id === centro || n.id === resaltado) {
      ctx.lineWidth = 2 / escala;
      ctx.strokeStyle = colores.texto;
      ctx.stroke();
    }
    // Etiquetas: siempre en el minigrafo; en el grafo completo al acercarse o al resaltar.
    if (!filtros || escala >= 1.6 || (foco && destacado(n.id))) {
      const tam = Math.max(10, 12 / Math.sqrt(escala)) / escala;
      ctx.font = `${n.id === foco ? 600 : 400} ${tam}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 3 / escala;
      ctx.strokeStyle = colores.fondo;
      ctx.strokeText(n.titulo, n.x ?? 0, (n.y ?? 0) + r + 2 / escala);
      ctx.fillStyle = apagado ? colores.suave : colores.texto;
      ctx.fillText(n.titulo, n.x ?? 0, (n.y ?? 0) + r + 2 / escala);
    }
    ctx.globalAlpha = 1;
  }

  function aplicarFiltros() {
    if (!grafo) return;
    const { nodes, links } = grafo.graphData() as { nodes: Nodo[]; links: Enlace[] };
    const ids = new Set(nodes.filter(nodoVisible).map((n) => n.id));
    const enlaceVisible = (l: Enlace) => ids.has(idDe(l.source)) && ids.has(idDe(l.target));
    grafo.nodeVisibility(nodoVisible).linkVisibility(enlaceVisible);
    visibles = { nodos: ids.size, enlaces: links.filter(enlaceVisible).length };
  }

  $effect(() => {
    // Lee los filtros para que el efecto se repita cuando cambian.
    JSON.stringify(tiposActivos);
    JSON.stringify(madurezActiva);
    aplicarFiltros();
  });

  onMount(() => {
    let vivo = true;
    let dejarTema = () => {};
    let observador: ResizeObserver | undefined;

    (async () => {
      try {
        const d: DatosGrafo = datos ?? (await (await fetch(fuente!)).json());
        const [{ default: ForceGraph }, { forceX, forceY }] = await Promise.all([
          import('force-graph'),
          import('d3-force'),
        ]);
        if (!vivo) return;

        if (filtros && !enfocar) {
          const pedido = new URLSearchParams(location.search).get('nota');
          if (pedido && d.nodos.some((n) => n.id === pedido)) enfocar = pedido;
        }

        vecinos = new Map(d.nodos.map((n) => [n.id, new Set<string>()]));
        for (const e of d.enlaces) {
          vecinos.get(e.origen)?.add(e.destino);
          vecinos.get(e.destino)?.add(e.origen);
        }
        total = { nodos: d.nodos.length, enlaces: d.enlaces.length };
        leerColores();

        const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let ajustado = false;

        grafo = new ForceGraph(contenedor)
          .width(contenedor.clientWidth)
          .height(contenedor.clientHeight)
          .backgroundColor('rgba(0,0,0,0)')
          .nodeId('id')
          .nodeLabel(() => '')
          .nodeCanvasObject(dibujar)
          .nodePointerAreaPaint((n: Nodo, color: string, ctx: CanvasRenderingContext2D) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(n.x ?? 0, n.y ?? 0, radio(n) + 3, 0, 2 * Math.PI);
            ctx.fill();
          })
          .linkColor((l: Enlace) => {
            const foco = resaltado ?? enfocar;
            const toca = foco && (idDe(l.source) === foco || idDe(l.target) === foco);
            return toca ? colores.acento : colores.borde;
          })
          .linkWidth((l: Enlace) => {
            const foco = resaltado ?? enfocar;
            return foco && (idDe(l.source) === foco || idDe(l.target) === foco) ? 2 : 1;
          })
          .warmupTicks(quieto ? 200 : 0)
          .cooldownTicks(quieto ? 0 : 200)
          .onEngineStop(() => {
            if (!ajustado) {
              ajustado = true;
              grafo.zoomToFit(quieto ? 0 : 400, filtros ? 40 : 64);
            }
          })
          .onNodeHover((n: Nodo | null) => {
            resaltado = n?.id;
            contenedor.style.cursor = n ? 'pointer' : '';
          })
          .onNodeClick((n: Nodo) => {
            location.href = n.url;
          })
          .graphData({
            nodes: d.nodos.map((n) => ({ ...n })),
            links: d.enlaces.map((e) => ({ source: e.origen, target: e.destino, tipo: e.tipo })),
          });

        grafo.d3Force('charge')?.strength(filtros ? -90 : -140);
        grafo.d3Force('link')?.distance(filtros ? 45 : 55);
        // Una atracción suave al centro evita que los grupos sin conexión se alejen sin fin.
        grafo.d3Force('x', forceX(0).strength(0.07)).d3Force('y', forceY(0).strength(0.07));
        // Encuadre temprano (sin esperar a que la simulación se detenga) y otro al final.
        setTimeout(() => vivo && grafo.zoomToFit(0, filtros ? 40 : 64), quieto ? 0 : 700);
        if (!filtros) grafo.enableZoomInteraction(false).enablePanInteraction(false);

        aplicarFiltros();
        estado = 'listo';

        dejarTema = observarTema(() => {
          leerColores();
          grafo.nodeCanvasObject(dibujar);
        });
        observador = new ResizeObserver(() => {
          grafo.width(contenedor.clientWidth).height(contenedor.clientHeight);
        });
        observador.observe(contenedor);
      } catch (e) {
        console.error(e);
        estado = 'error';
      }
    })();

    return () => {
      vivo = false;
      dejarTema();
      observador?.disconnect();
      grafo?._destructor();
    };
  });

  $effect(() => {
    // Al resaltar con el cursor hay que repintar enlaces y nodos.
    resaltado;
    grafo?.linkColor(grafo.linkColor()).nodeCanvasObject(dibujar);
  });
</script>

<div class="grafo" class:completo={filtros}>
  {#if filtros}
    <fieldset class="filtros">
      <legend class="visualmente-oculto">Filtrar el grafo</legend>
      <div class="grupo" role="group" aria-label="Tipo de nota">
        {#each TIPOS as t}
          <label>
            <input type="checkbox" bind:checked={tiposActivos[t.coleccion]} />
            <span class="muestra" style={`background: var(--c-${t.coleccion})`}></span>
            {t.nombre}
          </label>
        {/each}
      </div>
      <div class="grupo" role="group" aria-label="Madurez">
        {#each MADUREZ as m}
          <label>
            <input type="checkbox" bind:checked={madurezActiva[m.valor]} />
            {m.nombre}
          </label>
        {/each}
      </div>
      <p class="meta" aria-live="polite">
        {#if estado === 'listo'}
          {visibles.nodos} de {total.nodos} notas · {visibles.enlaces} conexiones
        {/if}
      </p>
    </fieldset>
  {/if}

  <div
    class="lienzo"
    style={`height: ${alto}`}
    bind:this={contenedor}
    role="img"
    aria-label={etiqueta}
  >
    {#if estado === 'cargando'}
      <p class="aviso meta">Dibujando el grafo…</p>
    {:else if estado === 'error'}
      <p class="aviso meta">No se pudo cargar el grafo.</p>
    {/if}
  </div>
</div>

<style>
  .grafo {
    font-family: var(--fuente-ui);
  }
  .lienzo {
    position: relative;
    border: 1px solid var(--borde);
    border-radius: 0.5rem;
    background: var(--superficie);
    overflow: hidden;
    touch-action: none;
  }
  .grafo:not(.completo) .lienzo {
    touch-action: auto;
  }
  .aviso {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
  }
  .filtros {
    border: 0;
    padding: 0;
    margin: 0 0 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .grupo {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
  }
  label {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.9rem;
    cursor: pointer;
  }
  input {
    accent-color: var(--acento);
  }
  .muestra {
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 50%;
    display: inline-block;
  }
  .filtros .meta {
    margin: 0;
  }
</style>
