<script lang="ts">
  /*
   * Búsqueda con Pagefind. El índice se genera después de `astro build`
   * (`pagefind --site dist`), así que en `pnpm dev` no existe: se avisa y ya.
   * Pagefind descarga solo los fragmentos del índice que necesita cada búsqueda.
   */
  import { onMount } from 'svelte';

  interface Props {
    /** Ruta a pagefind.js, ya con el base path. */
    modulo: string;
    /** Base del sitio, para que las URLs de los resultados lleven /bookbrain. */
    base: string;
  }

  let { modulo, base }: Props = $props();

  interface Resultado {
    url: string;
    excerpt: string;
    meta: { title?: string; tipo?: string };
  }
  interface Pagefind {
    options(o: Record<string, unknown>): Promise<void>;
    init(): Promise<void>;
    filters(): Promise<Record<string, Record<string, number>>>;
    debouncedSearch(
      q: string | null,
      o?: { filters?: Record<string, string> },
      ms?: number,
    ): Promise<{ results: { data(): Promise<Resultado> }[] } | null>;
  }

  const ETIQUETAS: Record<string, string> = { tipo: 'Tipo', madurez: 'Madurez', libro: 'Libro' };

  let pagefind: Pagefind | undefined;
  let estado = $state<'cargando' | 'listo' | 'sin-indice'>('cargando');
  let consulta = $state('');
  let elegidos = $state<Record<string, string>>({ tipo: '', madurez: '', libro: '' });
  let opciones = $state<Record<string, string[]>>({});
  let resultados = $state<Resultado[]>([]);
  let total = $state<number | undefined>(undefined);
  let buscando = $state(false);

  onMount(async () => {
    const p = new URLSearchParams(location.search);
    consulta = p.get('q') ?? '';
    for (const k of Object.keys(elegidos)) elegidos[k] = p.get(k) ?? '';
    try {
      pagefind = (await import(/* @vite-ignore */ modulo)) as Pagefind;
      await pagefind.options({ baseUrl: base, excerptLength: 24 });
      await pagefind.init();
      const f = await pagefind.filters();
      opciones = Object.fromEntries(
        Object.entries(f).map(([k, v]) => [k, Object.keys(v).sort((a, b) => a.localeCompare(b, 'es'))]),
      );
      estado = 'listo';
    } catch {
      estado = 'sin-indice';
    }
  });

  $effect(() => {
    if (estado !== 'listo' || !pagefind) return;
    const q = consulta.trim();
    const filtros = Object.fromEntries(Object.entries(elegidos).filter(([, v]) => v));
    actualizarDireccion(q, filtros);
    if (!q && Object.keys(filtros).length === 0) {
      resultados = [];
      total = undefined;
      return;
    }
    buscar(q, filtros);
  });

  async function buscar(q: string, filtros: Record<string, string>) {
    buscando = true;
    const r = await pagefind!.debouncedSearch(q || null, { filters: filtros }, 250);
    if (r === null) return; // la reemplazó una búsqueda más nueva
    total = r.results.length;
    resultados = await Promise.all(r.results.slice(0, 20).map((x) => x.data()));
    buscando = false;
  }

  function actualizarDireccion(q: string, filtros: Record<string, string>) {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...filtros });
    const nueva = `${location.pathname}${p.size ? `?${p}` : ''}`;
    history.replaceState(null, '', nueva);
  }
</script>

<div class="buscador">
  <label class="campo">
    <span class="visualmente-oculto">Buscar en el jardín</span>
    <input
      type="search"
      bind:value={consulta}
      placeholder="Buscar libros, personajes, lugares, ideas…"
      autocomplete="off"
      disabled={estado === 'sin-indice'}
    />
  </label>

  {#if estado === 'listo'}
    <div class="filtros">
      {#each Object.keys(ETIQUETAS) as clave}
        {#if opciones[clave]?.length}
          <label>
            <span class="meta">{ETIQUETAS[clave]}</span>
            <select bind:value={elegidos[clave]}>
              <option value="">Todos</option>
              {#each opciones[clave] as valor}
                <option value={valor}>{valor}</option>
              {/each}
            </select>
          </label>
        {/if}
      {/each}
    </div>
  {/if}

  <div aria-live="polite">
    {#if estado === 'sin-indice'}
      <p class="meta">
        La búsqueda usa el índice que genera el build. Para probarla en local corre
        <code>pnpm build</code> y <code>pnpm preview</code>.
      </p>
    {:else if total !== undefined && !buscando}
      <p class="meta">
        {total === 0 ? 'Nada por aquí todavía.' : `${total} ${total === 1 ? 'resultado' : 'resultados'}`}
        {total > 20 ? ' (muestro los 20 primeros)' : ''}
      </p>
    {/if}
  </div>

  <ol class="resultados">
    {#each resultados as r (r.url)}
      <li>
        {#if r.meta.tipo}<span class="meta tipo">{r.meta.tipo}</span>{/if}
        <a href={r.url}>{r.meta.title ?? r.url}</a>
        <!-- El extracto viene del índice propio y trae <mark> alrededor de las coincidencias. -->
        <p class="extracto">{@html r.excerpt}</p>
      </li>
    {/each}
  </ol>
</div>

<style>
  .buscador {
    font-family: var(--fuente-ui);
  }
  input[type='search'] {
    width: 100%;
    font: inherit;
    font-size: 1.05rem;
    padding: 0.6rem 0.8rem;
    border: 1px solid var(--borde);
    border-radius: 0.5rem;
    background: var(--superficie);
    color: var(--texto);
  }
  input[type='search']:focus {
    outline: 2px solid var(--acento);
    outline-offset: 1px;
  }
  .filtros {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    margin: 0.75rem 0;
  }
  .filtros label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }
  select {
    font: inherit;
    font-size: 0.9rem;
    padding: 0.25rem 0.4rem;
    border: 1px solid var(--borde);
    border-radius: 0.375rem;
    background: var(--superficie);
    color: var(--texto);
    max-width: 14rem;
  }
  .resultados {
    list-style: none;
    padding: 0;
  }
  .resultados li {
    padding: 0.75rem 0;
    border-bottom: 1px solid var(--borde);
  }
  .tipo {
    display: inline-block;
    min-width: 5.5rem;
  }
  .resultados a {
    font-family: var(--fuente-texto);
    font-size: 1.1rem;
  }
  .extracto {
    margin: 0.25rem 0 0;
    font-family: var(--fuente-texto);
    color: var(--texto-suave);
  }
  .extracto :global(mark) {
    background: color-mix(in srgb, var(--acento) 25%, transparent);
    color: var(--texto);
    border-radius: 0.15rem;
  }
</style>
