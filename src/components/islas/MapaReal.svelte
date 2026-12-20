<script lang="ts">
  /*
   * Mapa del mundo real con MapLibre GL y teselas vectoriales de OpenFreeMap
   * (gratis, sin clave ni registro). Estilo positron en tema claro y dark en oscuro.
   * Los pines son enlaces <a> a la ficha del lugar, así se pueden recorrer con el teclado.
   */
  import { onMount } from 'svelte';
  import { escapar, TEXTOS_MAPLIBRE, type PinMapa, type RutaMapa } from '../../lib/datos-mapa';
  import { observarTema, temaActual, variable } from '../../lib/tema';
  import { cargarCss } from '../../lib/css';
  // `?url` da solo la ruta del archivo: el CSS se pide al montar el mapa, no en cada ficha.
  import cssMaplibre from 'maplibre-gl/dist/maplibre-gl.css?url';
  // MapLibre busca su worker junto al bundle y Vite no lo copia solo: se le da la URL.
  import workerMaplibre from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

  interface Props {
    pines: PinMapa[];
    rutas?: RutaMapa[];
    centro?: { lat: number; lng: number };
    zoom?: number;
    alto?: string;
    etiqueta: string;
  }

  let { pines, rutas = [], centro, zoom = 6, alto = 'min(65vh, 34rem)', etiqueta }: Props = $props();

  let contenedor: HTMLDivElement;
  let estado = $state<'cargando' | 'listo' | 'error'>('cargando');

  const estilo = () =>
    `https://tiles.openfreemap.org/styles/${temaActual() === 'oscuro' ? 'dark' : 'positron'}`;

  onMount(() => {
    let mapa: import('maplibre-gl').Map | undefined;
    let dejarTema = () => {};
    let vivo = true;

    (async () => {
      try {
        const [maplibre] = await Promise.all([import('maplibre-gl'), cargarCss(cssMaplibre)]);
        if (!vivo) return;
        if (maplibre.getWorkerUrl() !== workerMaplibre) maplibre.setWorkerUrl(workerMaplibre);
        const puntos = [
          ...pines.filter((p) => p.lat !== undefined && p.lng !== undefined).map((p) => [p.lng!, p.lat!]),
          ...rutas.flatMap((r) => r.puntos.map(([lat, lng]) => [lng, lat])),
        ] as [number, number][];

        mapa = new maplibre.Map({
          container: contenedor,
          style: estilo(),
          center: centro ? [centro.lng, centro.lat] : puntos[0] ?? [0, 0],
          zoom,
          cooperativeGestures: true,
          attributionControl: { compact: true },
          locale: TEXTOS_MAPLIBRE,
        });
        mapa.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');

        // Encuadra todos los pines y rutas si hay más de un punto.
        if (puntos.length > 1) {
          const caja = new maplibre.LngLatBounds(puntos[0], puntos[0]);
          for (const p of puntos) caja.extend(p);
          // Más margen a la derecha: ahí van los rótulos de los pines y los botones de zoom.
          mapa.fitBounds(caja, { padding: { top: 48, bottom: 48, left: 40, right: 150 }, maxZoom: 11, duration: 0 });
        }

        for (const p of pines) {
          if (p.lat === undefined || p.lng === undefined) continue;
          const el = document.createElement('a');
          el.href = p.url;
          el.className = 'pin-mapa';
          el.setAttribute('aria-label', p.titulo);
          el.innerHTML = `<span class="punto"></span><span class="rotulo">${escapar(p.titulo)}</span>`;
          if (p.resumen) el.title = p.resumen;
          new maplibre.Marker({ element: el, anchor: 'left', offset: [-8, 0] })
            .setLngLat([p.lng, p.lat])
            .addTo(mapa);
        }

        // Las rutas son capas del estilo: hay que volver a ponerlas cada vez que cambia el estilo.
        const ponerRutas = () => {
          rutas.forEach((r, i) => {
            const id = `ruta-${i}`;
            if (mapa!.getSource(id)) return;
            mapa!.addSource(id, {
              type: 'geojson',
              data: {
                type: 'Feature',
                properties: { titulo: r.titulo },
                geometry: { type: 'LineString', coordinates: r.puntos.map(([lat, lng]) => [lng, lat]) },
              },
            });
            mapa!.addLayer({
              id,
              type: 'line',
              source: id,
              layout: { 'line-cap': 'round', 'line-join': 'round' },
              // Sin color propio, la ruta usa el de libros del tema actual (se relee al cambiar de tema).
              paint: { 'line-color': r.color ?? variable('--c-libros'), 'line-width': 4, 'line-dasharray': [2, 1.5] },
            });
          });
        };
        // Nombres de lugares en español cuando la tesela los trae (name:es), si no el local.
        const enEspanol = () => {
          for (const capa of mapa!.getStyle().layers) {
            if (capa.type === 'symbol' && mapa!.getLayoutProperty(capa.id, 'text-field')) {
              mapa!.setLayoutProperty(capa.id, 'text-field', ['coalesce', ['get', 'name:es'], ['get', 'name']]);
            }
          }
        };
        mapa.on('style.load', () => {
          enEspanol();
          ponerRutas();
        });
        mapa.on('load', () => (estado = 'listo'));
        mapa.on('error', (e) => console.error(e.error));

        dejarTema = observarTema(() => mapa?.setStyle(estilo()));
      } catch (e) {
        console.error(e);
        estado = 'error';
      }
    })();

    return () => {
      vivo = false;
      dejarTema();
      mapa?.remove();
    };
  });
</script>

<div class="mapa" style={`height: ${alto}`} role="region" aria-label={etiqueta}>
  <div class="lienzo" bind:this={contenedor}></div>
  {#if estado === 'cargando'}
    <p class="aviso meta">Cargando el mapa…</p>
  {:else if estado === 'error'}
    <p class="aviso meta">No se pudo cargar el mapa.</p>
  {/if}
</div>

<style>
  .mapa {
    position: relative;
    border: 1px solid var(--borde);
    border-radius: 0.5rem;
    overflow: hidden;
    background: var(--superficie);
  }
  .lienzo {
    position: absolute;
    inset: 0;
  }
  .aviso {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    pointer-events: none;
  }
</style>
