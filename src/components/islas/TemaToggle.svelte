<script lang="ts">
  import { observarTema, temaActual, type Tema } from '../../lib/tema';

  let tema = $state<Tema>('claro');

  // Sin elección guardada, el tema es el del sistema: el botón debe ofrecer el contrario.
  $effect(() => {
    tema = temaActual();
    return observarTema(() => (tema = temaActual()));
  });

  function alternar() {
    tema = tema === 'oscuro' ? 'claro' : 'oscuro';
    document.documentElement.dataset.tema = tema;
    try {
      localStorage.setItem('tema', tema);
    } catch {
      /* almacenamiento no disponible: el tema dura solo esta visita */
    }
  }
</script>

<button
  type="button"
  class="tema-toggle"
  onclick={alternar}
  aria-label={tema === 'oscuro' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
  title={tema === 'oscuro' ? 'Tema claro' : 'Tema oscuro'}
>
  {tema === 'oscuro' ? '☀' : '☾'}
</button>

<style>
  .tema-toggle {
    background: none;
    border: 1px solid var(--borde);
    color: var(--texto);
    border-radius: 999px;
    width: 2.25rem;
    height: 2.25rem;
    font-size: 1.1rem;
    cursor: pointer;
    line-height: 1;
  }
  .tema-toggle:hover {
    border-color: var(--acento);
    color: var(--acento);
  }
</style>
