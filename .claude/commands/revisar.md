---
description: Revisa Bookbrain y propone qué completar o enlazar
---

Revisa Bookbrain.

1. Corre `corepack pnpm revisar`. Reporta notas sueltas o con una sola conexión y libros sin reseña personal.
2. Con eso, propónme un plan corto de no más de 8 acciones, ordenado por impacto:
   - **Enlazar:** para las notas sueltas o con una sola conexión, corre `corepack pnpm enlazar <slug>` y dime si hay menciones para enlazar.
   - **Reseñas:** recuérdame qué libros esperan mi reseña personal, sin escribirla por mí.
3. No cambies nada todavía. Espera a que elija qué hacer.
4. Después de cambiar algo, corre `corepack pnpm enlaces`, `corepack pnpm check` y `corepack pnpm build`.
5. No hagas commit salvo que te lo pida.
