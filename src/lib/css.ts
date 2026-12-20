/** Agrega una hoja de estilos una sola vez y espera a que cargue (para islas que la necesitan al montar). */
export function cargarCss(href: string): Promise<void> {
  const previa = document.querySelector<HTMLLinkElement>(`link[data-isla-css="${href}"]`);
  if (previa) return Promise.resolve();
  return new Promise((resolver) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.islaCss = href;
    link.onload = link.onerror = () => resolver();
    document.head.append(link);
  });
}
