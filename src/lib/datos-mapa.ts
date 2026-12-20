/*
 * Datos que reciben las islas de mapa, ya resueltos en el build
 * (títulos, URLs con base path y coordenadas finales).
 */
export interface PinMapa {
  titulo: string;
  url: string;
  resumen?: string;
  /** Mapa real: grados. */
  lat?: number;
  lng?: number;
  /** Mapa ficticio: píxeles desde la esquina superior izquierda de la imagen. */
  x?: number;
  y?: number;
}

export interface RutaMapa {
  titulo: string;
  color?: string;
  /** Real: [lat, lng]. Ficticio: [x, y] en píxeles. */
  puntos: [number, number][];
  libro?: { titulo: string; url: string };
}

/** Textos de los controles de MapLibre en español. */
export const TEXTOS_MAPLIBRE: Record<string, string> = {
  'NavigationControl.ZoomIn': 'Acercar',
  'NavigationControl.ZoomOut': 'Alejar',
  'NavigationControl.ResetBearing': 'Orientar al norte',
  'AttributionControl.ToggleAttribution': 'Mostrar créditos',
  'Popup.Close': 'Cerrar',
  'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rueda para hacer zoom en el mapa',
  'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rueda para hacer zoom en el mapa',
  'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
};

/** Escapa texto para meterlo en el HTML de un marcador o una ventana emergente. */
export function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
