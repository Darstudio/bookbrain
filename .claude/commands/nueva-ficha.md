---
description: Crea una ficha nueva (libro, personaje, lugar o concepto) desde su plantilla
argument-hint: <libro|personaje|lugar|concepto> "Título" [notas]
---

Crea una ficha nueva en Bookbrain: $ARGUMENTS

1. Corre `corepack pnpm nueva-ficha <tipo> "<Título>"`. Crea el archivo desde `plantillas/` con `madurez: semilla` y `plantada` en la fecha de hoy. Si avisa que el slug ya existe, no lo sobrescribas: dime qué ficha existe y pregunta si quiero editarla.
2. Completa el frontmatter con lo que sepas con seguridad (autoría y año de un libro, si un lugar es real y sus coordenadas). No inventes datos: si no estás seguro, deja el campo vacío o fuera.
3. Si te di notas, escríbelas en el cuerpo con mi estilo de `CLAUDE.md` (primera persona, sin guion largo, citas con página).
4. Enlaza la ficha:
   - Las relaciones van en un solo lado. Si es un personaje, lugar o concepto de un libro que ya existe, agrégalo a la lista correspondiente del libro (`personajes`, `lugares`, `conceptos`) en vez de repetir el libro en la ficha nueva.
   - En la prosa usa `[[slug]]` o `[[slug|texto]]`. Si el slug existe en dos colecciones, usa `[[coleccion/slug]]`.
   - Si mencionas algo que todavía no tiene ficha, déjalo como wikilink: queda "por plantar".
5. Corre `corepack pnpm enlaces`, `corepack pnpm check` y `corepack pnpm build`. Si algo falla, corrígelo.
6. Muéstrame la ruta del archivo y un resumen de lo que enlazaste. No hagas commit salvo que te lo pida.
