<script lang="ts">
  /*
   * Mapa de un mundo inventado: una imagen plana con Leaflet y CRS.Simple.
   * Las coordenadas son píxeles de la imagen desde la esquina superior izquierda,
   * igual que en los YAML (x, y). Leaflet cuenta y desde abajo, así que se invierte.
   */
  import { onMount } from 'svelte';
  import { escapar, type PinMapa, type RutaMapa } from '../../lib/datos-mapa';
  import { cargarCss } from '../../lib/css';
  // `?url` da solo la ruta del archivo: el CSS se pide al montar el mapa, no en cada página.
  import cssLeaflet from 'leaflet/dist/leaflet.css?url';

  interface Props {
    imagen: string;
    ancho: number;
    alto: number;
    pines: PinMapa[];
    rutas?: RutaMapa[];
    altura?: string;
    etiqueta: string;
  }

  let { imagen, ancho, alto, pines, rutas = [], altura = 'min(65vh, 34rem)', etiqueta }: Props = $props();

  let contenedor: HTMLDivElement;
  let estado = $state<'cargando' | 'listo' | 'error'>('cargando');

  onMount(() => {
    let mapa: import('leaflet').Map | undefined;
    let observador: ResizeObserver | undefined;
    let vivo = true;

    (async () => {
      try {
        const [{ default: L }] = await Promise.all([import('leaflet'), cargarCss(cssLeaflet)]);
        if (!vivo) return;
        const aLatLng = (x: number, y: number): [number, number] => [alto - y, x];
        const limites = L.latLngBounds([0, 0], [alto, ancho]);

        mapa = L.map(contenedor, {
          crs: L.CRS.Simple,
          zoomSnap: 0.25,
          zoomControl: false,
          attributionControl: true,
          maxBounds: limites.pad(0.25),
          maxBoundsViscosity: 0.8,
        });
        L.control.zoom({ zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
        mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
        L.imageOverlay(imagen, limites, { alt: etiqueta }).addTo(mapa);

        // Encuadra la imagen completa. Se repite cuando el contenedor cambia de tamaño
        // (al crearse todavía puede medir 0), salvo que la persona ya haya movido el mapa.
        let tocado = false;
        for (const ev of ['pointerdown', 'wheel', 'keydown']) {
          contenedor.addEventListener(ev, () => (tocado = true), { once: true, passive: true });
        }
        const encuadrar = () => {
          if (!mapa || !contenedor.clientWidth || !contenedor.clientHeight) return;
          mapa.invalidateSize();
          if (tocado) return;
          mapa.setMinZoom(-5).setMaxZoom(5);
          mapa.fitBounds(limites, { animate: false });
          mapa.setMinZoom(mapa.getZoom() - 0.5).setMaxZoom(mapa.getZoom() + 3);
        };
        encuadrar();

        // Con la imagen muy chica (celular) los rótulos se encimen: se ocultan hasta acercar el mapa.
        const rotulos = () =>
          contenedor.classList.toggle('rotulos-ocultos', ancho * Math.pow(2, mapa!.getZoom()) < 600);
        mapa.on('zoomend', rotulos);
        rotulos();

        for (const r of rutas) {
          const linea = L.polyline(
            r.puntos.map(([x, y]) => aLatLng(x, y)),
            { color: r.color ?? '#a91d3a', /* la imagen es clara en los dos temas */ weight: 4, opacity: 0.85, dashArray: '8 6', lineCap: 'round' },
          ).addTo(mapa);
          const libro = r.libro
            ? `<br><a href="${r.libro.url}">${escapar(r.libro.titulo)}</a>`
            : '';
          linea.bindPopup(`<strong>${escapar(r.titulo)}</strong>${libro}`);
          linea.bindTooltip(escapar(r.titulo), { sticky: true, className: 'rotulo-ruta' });
        }

        for (const p of pines) {
          if (p.x === undefined || p.y === undefined) continue;
          const icono = L.divIcon({
            className: '',
            // Cerca del borde derecho el rótulo va a la izquierda del punto para no salirse.
            html: `<a class="pin-mapa${p.x > ancho * 0.75 ? ' izquierda' : ''}" href="${p.url}" aria-label="${escapar(p.titulo)}"${
              p.resumen ? ` title="${escapar(p.resumen)}"` : ''
            }><span class="punto"></span><span class="rotulo">${escapar(p.titulo)}</span></a>`,
            iconSize: [0, 0],
            iconAnchor: [8, 8],
          });
          // keyboard: false, porque el foco lo recibe el enlace de adentro.
          L.marker(aLatLng(p.x, p.y), { icon: icono, keyboard: false }).addTo(mapa);
        }

        observador = new ResizeObserver(encuadrar);
        observador.observe(contenedor);
        estado = 'listo';
      } catch (e) {
        console.error(e);
        estado = 'error';
      }
    })();

    return () => {
      vivo = false;
      observador?.disconnect();
      mapa?.remove();
    };
  });
</script>

<!-- El recuadro sigue la proporción de la imagen, con un alto máximo. -->
<div class="mapa" style={`aspect-ratio: ${ancho} / ${alto}; max-height: ${altura}`} role="region" aria-label={etiqueta}>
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
    width: 100%;
    min-height: 14rem;
    border: 1px solid var(--borde);
    border-radius: 0.5rem;
    overflow: hidden;
  }
  .lienzo {
    position: absolute;
    inset: 0;
    background: var(--superficie);
  }
  .aviso {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    pointer-events: none;
  }
  .lienzo:global(.rotulos-ocultos) :global(.pin-mapa .rotulo) {
    display: none;
  }
  .lienzo:global(.rotulos-ocultos) :global(.pin-mapa:hover .rotulo),
  .lienzo:global(.rotulos-ocultos) :global(.pin-mapa:focus-visible .rotulo) {
    display: inline;
  }
  .lienzo :global(.leaflet-container) {
    font-family: var(--fuente-ui);
  }
  .mapa :global(.leaflet-popup-content-wrapper),
  .mapa :global(.leaflet-popup-tip) {
    background: var(--superficie);
    color: var(--texto);
  }
  .mapa :global(.leaflet-popup-content a) {
    color: var(--acento);
  }
</style>
