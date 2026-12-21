---
description: Busca menciones sin enlace a una nota y propone convertirlas en wikilinks
argument-hint: <slug | coleccion/slug>
---

Enlaza la nota `$ARGUMENTS` en el resto de Bookbrain.

1. Corre `corepack pnpm enlazar $ARGUMENTS`. Lista cada mención del título o de los alias que todavía no es enlace, con archivo, línea, contexto y el wikilink sugerido. Si dice que el slug es ambiguo, repítelo con la forma `coleccion/slug` que indica.
2. Revisa cada mención antes de proponerla. Descarta las que no hablan de esa nota: un homónimo, el título de un libro cuando la nota es el personaje, o una mención dentro de una cita literal (> «...»).
3. Muéstrame una tabla corta con las que sí convienen: archivo, frase y wikilink. En cada nota, enlaza solo la primera mención; las siguientes déjalas como texto.
4. Espera a que confirme. Después cambia solo esas menciones, sin tocar el resto del texto.
5. Corre `corepack pnpm enlaces`, `corepack pnpm check` y `corepack pnpm build`, y corrige lo que falle.
6. No hagas commit salvo que te lo pida.
