<script lang="ts">
  type Tema = 'claro' | 'oscuro';

  let tema = $state<Tema>('claro');

  $effect(() => {
    tema = document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro';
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
