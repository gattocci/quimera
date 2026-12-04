# Archivo de funcionalidades retiradas

Esta carpeta reúne lo que se **archiva**: deja de renderizarse, deja de poder elegirse y no forma
parte del build, pero se conserva documentado (y, donde aplica, con su código fuente) para poder
recuperarlo con trabajo consciente. No se borra historial: `git` conserva todo; aquí se explica
**qué** era, **cómo** quedó y **cómo** volver.

Regla común:

- **No se puede volver a elegir** en la UI ni en el esquema (`scene.ts`). Los JSON antiguos con
  estos campos se siguen leyendo, pero esos campos se **ignoran y se eliminan** (`validateScene`).
- **No se modifica CHIMERA** (`chimera/`): archivar vive en Quimera. La cabeza anatómica de
  CHIMERA no se toca y sigue siendo lo único que se renderiza.
- **No se pierde el estilo logrado**: cada doc anota los parámetros exactos y dónde están los
  snapshots de código.

## Orden de los archivos

- [`body-style.md`](./body-style.md) — **cuerpo / `bodyStyle`**. El cuerpo visual (`vocal`
  fantasma, `head-only`, legacy `anatomic`/`ethereal`/`mesh`) se archiva; **no** confundir con
  `Character.body`, que es el **preset de VOZ/rig** de CHIMERA (`male`/`female`/`child`) y **sigue
  vigente**. El estilo `vocal`, sin embargo, **sí fue bien conseguido**: se documenta para
  recrearlo. Código en `archive/body-style-vocal/`.
- [`outfit.md`](./outfit.md) — **ropa** (`layers.outfit`, remera + pantalón vidrio). Se archiva y
  se documenta. Código en `archive/layers/`.
- [`hair.md`](./hair.md) — **pelo** (`layers.hair`, guías + hijas). Se archiva y se documenta
  **como un fracaso**. Código en `archive/layers/`.
