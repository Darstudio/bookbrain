/**
 * Antepone el base path (/bookbrain) a cualquier ruta interna.
 * Todo enlace interno, imagen o audio debe pasar por aquí.
 *   url('/libros/pedro-paramo/') -> '/bookbrain/libros/pedro-paramo/'
 */
export function url(ruta = '/'): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const limpia = ruta.startsWith('/') ? ruta : `/${ruta}`;
  return `${base}${limpia}`;
}

/** Ruta a un archivo en public/media/. */
export function media(archivo: string): string {
  return url(`/media/${archivo.replace(/^\/?(media\/)?/, '')}`);
}
