/*
 * Tema efectivo en el navegador: el elegido con el botón o, si no hay, el del sistema.
 * Solo para islas (usa document y matchMedia).
 */
export type Tema = 'claro' | 'oscuro';

const oscuroSistema = () => matchMedia('(prefers-color-scheme: dark)');

export function temaActual(): Tema {
  const elegido = document.documentElement.dataset.tema;
  if (elegido === 'claro' || elegido === 'oscuro') return elegido;
  return oscuroSistema().matches ? 'oscuro' : 'claro';
}

/** Llama a `alCambiar` cuando cambia el tema (botón o sistema). Devuelve cómo dejar de escuchar. */
export function observarTema(alCambiar: () => void): () => void {
  const obs = new MutationObserver(alCambiar);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
  const mq = oscuroSistema();
  mq.addEventListener('change', alCambiar);
  return () => {
    obs.disconnect();
    mq.removeEventListener('change', alCambiar);
  };
}

/** Lee una variable CSS de :root ya resuelta para el tema actual. */
export function variable(nombre: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}
