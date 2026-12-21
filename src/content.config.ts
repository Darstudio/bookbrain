import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/*
 * Esquemas de las siete colecciones de Bookbrain.
 * Cuatro son notas en prosa (.md/.mdx): libros, personajes, lugares, conceptos.
 * Tres son datos estructurados (.yaml): mapas, lineas, audios.
 * Las relaciones usan reference(): si el slug destino no existe, el build falla.
 */

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug en minúscula, con guiones y sin tildes');

// Campos comunes a toda nota en prosa.
const nota = z.object({
  titulo: z.string().min(1),
  agregada: z.coerce.date(),
  revisada: z.coerce.date().optional(),
  etiquetas: z.array(slug).default([]),
  alias: z.array(z.string()).default([]),
  resumen: z.string().max(280).optional(),
});

const imagenLibre = z.object({
  archivo: z.string(),
  descripcion: z.string(),
  credito: z.string(),
  licencia: z.string(),
  fuente: z.url(),
});

const notas = (carpeta: string) =>
  glob({ pattern: '**/[^_.]*.{md,mdx}', base: `./src/content/${carpeta}` });
const datos = (carpeta: string) =>
  glob({ pattern: '**/[^_.]*.{yaml,yml}', base: `./src/content/${carpeta}` });

const libros = defineCollection({
  loader: notas('libros'),
  schema: nota.extend({
    autoria: z.array(z.string()).min(1),
    anio: z.number().int().optional(),
    edicion_leida: z.string().optional(),
    estado_lectura: z.enum(['pendiente', 'leyendo', 'leido', 'abandonado']),
    lectura: z
      .object({ inicio: z.coerce.date().optional(), fin: z.coerce.date().optional() })
      .optional(),
    valoracion: z.number().int().min(1).max(5).optional(),
    // Portada (public/media/portadas/) y foto de la autora o el autor (public/media/retratos/):
    // solo imágenes con licencia libre o de dominio público, siempre con su crédito.
    portada: imagenLibre.optional(),
    // Si no hay portada libre: un enlace a una página que la muestre (no se copia la imagen).
    portada_referencia: z.object({ url: z.url(), descripcion: z.string() }).optional(),
    retrato: imagenLibre.optional(),
    saga: z.object({ nombre: z.string(), orden: z.number().int().positive().optional() }).optional(),
    personajes: z.array(reference('personajes')).default([]),
    lugares: z.array(reference('lugares')).default([]),
    conceptos: z.array(reference('conceptos')).default([]),
    mapas: z.array(reference('mapas')).default([]),
    linea: reference('lineas').optional(),
    audios: z.array(reference('audios')).default([]),
  }),
});

const personajes = defineCollection({
  loader: notas('personajes'),
  schema: nota.extend({
    libros: z.array(reference('libros')).default([]),
    relaciones: z
      .array(
        z.object({
          con: reference('personajes'),
          tipo: z.string(), // mentor | rival | familia | amistad | ...
        }),
      )
      .default([]),
    lugares: z.array(reference('lugares')).default([]),
  }),
});

const lugares = defineCollection({
  loader: notas('lugares'),
  schema: nota
    .extend({
      real: z.boolean(),
      coordenadas: z.object({ lat: z.number(), lng: z.number() }).optional(),
      en_mapa: z
        .object({ mapa: reference('mapas'), x: z.number(), y: z.number() })
        .optional(),
    })
    .refine((l) => (l.real ? !!l.coordenadas : true), {
      message: 'Un lugar real necesita coordenadas { lat, lng }',
      path: ['coordenadas'],
    }),
});

const conceptos = defineCollection({
  loader: notas('conceptos'),
  schema: nota.extend({
    libros: z.array(reference('libros')).default([]),
    relacionados: z.array(reference('conceptos')).default([]),
  }),
});

const punto = z.tuple([z.number(), z.number()]);

const mapas = defineCollection({
  loader: datos('mapas'),
  schema: z
    .object({
      titulo: z.string(),
      tipo: z.enum(['real', 'ficticio']),
      imagen: z.string().optional(), // solo ficticio, relativo a public/media/
      dimensiones: z.object({ ancho: z.number(), alto: z.number() }).optional(),
      centro: z.object({ lat: z.number(), lng: z.number() }).optional(), // solo real
      zoom: z.number().optional(),
      pines: z
        .array(
          z.object({
            lugar: reference('lugares'),
            x: z.number().optional(),
            y: z.number().optional(),
            lat: z.number().optional(),
            lng: z.number().optional(),
          }),
        )
        .default([]),
      rutas: z
        .array(
          z.object({
            titulo: z.string(),
            color: z.string().optional(),
            puntos: z.array(punto).min(2),
            libro: reference('libros').optional(),
          }),
        )
        .default([]),
    })
    .refine((m) => (m.tipo === 'ficticio' ? !!m.imagen && !!m.dimensiones : !!m.centro), {
      message: 'Un mapa ficticio necesita imagen y dimensiones; uno real necesita centro',
    }),
});

const lineas = defineCollection({
  loader: datos('lineas'),
  schema: z.object({
    titulo: z.string(),
    eje: z.enum(['narrativo', 'historico']),
    eventos: z.array(
      z.object({
        orden: z.number().int(),
        titulo: z.string(),
        fecha: z.coerce.date().nullable().optional(),
        fecha_texto: z.string().optional(),
        capitulo: z.number().int().optional(),
        libro: reference('libros').optional(),
        personajes: z.array(reference('personajes')).default([]),
        lugar: reference('lugares').nullable().optional(),
        nota: z.string().optional(),
      }),
    ),
  }),
});

const audios = defineCollection({
  loader: datos('audios'),
  schema: z.object({
    titulo: z.string(),
    tipo: z.enum(['banda-sonora', 'nota-de-voz']),
    archivo: z.string().optional(), // relativo a public/media/
    url: z.url().optional(), // música con derechos: enlazar, no subir
    picos: z.string().optional(), // JSON de `pnpm picos`, relativo a public/media/
    libro: reference('libros').optional(),
    resumen: z.string().max(280).optional(),
    // `enlace` se resuelve como un wikilink: slug, alias o coleccion/slug.
    marcas: z
      .array(z.object({ t: z.number().nonnegative(), texto: z.string(), enlace: z.string().optional() }))
      .default([]),
  }).refine((a) => !!a.archivo || !!a.url, { message: 'Un audio necesita archivo o url' }),
});

export const collections = { libros, personajes, lugares, conceptos, mapas, lineas, audios };
