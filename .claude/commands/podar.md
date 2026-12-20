---
description: Revisa el jardín y propone qué cuidar, enlazar o plantar
argument-hint: [--dias N]
---

Haz la poda del jardín.

1. Corre `corepack pnpm podar $ARGUMENTS` (30 días por defecto). Reporta semillas viejas, brotes y árboles sin cuidar, notas sueltas y wikilinks por plantar.
2. Con eso, propónme un plan corto de no más de 8 acciones, ordenado por impacto:
   - **Plantar:** los enlaces por plantar más nombrados merecen ficha. Sugiere el `pnpm nueva-ficha` que corresponde.
   - **Enlazar:** para las notas sueltas o con una sola conexión, corre `corepack pnpm enlazar <slug>` y dime si hay menciones para enlazar.
   - **Cuidar:** para las semillas viejas, di qué le falta a cada una para pasar a `brote` (estructura, enlaces, una cita con página).
   - **Soltar:** si una semilla vieja no tiene nada, pregúntame si la borro o la dejo.
3. No cambies nada todavía. Espera a que elija qué hacer.
4. Cuando cambies una nota a fondo, actualiza `cuidada` a la fecha de hoy. Después corre `corepack pnpm enlaces`, `corepack pnpm check` y `corepack pnpm build`.
5. No hagas commit salvo que te lo pida.
